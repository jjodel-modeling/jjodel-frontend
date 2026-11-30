/**
 * JjEL Parser
 * Recursive descent parser for Jjodel Expression Language
 *
 * Operator Precedence (lowest to highest):
 * 0. forall / exists / with...do (keyword expressions)
 * 1. if then else
 * 2. ?? (null coalesce)
 * 3. implies (right-associative)
 * 4. or
 * 5. and
 * 6. == !=
 * 7. < > <= >=
 * 8. is
 * 9. + -
 * 10. * / %
 * 11. not - (unary)
 * 12. . ?. .[ [] (postfix)
 */

import {
    JjelToken,
    JjelTokenType,
    JjelExpression,
    JjelParserError,
    JjelParserResult,
    JjelLexerError,
    LiteralExpr,
    IdentifierExpr,
    BinaryExpr,
    UnaryExpr,
    MemberAccessExpr,
    NullSafeMemberAccessExpr,
    MethodCallExpr,
    NullSafeMethodCallExpr,
    FunctionCallExpr,
    IfThenElseExpr,
    NullCoalesceExpr,
    IsTypeExpr,
    ImpliesExpr,
    LambdaExpr,
    ArrayLiteralExpr,
    InterpolatedStringExpr,
    InterpolatedStringPart,
    ForAllExpr,
    ExistsExpr,
    WithDoExpr,
    IndexAccessExpr,
    ObjectLiteralExpr,
    StateAccessExpr,
    ClassificationTestExpr,
    SlotTarget,
    JjelActionParseOptions,
    JjelActionParserResult,
    ASTLocation,
    BinaryOperator,
    JJEL_KEYWORDS,
} from '../types';
import { JjelLexer } from '../lexer';
import { STATE_RESERVED } from '../stateReserved';

/**
 * Token types a member name after `.` or `?.` may have: an identifier or any
 * keyword, so `x.and(y)`, `x.not()`, `self.in` are member access. The
 * literal keywords `true`, `false`, `null` are not names: `x.true` stays an
 * error (M12, R-SIM-17).
 */
const LITERAL_KEYWORD_TYPES = new Set<JjelTokenType>([JjelTokenType.TRUE, JjelTokenType.FALSE, JjelTokenType.NULL]);
const MEMBER_NAME_TYPES: ReadonlySet<JjelTokenType> = new Set<JjelTokenType>([
    JjelTokenType.IDENTIFIER,
    ...Object.values(JJEL_KEYWORDS).filter(t => !LITERAL_KEYWORD_TYPES.has(t)),
]);

/** `::` has one place in JjEL (R-DCN-7); a `::` the parser meets anywhere else is this error. */
const DOUBLE_COLON_PLACE = "'::' is allowed only in a classification test, written '<object>.in(V::D)': one viewpoint, '::', one dynamic class, nothing else in the parentheses.";

/**
 * `interpolation` builds `InterpolatedStringExpr` from the tokens of an
 * `interpolation` lexer, for `parseTemplate` (R-GEN-10). Off by default.
 */
export interface JjelParserOptions {
    interpolation?: boolean;
}

export class JjelParser {
    private tokens: JjelToken[] = [];
    private current: number = 0;
    private errors: JjelParserError[] = [];
    private interpolation: boolean;

    constructor(tokens: JjelToken[], options?: JjelParserOptions) {
        this.tokens = tokens;
        this.interpolation = options?.interpolation === true;
    }

    /**
     * Parse tokens into an AST
     */
    parse(): JjelParserResult {
        try {
            if (this.isAtEnd()) {
                return { expression: null, errors: [] };
            }
            const expression = this.expression();
            return { expression, errors: this.errors };
        } catch (error) {
            return { expression: null, errors: this.errors };
        }
    }

    /**
     * `parse`, and the input must end with the expression (R-SIM-41): `a b` is
     * an error here, where `parse` returns `a` and drops `b`.
     */
    parseStrict(): JjelParserResult {
        const result = this.parse();
        if (result.expression && result.errors.length === 0 && !this.isAtEnd()) {
            this.error(this.peek(), `Unexpected '${this.peek().value}' after the end of the expression`);
            return { expression: null, errors: this.errors };
        }
        return result;
    }

    /**
     * A text body (R-GEN-26): the tokens of a `textBody` lexer, always one
     * `InterpolatedStringExpr`, also with no hole (one text part) or empty (no
     * part), never a `Literal`; the input must end with it.
     */
    parseTextBody(): JjelParserResult {
        try {
            const expression = this.interpolatedString();
            if (!this.isAtEnd()) {
                throw this.error(this.peek(), `Unexpected '${this.peek().value}' after the end of the text`);
            }
            return { expression, errors: this.errors };
        } catch (error) {
            return { expression: null, errors: this.errors };
        }
    }

    /**
     * An action, `<target> := <expression>` (R-SIM-17, R-SIM-40): the target
     * ends in `.[attribute]`, never a read-only one, and the input ends with
     * the expression. Expects the tokens of an action-mode lexer (`ASSIGN`).
     * With `dcn` (R-DCN-12) the target may also be a member, `<expr>.<feature>`,
     * and becomes a `SlotTarget`; the caller selects the mode, never the text.
     * With `bareTarget` too (R-DCN-54) a bare `<feature>` is the target `self.<feature>`.
     */
    parseAction(options?: JjelActionParseOptions): JjelActionParserResult {
        try {
            if (this.isAtEnd()) {
                throw this.error(this.peek(), "Expected an action: '<target>.[attribute] := <expression>'");
            }
            const startToken = this.peek();
            const path = this.postfix();
            let target: StateAccessExpr | SlotTarget;
            if (path.type === 'StateAccess') {
                if (STATE_RESERVED.readOnlyAttributes.includes(path.attribute)) {
                    throw this.error(this.peek(), `'${path.attribute}' is read-only: an action cannot assign it`);
                }
                target = path;
            } else if (options?.dcn === true && path.type === 'MemberAccess') {
                target = { type: 'SlotTarget', object: path.object, attribute: path.property, location: path.location };
            } else if (options?.dcn === true && options.bareTarget === true && path.type === 'Identifier') {
                // R-DCN-54: a bare target is a slot of `self`; a reserved name is never one.
                if (STATE_RESERVED.roots.includes(path.name) || STATE_RESERVED.readOnlyAttributes.includes(path.name)) {
                    throw this.error(this.previous(), `'${path.name}' is a reserved name: an action cannot assign it`);
                }
                const self: JjelExpression = path.location ? { type: 'Identifier', name: 'self', location: path.location } : { type: 'Identifier', name: 'self' };
                target = { type: 'SlotTarget', object: self, attribute: path.name, location: path.location };
            } else {
                throw this.error(this.peek(), options?.dcn === true
                    ? "The target of an action must end in '.[attribute]' or in '.feature'"
                    : "The target of an action must end in '.[attribute]'");
            }
            this.consume(JjelTokenType.ASSIGN, "Expected ':=' after the target of the action");
            const value = this.expression();
            if (!this.isAtEnd()) {
                throw this.error(this.peek(), `Unexpected '${this.peek().value}' after the end of the action`);
            }
            return {
                action: { target, value, location: this.makeLocation(startToken, this.previous()) },
                errors: this.errors,
            };
        } catch (error) {
            return { action: null, errors: this.errors };
        }
    }

    // ============================================
    // EXPRESSION PRECEDENCE CHAIN
    // ============================================

    /**
     * expression = forall | exists | withDo | ifThenElse
     */
    private expression(): JjelExpression {
        if (this.check(JjelTokenType.FORALL)) return this.forAll();
        if (this.check(JjelTokenType.EXISTS)) return this.exists();
        if (this.check(JjelTokenType.WITH))   return this.withDo();
        return this.ifThenElse();
    }

    /**
     * ifThenElse = nullCoalesce | IF nullCoalesce THEN expression (ELSE expression)?
     */
    private ifThenElse(): JjelExpression {
        if (this.match(JjelTokenType.IF)) {
            const startToken = this.previous();
            const condition = this.nullCoalesce();

            this.consume(JjelTokenType.THEN, "Expected 'then' after condition");
            const thenBranch = this.expression();

            let elseBranch: JjelExpression | null = null;
            if (this.match(JjelTokenType.ELSE)) {
                elseBranch = this.expression();
            }

            return {
                type: 'IfThenElse',
                condition,
                thenBranch,
                elseBranch,
                location: this.makeLocation(startToken, this.previous()),
            } as IfThenElseExpr;
        }

        return this.nullCoalesce();
    }

    /**
     * nullCoalesce = implies (?? implies)*
     */
    private nullCoalesce(): JjelExpression {
        let expr = this.implies();

        while (this.match(JjelTokenType.NULL_COALESCE)) {
            const right = this.implies();
            expr = {
                type: 'NullCoalesce',
                left: expr,
                right,
                location: this.makeLocationFromExprs(expr, right),
            } as NullCoalesceExpr;
        }

        return expr;
    }

    /**
     * implies = logicalOr (IMPLIES implies)?   — right-associative
     */
    private implies(): JjelExpression {
        const left = this.logicalOr();

        if (this.match(JjelTokenType.IMPLIES)) {
            const right = this.implies(); // right-recursive → right-associative
            return {
                type: 'Implies',
                left,
                right,
                location: this.makeLocationFromExprs(left, right),
            } as ImpliesExpr;
        }

        return left;
    }

    /**
     * logicalOr = logicalAnd (OR logicalAnd)*
     */
    private logicalOr(): JjelExpression {
        let expr = this.logicalAnd();

        while (this.match(JjelTokenType.OR)) {
            const right = this.logicalAnd();
            expr = {
                type: 'Binary',
                operator: 'or' as BinaryOperator,
                left: expr,
                right,
                location: this.makeLocationFromExprs(expr, right),
            } as BinaryExpr;
        }

        return expr;
    }

    /**
     * logicalAnd = equality (AND equality)*
     */
    private logicalAnd(): JjelExpression {
        let expr = this.equality();

        while (this.match(JjelTokenType.AND)) {
            const right = this.equality();
            expr = {
                type: 'Binary',
                operator: 'and' as BinaryOperator,
                left: expr,
                right,
                location: this.makeLocationFromExprs(expr, right),
            } as BinaryExpr;
        }

        return expr;
    }

    /**
     * equality = comparison ((== | !=) comparison)*
     */
    private equality(): JjelExpression {
        let expr = this.comparison();

        while (this.match(JjelTokenType.EQ, JjelTokenType.NEQ)) {
            const operator = this.previous().value as BinaryOperator;
            const right = this.comparison();
            expr = {
                type: 'Binary',
                operator,
                left: expr,
                right,
                location: this.makeLocationFromExprs(expr, right),
            } as BinaryExpr;
        }

        return expr;
    }

    /**
     * comparison = isType ((< | > | <= | >=) isType)*
     */
    private comparison(): JjelExpression {
        let expr = this.isType();

        while (this.match(JjelTokenType.LT, JjelTokenType.GT, JjelTokenType.LTE, JjelTokenType.GTE)) {
            const operator = this.previous().value as BinaryOperator;
            const right = this.isType();
            expr = {
                type: 'Binary',
                operator,
                left: expr,
                right,
                location: this.makeLocationFromExprs(expr, right),
            } as BinaryExpr;
        }

        return expr;
    }

    /**
     * isType = addition (IS IDENTIFIER)?
     */
    private isType(): JjelExpression {
        let expr = this.addition();

        if (this.match(JjelTokenType.IS)) {
            const typeToken = this.consume(JjelTokenType.IDENTIFIER, "Expected type name after 'is'");
            expr = {
                type: 'IsType',
                expression: expr,
                targetType: typeToken.value,
                location: this.makeLocation(this.getStartToken(expr), typeToken),
            } as IsTypeExpr;
        }

        return expr;
    }

    /**
     * addition = multiplication ((+ | -) multiplication)*
     */
    private addition(): JjelExpression {
        let expr = this.multiplication();

        while (this.match(JjelTokenType.PLUS, JjelTokenType.MINUS)) {
            const operator = this.previous().value as BinaryOperator;
            const right = this.multiplication();
            expr = {
                type: 'Binary',
                operator,
                left: expr,
                right,
                location: this.makeLocationFromExprs(expr, right),
            } as BinaryExpr;
        }

        return expr;
    }

    /**
     * multiplication = unary ((* | / | %) unary)*
     */
    private multiplication(): JjelExpression {
        let expr = this.unary();

        while (this.match(JjelTokenType.STAR, JjelTokenType.SLASH, JjelTokenType.PERCENT)) {
            const operator = this.previous().value as BinaryOperator;
            const right = this.unary();
            expr = {
                type: 'Binary',
                operator,
                left: expr,
                right,
                location: this.makeLocationFromExprs(expr, right),
            } as BinaryExpr;
        }

        return expr;
    }

    /**
     * unary = (NOT | -) unary | postfix
     */
    private unary(): JjelExpression {
        if (this.match(JjelTokenType.NOT)) {
            const startToken = this.previous();
            const operand = this.unary();
            return {
                type: 'Unary',
                operator: 'not',
                operand,
                location: this.makeLocation(startToken, this.previous()),
            } as UnaryExpr;
        }

        if (this.match(JjelTokenType.MINUS)) {
            const startToken = this.previous();
            const operand = this.unary();
            return {
                type: 'Unary',
                operator: '-',
                operand,
                location: this.makeLocation(startToken, this.previous()),
            } as UnaryExpr;
        }

        return this.postfix();
    }

    /**
     * postfix = primary (
     *     . memberName (( argList ))?
     *   | . IN ( IDENTIFIER :: IDENTIFIER )
     *   | ?. memberName (( argList ))?
     *   | .[ IDENTIFIER ]
     *   | [ expression ]
     * )*
     */
    private postfix(): JjelExpression {
        let expr = this.primary();

        while (true) {
            if (this.match(JjelTokenType.DOT)) {
                const propToken = this.consumeMemberName("Expected property name after '.'");

                if (propToken.type === JjelTokenType.IN && this.isQualifiedNameArgument()) {
                    // Classification test: expr.in(V::D) (R-DCN-7)
                    this.consume(JjelTokenType.LPAREN, "Expected '('");
                    const viewpoint = this.advance();
                    this.advance();
                    const dynamicClass = this.advance();
                    this.consume(JjelTokenType.RPAREN, "Expected ')' after the dynamic class");
                    expr = {
                        type: 'ClassificationTest',
                        object: expr,
                        viewpoint: viewpoint.value,
                        dynamicClass: dynamicClass.value,
                        location: this.makeLocation(this.getStartToken(expr), this.previous()),
                    } as ClassificationTestExpr;
                } else if (this.match(JjelTokenType.LPAREN)) {
                    // Method call
                    const args = this.argumentList();
                    this.consume(JjelTokenType.RPAREN, "Expected ')' after arguments");
                    expr = {
                        type: 'MethodCall',
                        object: expr,
                        method: propToken.value,
                        args,
                        location: this.makeLocation(this.getStartToken(expr), this.previous()),
                    } as MethodCallExpr;
                } else {
                    // Member access
                    expr = {
                        type: 'MemberAccess',
                        object: expr,
                        property: propToken.value,
                        location: this.makeLocation(this.getStartToken(expr), propToken),
                    } as MemberAccessExpr;
                }
            } else if (this.match(JjelTokenType.QUESTION_DOT)) {
                const propToken = this.consumeMemberName("Expected property name after '?.'");

                if (this.match(JjelTokenType.LPAREN)) {
                    // Null-safe method call
                    const args = this.argumentList();
                    this.consume(JjelTokenType.RPAREN, "Expected ')' after arguments");
                    expr = {
                        type: 'NullSafeMethodCall',
                        object: expr,
                        method: propToken.value,
                        args,
                        location: this.makeLocation(this.getStartToken(expr), this.previous()),
                    } as NullSafeMethodCallExpr;
                } else {
                    // Null-safe member access
                    expr = {
                        type: 'NullSafeMemberAccess',
                        object: expr,
                        property: propToken.value,
                        location: this.makeLocation(this.getStartToken(expr), propToken),
                    } as NullSafeMemberAccessExpr;
                }
            } else if (this.match(JjelTokenType.DOT_LBRACKET)) {
                // State access: expr.[attribute] (R-SIM-18). Keywords are not attributes.
                const attrToken = this.consume(JjelTokenType.IDENTIFIER, "Expected a state attribute name after '.['");
                this.consume(JjelTokenType.RBRACKET, "Expected ']' after the state attribute");
                expr = {
                    type: 'StateAccess',
                    object: expr,
                    attribute: attrToken.value,
                    location: this.makeLocation(this.getStartToken(expr), this.previous()),
                } as StateAccessExpr;
            } else if (this.match(JjelTokenType.LBRACKET)) {
                // Index access: expr[index]
                const index = this.expression();
                this.consume(JjelTokenType.RBRACKET, "Expected ']' after index");
                expr = {
                    type: 'IndexAccess',
                    object: expr,
                    index,
                    location: this.makeLocation(this.getStartToken(expr), this.previous()),
                } as IndexAccessExpr;
            } else if (this.check(JjelTokenType.DOUBLE_COLON)) {
                throw this.error(this.peek(), DOUBLE_COLON_PLACE);
            } else {
                break;
            }
        }

        return expr;
    }

    /** At `( IDENTIFIER :: IDENTIFIER )`, the only argument list that makes `in` a classification test. */
    private isQualifiedNameArgument(): boolean {
        const at = (k: number) => this.tokens[this.current + k]?.type;
        return at(0) === JjelTokenType.LPAREN
            && at(1) === JjelTokenType.IDENTIFIER
            && at(2) === JjelTokenType.DOUBLE_COLON
            && at(3) === JjelTokenType.IDENTIFIER
            && at(4) === JjelTokenType.RPAREN;
    }

    /**
     * primary = literal | IDENTIFIER | lambda | arrayLiteral | ( expression )
     */
    private primary(): JjelExpression {
        // Literals
        if (this.match(JjelTokenType.BOOLEAN)) {
            const token = this.previous();
            return {
                type: 'Literal',
                value: token.value.toLowerCase() === 'true',
                dataType: 'EBoolean',
                location: this.makeLocation(token, token),
            } as LiteralExpr;
        }

        if (this.match(JjelTokenType.NUMBER)) {
            const token = this.previous();
            const value = parseFloat(token.value);
            const isInt = Number.isInteger(value);
            return {
                type: 'Literal',
                value,
                dataType: isInt ? 'EInt' : 'EDouble',
                location: this.makeLocation(token, token),
            } as LiteralExpr;
        }

        // `"…${…}…"`: only an `interpolation` lexer emits STRING_PART, and only
        // `parseTemplate` turns this branch on (R-GEN-10).
        if (this.interpolation && this.check(JjelTokenType.STRING_PART)) {
            return this.interpolatedString();
        }

        if (this.match(JjelTokenType.STRING)) {
            const token = this.previous();
            return {
                type: 'Literal',
                value: token.value,
                dataType: 'EString',
                location: this.makeLocation(token, token),
            } as LiteralExpr;
        }

        if (this.match(JjelTokenType.NULL)) {
            const token = this.previous();
            return {
                type: 'Literal',
                value: null,
                dataType: 'null',
                location: this.makeLocation(token, token),
            } as LiteralExpr;
        }

        // Array literal: [elem1, elem2, ...]
        if (this.match(JjelTokenType.LBRACKET)) {
            return this.arrayLiteral();
        }

        // Object literal: {key: expr, ...}
        if (this.match(JjelTokenType.LBRACE)) {
            return this.objectLiteral();
        }

        // Parenthesized expression or lambda with multiple params
        if (this.match(JjelTokenType.LPAREN)) {
            return this.parenthesizedOrLambda();
        }

        // $identifier (dollar-prefixed variable)
        if (this.match(JjelTokenType.DOLLAR_IDENT)) {
            const token = this.previous();
            return {
                type: 'Identifier',
                name: token.value,
                location: this.makeLocation(token, token),
            } as IdentifierExpr;
        }

        // Identifier or single-param lambda or function call
        if (this.match(JjelTokenType.IDENTIFIER)) {
            const token = this.previous();

            // Check for lambda: x => expr
            if (this.match(JjelTokenType.ARROW)) {
                const body = this.expression();
                return {
                    type: 'Lambda',
                    params: [token.value],
                    body,
                    location: this.makeLocation(token, this.previous()),
                } as LambdaExpr;
            }

            // Check for standalone function call: name(args)
            // Examples: resolve(x), formatName(p), now()
            if (this.match(JjelTokenType.LPAREN)) {
                const args: JjelExpression[] = [];
                if (!this.check(JjelTokenType.RPAREN)) {
                    do {
                        args.push(this.expression());
                    } while (this.match(JjelTokenType.COMMA));
                }
                this.consume(JjelTokenType.RPAREN, "Expected ')' after function arguments");
                return {
                    type: 'FunctionCall',
                    name: token.value,
                    args,
                    location: this.makeLocation(token, this.previous()),
                } as FunctionCallExpr;
            }

            // Regular identifier
            return {
                type: 'Identifier',
                name: token.value,
                location: this.makeLocation(token, token),
            } as IdentifierExpr;
        }

        if (this.check(JjelTokenType.DOUBLE_COLON)) throw this.error(this.peek(), DOUBLE_COLON_PLACE);
        throw this.error(this.peek(), "Expected expression");
    }

    /**
     * Handle (expr) or (params): body lambda
     */
    private parenthesizedOrLambda(): JjelExpression {
        const startToken = this.previous(); // the LPAREN

        // Try to parse as lambda parameters
        if (this.check(JjelTokenType.IDENTIFIER)) {
            const params: string[] = [];
            const firstIdent = this.advance();
            params.push(firstIdent.value);

            // Check if this is a lambda with multiple params
            while (this.match(JjelTokenType.COMMA)) {
                const paramToken = this.consume(JjelTokenType.IDENTIFIER, "Expected parameter name");
                params.push(paramToken.value);
            }

            if (this.match(JjelTokenType.RPAREN)) {
                // Could be lambda or parenthesized identifier
                if (this.match(JjelTokenType.ARROW)) {
                    // Multi-param lambda: (a, b) => expr
                    const body = this.expression();
                    return {
                        type: 'Lambda',
                        params,
                        body,
                        location: this.makeLocation(startToken, this.previous()),
                    } as LambdaExpr;
                }

                // If only one param and no arrow, it was a parenthesized identifier
                if (params.length === 1) {
                    return {
                        type: 'Identifier',
                        name: params[0],
                        location: this.makeLocation(firstIdent, firstIdent),
                    } as IdentifierExpr;
                }

                // Multiple identifiers without arrow is an error
                throw this.error(this.peek(), "Expected '=>' for lambda expression");
            }
        }

        // It's a parenthesized expression
        // Reset to just after LPAREN
        this.current--; // Back before any consumed tokens
        this.current = this.findTokenIndex(startToken) + 1;

        const expr = this.expression();
        this.consume(JjelTokenType.RPAREN, "Expected ')' after expression");
        return expr;
    }

    /**
     * arrayLiteral = [ (expression (, expression)*)? ]
     */
    private arrayLiteral(): ArrayLiteralExpr {
        const startToken = this.previous(); // the LBRACKET
        const elements: JjelExpression[] = [];

        if (!this.check(JjelTokenType.RBRACKET)) {
            do {
                elements.push(this.expression());
            } while (this.match(JjelTokenType.COMMA));
        }

        this.consume(JjelTokenType.RBRACKET, "Expected ']' after array elements");

        return {
            type: 'ArrayLiteral',
            elements,
            location: this.makeLocation(startToken, this.previous()),
        };
    }

    /**
     * objectLiteral = { (objectEntry (, objectEntry)*)? }
     * objectEntry   = (IDENTIFIER | STRING) : expression
     */
    private objectLiteral(): ObjectLiteralExpr {
        const startToken = this.previous(); // the LBRACE
        const entries: { key: string; value: JjelExpression }[] = [];

        if (!this.check(JjelTokenType.RBRACE)) {
            do {
                // Key: identifier or string
                let key: string;
                if (this.match(JjelTokenType.IDENTIFIER)) {
                    key = this.previous().value;
                } else if (this.match(JjelTokenType.STRING)) {
                    key = this.previous().value;
                } else {
                    throw this.error(this.peek(), "Expected property name (identifier or string) in object literal");
                }

                this.consume(JjelTokenType.COLON, "Expected ':' after property name in object literal");
                const value = this.expression();
                entries.push({ key, value });
            } while (this.match(JjelTokenType.COMMA));
        }

        this.consume(JjelTokenType.RBRACE, "Expected '}' after object literal");

        return {
            type: 'ObjectLiteral',
            entries,
            location: this.makeLocation(startToken, this.previous()),
        };
    }

    // ============================================
    // QUANTIFIER / CONTEXT EXPRESSIONS
    // ============================================

    /**
     * forall   = FORALL bindings [('such that' | '|') expression] [COLON expression]
     * bindings = names IN nullCoalesce (',' names IN nullCoalesce)*      -- R-FA-1, R-FA-5
     * names    = IDENT (',' IDENT)*
     * At least one of filter or ':' projection must be present.
     * '|' is an alias for 'such that' (filter separator).
     * Uses nullCoalesce (not expression) for collection to avoid consuming keywords.
     * One variable builds the ForAll node as always. Several are desugared (R-FA-6, amended
     * by docs/discovery/discovery_2026-11-02_jjel_forall_multivar.md F1): `forall x in A, <rest>`
     * is `(forall x in A : <rest>).flatten()`; the filter and the projection go to the innermost
     * forall, and without a projection it yields the record `{ x, y, ... }` (R-FA-3).
     */
    private forAll(): JjelExpression {
        const startToken = this.peek();
        this.consume(JjelTokenType.FORALL, "Expected 'forall'");
        const bindings = this.bindings('forall');

        let filter: JjelExpression | undefined;
        let projection: JjelExpression | undefined;

        if (this.match(JjelTokenType.SUCH)) {
            this.consume(JjelTokenType.THAT, "Expected 'that' after 'such'");
            filter = this.expression(); // full expression — allows exists/forall/with/if
        } else if (this.match(JjelTokenType.PIPE)) {
            filter = this.expression(); // '|' is alias for 'such that'
        }

        if (this.match(JjelTokenType.COLON)) {
            projection = this.expression();
        }

        if (!filter && !projection) {
            throw this.error(this.peek(), "forall requires 'such that' / '|' clause, ':' projection, or both");
        }

        const location = this.makeLocation(startToken, this.previous());
        if (bindings.length === 1) {
            return {
                type: 'ForAll',
                variable: bindings[0].name,
                collection: bindings[0].collection,
                filter,
                projection,
                location,
            };
        }

        const record: ObjectLiteralExpr = {
            type: 'ObjectLiteral',
            entries: bindings.map(b => ({ key: b.name, value: { type: 'Identifier', name: b.name, location } as IdentifierExpr })),
            location,
        };
        const last = bindings[bindings.length - 1];
        let inner: JjelExpression = {
            type: 'ForAll',
            variable: last.name,
            collection: last.collection,
            filter,
            projection: projection ?? record,
            location,
        };
        for (let i = bindings.length - 2; i >= 0; i--) {
            const outer: ForAllExpr = { type: 'ForAll', variable: bindings[i].name, collection: bindings[i].collection, projection: inner, location };
            inner = { type: 'MethodCall', object: outer, method: 'flatten', args: [], location };
        }
        return inner;
    }

    /**
     * exists = EXISTS bindings ('such that' | '|') expression
     * NOTE: ':' is NOT accepted for exists — use 'such that' or '|' instead.
     * Several variables nest (R-FA-4, R-FA-6): `exists x in A, <rest> such that P` is
     * `exists x in A such that (exists <rest> such that P)`.
     */
    private exists(): ExistsExpr {
        const startToken = this.peek();
        this.consume(JjelTokenType.EXISTS, "Expected 'exists'");
        const bindings = this.bindings('exists');

        if (this.match(JjelTokenType.SUCH)) {
            this.consume(JjelTokenType.THAT, "Expected 'that' after 'such'");
        } else if (this.match(JjelTokenType.PIPE)) {
            // '|' is alias for 'such that'
        } else if (this.check(JjelTokenType.COLON)) {
            throw this.error(this.peek(), "exists does not accept ':' as separator — use 'such that' or '|' instead");
        } else {
            throw this.error(this.peek(), "exists requires 'such that' or '|' followed by predicate");
        }

        let predicate = this.expression();

        const location = this.makeLocation(startToken, this.previous());
        for (let i = bindings.length - 1; i > 0; i--) {
            predicate = { type: 'Exists', variable: bindings[i].name, collection: bindings[i].collection, predicate, location };
        }
        return {
            type: 'Exists',
            variable: bindings[0].name,
            collection: bindings[0].collection,
            predicate,
            location,
        };
    }

    /**
     * The binding list of forall / exists, one entry per variable, left to right; the names of
     * `x, y in S` share the collection node. A name bound twice is an error (R-FA-5), and so is a
     * collection of `x, y in S` that reads a name of its own list but the last: the copy of S that
     * y ranges over would read the new x (discovery F2).
     */
    private bindings(keyword: 'forall' | 'exists'): Array<{ name: string; collection: JjelExpression }> {
        const out: Array<{ name: string; collection: JjelExpression }> = [];
        const seen = new Set<string>();
        do {
            const names = [this.consume(JjelTokenType.IDENTIFIER, out.length === 0 ? `Expected variable name after '${keyword}'` : "Expected variable name after ','")];
            while (this.match(JjelTokenType.COMMA)) {
                names.push(this.consume(JjelTokenType.IDENTIFIER, "Expected variable name after ','"));
            }
            this.consume(JjelTokenType.IN, names.length === 1 ? "Expected 'in' after variable name" : "Expected 'in' after variable names");
            for (const n of names) {
                if (seen.has(n.value)) throw this.error(n, `Variable '${n.value}' is bound twice in one ${keyword}`);
                seen.add(n.value);
            }

            // Collection: stop before 'such', 'that', ':', '|', ',', keywords
            const collection = this.nullCoalesce();
            for (const n of names.slice(0, -1)) {
                if (readsName(collection, n.value)) {
                    throw this.error(n, `The collection of '${names.map(t => t.value).join(', ')} in …' reads '${n.value}', which the list itself binds: rename the variable`);
                }
            }
            for (const n of names) out.push({ name: n.value, collection });
        } while (this.bindingContinues() && this.match(JjelTokenType.COMMA));
        return out;
    }

    /** At ',' after a collection: the bindings go on only if `IDENT (',' IDENT)* in` follows (R-FA-5). */
    private bindingContinues(): boolean {
        const at = (k: number) => this.tokens[this.current + k]?.type;
        if (at(0) !== JjelTokenType.COMMA || at(1) !== JjelTokenType.IDENTIFIER) return false;
        let k = 1;
        while (at(k + 1) === JjelTokenType.COMMA && at(k + 2) === JjelTokenType.IDENTIFIER) k += 2;
        return at(k + 1) === JjelTokenType.IN;
    }

    /**
     * withDo = WITH nullCoalesce DO expression
     */
    private withDo(): WithDoExpr {
        const startToken = this.peek();
        this.consume(JjelTokenType.WITH, "Expected 'with'");
        const context = this.nullCoalesce(); // stop before 'do'
        this.consume(JjelTokenType.DO, "Expected 'do' after context expression");
        const body = this.expression();

        return {
            type: 'WithDo',
            context,
            body,
            location: this.makeLocation(startToken, this.previous()),
        };
    }

    /**
     * argumentList = (expression (, expression)*)?
     */
    private argumentList(): JjelExpression[] {
        const args: JjelExpression[] = [];

        if (!this.check(JjelTokenType.RPAREN)) {
            do {
                args.push(this.expression());
            } while (this.match(JjelTokenType.COMMA));
        }

        return args;
    }

    // ============================================
    // HELPER METHODS
    // ============================================

    private match(...types: JjelTokenType[]): boolean {
        for (const type of types) {
            if (this.check(type)) {
                this.advance();
                return true;
            }
        }
        return false;
    }

    private check(type: JjelTokenType): boolean {
        if (this.isAtEnd()) return false;
        return this.peek().type === type;
    }

    private advance(): JjelToken {
        if (!this.isAtEnd()) this.current++;
        return this.previous();
    }

    private isAtEnd(): boolean {
        return this.peek().type === JjelTokenType.EOF;
    }

    private peek(): JjelToken {
        return this.tokens[this.current];
    }

    private previous(): JjelToken {
        return this.tokens[this.current - 1];
    }

    /**
     * interpolatedString = STRING_PART (DOLLAR_LBRACE STRING_PART)* DOLLAR_LBRACE STRING,
     * as an `interpolation` lexer emits it; the node spans from quote to quote.
     */
    private interpolatedString(): InterpolatedStringExpr {
        const startToken = this.advance();
        const parts: InterpolatedStringPart[] = [];
        let text = startToken;
        for (;;) {
            if (text.value !== '') parts.push({ kind: 'text', value: text.value });
            if (text.type === JjelTokenType.STRING) break;
            const hole = this.consume(JjelTokenType.DOLLAR_LBRACE, "Expected '${' in an interpolated string");
            parts.push({ kind: 'expression', expr: this.hole(hole) });
            if (!this.match(JjelTokenType.STRING_PART) && !this.match(JjelTokenType.STRING)) {
                throw this.error(this.peek(), 'Expected the rest of the interpolated string');
            }
            text = this.previous();
        }
        return {
            type: 'InterpolatedString',
            parts,
            location: this.makeLocation(startToken, text),
        };
    }

    /**
     * The expression of a hole: its source lexed and parsed again with the same
     * options, to its end, then every location and error moved from the hole's
     * source to the template's (offset, line, and column on the hole's first line).
     */
    private hole(token: JjelToken): JjelExpression {
        const shiftLine = (line: number) => line + token.line - 1;
        const shiftColumn = (line: number, column: number) => (line === 1 ? column + token.column - 1 : column);
        const fail = (errors: { message: string; line: number; column: number }[]): Error => {
            for (const e of errors) {
                this.errors.push({ message: e.message, line: shiftLine(e.line), column: shiftColumn(e.line, e.column) });
            }
            return new Error(errors[0].message);
        };

        const lexed = new JjelLexer(token.value, { interpolation: true }).tokenize();
        if (lexed.errors.length > 0) throw fail(lexed.errors);

        const result = new JjelParser(lexed.tokens, { interpolation: true }).parseStrict();
        if (result.errors.length > 0) throw fail(result.errors);
        if (!result.expression) throw this.error(token, "Expected an expression inside '${}'");

        const shift = (p: ASTLocation['start']): ASTLocation['start'] => ({
            line: shiftLine(p.line),
            column: shiftColumn(p.line, p.column),
            ...(p.offset === undefined ? {} : { offset: p.offset + token.start }),
        });
        // Position objects are shared between nodes (makeLocationFromExprs), so
        // each node gets a new location and none is shifted in place.
        const seen = new Set<object>();
        const walk = (node: unknown): void => {
            if (node === null || typeof node !== 'object' || seen.has(node)) return;
            seen.add(node);
            if (Array.isArray(node)) {
                node.forEach(walk);
                return;
            }
            const obj = node as { location?: ASTLocation } & Record<string, unknown>;
            for (const key of Object.keys(obj)) {
                if (key !== 'location') walk(obj[key]);
            }
            if (obj.location) obj.location = { start: shift(obj.location.start), end: shift(obj.location.end) };
        };
        walk(result.expression);
        return result.expression;
    }

    private consume(type: JjelTokenType, message: string): JjelToken {
        if (this.check(type)) return this.advance();
        throw this.error(this.peek(), message);
    }

    /** memberName = IDENTIFIER | keyword (see MEMBER_NAME_TYPES). */
    private consumeMemberName(message: string): JjelToken {
        if (!this.isAtEnd() && MEMBER_NAME_TYPES.has(this.peek().type)) return this.advance();
        throw this.error(this.peek(), message);
    }

    private error(token: JjelToken, message: string): Error {
        this.errors.push({
            message,
            line: token.line,
            column: token.column,
        });
        return new Error(message);
    }

    private findTokenIndex(token: JjelToken): number {
        return this.tokens.findIndex(t =>
            t.start === token.start && t.line === token.line
        );
    }

    private getStartToken(expr: JjelExpression): JjelToken {
        // Return a synthetic token from the expression's location
        const loc = expr.location;
        if (!loc) {
            return this.tokens[0];
        }
        return {
            type: JjelTokenType.IDENTIFIER,
            value: '',
            line: loc.start.line,
            column: loc.start.column,
            start: loc.start.offset || 0,
            end: loc.end.offset || 0,
        };
    }

    private makeLocation(start: JjelToken, end: JjelToken): ASTLocation {
        return {
            start: { line: start.line, column: start.column, offset: start.start },
            end: { line: end.line, column: end.column, offset: end.end },
        };
    }

    private makeLocationFromExprs(left: JjelExpression, right: JjelExpression): ASTLocation | undefined {
        if (!left.location || !right.location) return undefined;
        return {
            start: left.location.start,
            end: right.location.end,
        };
    }
}

/**
 * `e` reads the free name `name`: a lambda parameter, a forall / exists variable of the same name
 * hide it below their binder. Used by the binding list of forall / exists (discovery F2).
 */
function readsName(node: unknown, name: string): boolean {
    if (node === null || typeof node !== 'object') return false;
    if (Array.isArray(node)) return node.some(n => readsName(n, name));
    const e = node as JjelExpression;
    switch (e.type) {
        case 'Identifier':
            return e.name === name;
        case 'Lambda':
            return !e.params.includes(name) && readsName(e.body, name);
        case 'ForAll':
            return readsName(e.collection, name) || (e.variable !== name && (readsName(e.filter, name) || readsName(e.projection, name)));
        case 'Exists':
            return readsName(e.collection, name) || (e.variable !== name && readsName(e.predicate, name));
    }
    return Object.entries(e).some(([k, v]) => k !== 'location' && readsName(v, name));
}

/**
 * Convenience function to parse tokens into an AST
 */
export function parse(tokens: JjelToken[]): JjelParserResult {
    const parser = new JjelParser(tokens);
    return parser.parse();
}

/**
 * Convenience function to parse a source string directly
 */
export function parseExpression(source: string): JjelParserResult {
    const lexer = new JjelLexer(source);
    const { tokens, errors: lexerErrors } = lexer.tokenize();

    if (lexerErrors.length > 0) {
        return {
            expression: null,
            errors: lexerErrors.map((e: JjelLexerError) => ({
                message: e.message,
                line: e.line,
                column: e.column,
            })),
        };
    }

    const parser = new JjelParser(tokens);
    return parser.parse();
}

/**
 * `parseExpression` that requires the end of the input (R-SIM-41): the parse
 * of the `Expression` type, guards and actions. `parseExpression` itself keeps
 * dropping trailing tokens for its other callers (ticket of R-SIM-41).
 */
export function parseExpressionStrict(source: string): JjelParserResult {
    const lexer = new JjelLexer(source);
    const { tokens, errors: lexerErrors } = lexer.tokenize();

    if (lexerErrors.length > 0) {
        return {
            expression: null,
            errors: lexerErrors.map((e: JjelLexerError) => ({
                message: e.message,
                line: e.line,
                column: e.column,
            })),
        };
    }

    const parser = new JjelParser(tokens);
    return parser.parseStrict();
}

/**
 * Parse a template (R-GEN-10): `parseExpressionStrict` with interpolation on,
 * so `"…${…}…"` builds `InterpolatedStringExpr`. The twin of `parseAction`;
 * no other entry point turns interpolation on.
 */
export function parseTemplate(source: string): JjelParserResult {
    const lexer = new JjelLexer(source, { interpolation: true });
    const { tokens, errors: lexerErrors } = lexer.tokenize();

    if (lexerErrors.length > 0) {
        return {
            expression: null,
            errors: lexerErrors.map((e: JjelLexerError) => ({
                message: e.message,
                line: e.line,
                column: e.column,
            })),
        };
    }

    const parser = new JjelParser(tokens, { interpolation: true });
    return parser.parseStrict();
}

/**
 * Parse a template body in text mode (R-GEN-26): the whole source is the inside
 * of one interpolated string (lexer option `textBody`), so the result is an
 * `InterpolatedStringExpr` whose positions are already the body's own. Holes
 * parse as in `parseTemplate`.
 */
export function parseTemplateText(source: string): JjelParserResult {
    const lexer = new JjelLexer(source, { textBody: true });
    const { tokens, errors: lexerErrors } = lexer.tokenize();

    if (lexerErrors.length > 0) {
        return {
            expression: null,
            errors: lexerErrors.map((e: JjelLexerError) => ({
                message: e.message,
                line: e.line,
                column: e.column,
            })),
        };
    }

    const parser = new JjelParser(tokens, { interpolation: true });
    return parser.parseTextBody();
}

/**
 * Parse an action, `<target>.[attribute] := <expression>` (R-SIM-17, R-SIM-40).
 * `options.dcn` admits `<expr>.<feature> := <expression>` too (R-DCN-12), and
 * with `options.bareTarget` a bare `<feature> := <expression>` as `self.<feature>` (R-DCN-54).
 */
export function parseAction(source: string, options?: JjelActionParseOptions): JjelActionParserResult {
    const lexer = new JjelLexer(source, { actionMode: true });
    const { tokens, errors: lexerErrors } = lexer.tokenize();

    if (lexerErrors.length > 0) {
        return {
            action: null,
            errors: lexerErrors.map((e: JjelLexerError) => ({
                message: e.message,
                line: e.line,
                column: e.column,
            })),
        };
    }

    const parser = new JjelParser(tokens);
    return parser.parseAction(options);
}
