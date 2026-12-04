/**
 * JjEL Abstract Syntax Tree Types
 * Jjodel Expression Language - AST Definitions
 */

// ============================================
// BASE NODE
// ============================================

export interface ASTLocation {
    start: { line: number; column: number; offset?: number };
    end: { line: number; column: number; offset?: number };
}

export interface JjelASTNode {
    type: string;
    location?: ASTLocation;
}

// ============================================
// EXPRESSION UNION TYPE
// ============================================

export type JjelExpression =
    | LiteralExpr
    | IdentifierExpr
    | BinaryExpr
    | UnaryExpr
    | MemberAccessExpr
    | NullSafeMemberAccessExpr
    | MethodCallExpr
    | NullSafeMethodCallExpr
    | FunctionCallExpr
    | IfThenElseExpr
    | NullCoalesceExpr
    | IsTypeExpr
    | ImpliesExpr
    | LambdaExpr
    | ArrayLiteralExpr
    | InterpolatedStringExpr
    | ForAllExpr
    | ExistsExpr
    | WithDoExpr
    | IndexAccessExpr
    | ObjectLiteralExpr
    | StateAccessExpr
    | ClassificationTestExpr;

// ============================================
// LITERALS
// ============================================

/**
 * Literal values: strings, numbers, booleans, null
 * Examples: "hello", 42, 3.14, true, false, null
 */
export interface LiteralExpr extends JjelASTNode {
    type: 'Literal';
    value: string | number | boolean | null;
    dataType: 'EString' | 'EInt' | 'EDouble' | 'EBoolean' | 'null';
}

// ============================================
// IDENTIFIERS
// ============================================

/**
 * Variable or property reference
 * Examples: name, isAbstract, _privateField, element1
 */
export interface IdentifierExpr extends JjelASTNode {
    type: 'Identifier';
    name: string;
}

// ============================================
// OPERATORS
// ============================================

/**
 * Binary operators
 */
export type BinaryOperator =
    // Arithmetic
    | '+' | '-' | '*' | '/' | '%'
    // Comparison
    | '==' | '!=' | '<' | '>' | '<=' | '>='
    // Logical (word-based)
    | 'and' | 'or';

/**
 * Binary expression: a + b, x == y, a and b
 */
export interface BinaryExpr extends JjelASTNode {
    type: 'Binary';
    operator: BinaryOperator;
    left: JjelExpression;
    right: JjelExpression;
}

/**
 * Unary operators
 */
export type UnaryOperator = 'not' | '-';

/**
 * Unary expression: not x, -value
 */
export interface UnaryExpr extends JjelASTNode {
    type: 'Unary';
    operator: UnaryOperator;
    operand: JjelExpression;
}

// ============================================
// MEMBER ACCESS
// ============================================

/**
 * Property access: object.property
 * Examples: element.name, class.attributes
 */
export interface MemberAccessExpr extends JjelASTNode {
    type: 'MemberAccess';
    object: JjelExpression;
    property: string;
}

/**
 * Null-safe property access: object?.property
 * Returns null if object is null instead of throwing
 * Examples: parent?.name, element?.container?.name
 */
export interface NullSafeMemberAccessExpr extends JjelASTNode {
    type: 'NullSafeMemberAccess';
    object: JjelExpression;
    property: string;
}

// ============================================
// METHOD CALLS
// ============================================

/**
 * Method call: object.method(args)
 * Examples: name.toUpper(), list.filter(x: x.isPublic)
 */
export interface MethodCallExpr extends JjelASTNode {
    type: 'MethodCall';
    object: JjelExpression;
    method: string;
    args: JjelExpression[];
}

/**
 * Null-safe method call: object?.method(args)
 * Returns null if object is null
 * Examples: name?.toUpper(), parent?.getChildren()
 */
export interface NullSafeMethodCallExpr extends JjelASTNode {
    type: 'NullSafeMethodCall';
    object: JjelExpression;
    method: string;
    args: JjelExpression[];
}

/**
 * Standalone function call: name(args)
 * The callee resolves as either a registered builtin (from the evaluation
 * context) or a bound lambda. Used for JjTL constructs like `resolve(expr)`
 * and for helpers/builtins that take no receiver object.
 * Examples: resolve(nextState), formatName(person), now()
 */
export interface FunctionCallExpr extends JjelASTNode {
    type: 'FunctionCall';
    name: string;
    args: JjelExpression[];
}

// ============================================
// CONDITIONALS
// ============================================

/**
 * Conditional expression: if condition then a else b
 * Note: Uses keywords, NOT ternary operator
 * Examples: if isAbstract then "abstract" else "concrete"
 */
export interface IfThenElseExpr extends JjelASTNode {
    type: 'IfThenElse';
    condition: JjelExpression;
    thenBranch: JjelExpression;
    elseBranch: JjelExpression | null; // null for "if then" without "else"
}

/**
 * Null coalesce: a ?? b
 * Returns b if a is null
 * Examples: name ?? "unnamed", parent?.name ?? "no parent"
 */
export interface NullCoalesceExpr extends JjelASTNode {
    type: 'NullCoalesce';
    left: JjelExpression;
    right: JjelExpression;
}

// ============================================
// TYPE CHECKING
// ============================================

/**
 * Type check: expression is Type
 * Examples: element is Class, node is Package
 */
export interface IsTypeExpr extends JjelASTNode {
    type: 'IsType';
    expression: JjelExpression;
    targetType: string;
}

// ============================================
// LOGICAL IMPLICATION
// ============================================

/**
 * Logical implication: a implies b
 * Right-associative: a implies b implies c = a implies (b implies c)
 * Semantics: false implies anything = true; true implies x = x
 */
export interface ImpliesExpr extends JjelASTNode {
    type: 'Implies';
    left: JjelExpression;
    right: JjelExpression;
}

// ============================================
// LAMBDA
// ============================================

/**
 * Lambda expression: params => body
 * Single param: x => x.name
 * Multiple params: (a, b) => a + b
 */
export interface LambdaExpr extends JjelASTNode {
    type: 'Lambda';
    params: string[];
    body: JjelExpression;
}

// ============================================
// SET COMPREHENSION / QUANTIFIERS
// ============================================

/**
 * Universal quantifier / set comprehension: forall x in S [such that filter] [: projection]
 * At least one of filter or projection must be present.
 * Examples:
 *   forall a in attrs such that a.isPublic           — returns filtered set
 *   forall a in attrs : a.name                        — maps to names
 *   forall a in attrs such that a.isPublic : a.name  — filter then map
 */
export interface ForAllExpr extends JjelASTNode {
    type: 'ForAll';
    variable: string;
    collection: JjelExpression;
    filter?: JjelExpression;
    projection?: JjelExpression;
}

/**
 * Existential quantifier: exists x in S (such that | |) predicate
 * Returns true if any element satisfies the predicate.
 * NOTE: ':' is NOT accepted for exists — use 'such that' or '|'.
 * Examples:
 *   exists a in attrs such that a.type == "String"
 *   exists a in attrs | a.isPublic
 */
export interface ExistsExpr extends JjelASTNode {
    type: 'Exists';
    variable: string;
    collection: JjelExpression;
    predicate: JjelExpression;
}

// ============================================
// CONTEXT BINDING
// ============================================

/**
 * Context switch: with expr do body
 * Evaluates body with the context object's properties as implicit identifiers.
 * Example: with parent do name.camelCase()
 */
export interface WithDoExpr extends JjelASTNode {
    type: 'WithDo';
    context: JjelExpression;
    body: JjelExpression;
}

// ============================================
// INDEX ACCESS
// ============================================

/**
 * Array/object index access: expr[index]
 * Examples: items[0], matrix[i][j]
 */
export interface IndexAccessExpr extends JjelASTNode {
    type: 'IndexAccess';
    object: JjelExpression;
    index: JjelExpression;
}

// ============================================
// STATE ACCESS
// ============================================

/**
 * State access: expr.[attr] (R-SIM-18, R-SIM-40). The path locates the element,
 * the last segment is the attribute; `node.[attr]` is the presentation of the
 * element the expression is attached to, recognized by syntax (R-SIM-42).
 * Examples: self.[visits], self.target.[visits], model.[i], p.[tokens]
 */
export interface StateAccessExpr extends JjelASTNode {
    type: 'StateAccess';
    object: JjelExpression;
    attribute: string;
}

// ============================================
// CLASSIFICATION TEST
// ============================================

/**
 * Classification test: expr.in(V::D), true when the dynamic class D of the
 * viewpoint V is active for the receiver (R-DCN-7). A member call `in` whose
 * single argument is a qualified name; `in` with any other argument stays a
 * MethodCall. Evaluated through an accessor the caller binds (lane L3.3).
 * Examples: self.in(Mode::Charging), self.wau.in(Alert::Safe)
 */
export interface ClassificationTestExpr extends JjelASTNode {
    type: 'ClassificationTest';
    object: JjelExpression;
    viewpoint: string;
    dynamicClass: string;
}

// ============================================
// COLLECTIONS
// ============================================

/**
 * Array literal: [elem1, elem2, ...]
 * Examples: [], [1, 2, 3], ["a", "b", "c"]
 */
export interface ArrayLiteralExpr extends JjelASTNode {
    type: 'ArrayLiteral';
    elements: JjelExpression[];
}

// ============================================
// OBJECT LITERAL
// ============================================

/**
 * Object literal: {key1: expr1, key2: expr2, ...}
 * Keys can be identifiers or strings.
 * Examples: {name: "hello", count: 42}, {"my-key": value}, {}
 */
export interface ObjectLiteralExpr extends JjelASTNode {
    type: 'ObjectLiteral';
    entries: ObjectLiteralEntry[];
}

export interface ObjectLiteralEntry {
    key: string;
    value: JjelExpression;
}

// ============================================
// STRING INTERPOLATION
// ============================================

/**
 * Interpolated string: "Hello ${name}!"
 * Parts alternate between string text and expressions
 */
export interface InterpolatedStringExpr extends JjelASTNode {
    type: 'InterpolatedString';
    parts: InterpolatedStringPart[];
}

export type InterpolatedStringPart =
    | { kind: 'text'; value: string }
    | { kind: 'expression'; expr: JjelExpression };

// ============================================
// PARSER TYPES
// ============================================

export interface JjelParserError {
    message: string;
    line: number;
    column: number;
}

export interface JjelParserResult {
    expression: JjelExpression | null;
    errors: JjelParserError[];
}

/**
 * The target of a slot write, `<expr>.<feature> := <expression>`, parsed only
 * in the DCN action mode (R-DCN-12): `object` is the receiver, `attribute` the
 * feature it writes. Not an expression; the field names are those of
 * `StateAccessExpr`, so a reader of the attribute name reads either target.
 * Examples: self.battery, self.wau.speed
 */
export interface SlotTarget extends JjelASTNode {
    type: 'SlotTarget';
    object: JjelExpression;
    attribute: string;
}

/**
 * An action: `<target> := <expression>` (R-SIM-17, R-SIM-40). Not an
 * expression, so no evaluator ever meets an assignment: the target is a
 * state access whose attribute is never `marked` or `tokens` (R-SIM-30), or,
 * in the DCN action mode only, a slot of the receiver (R-DCN-12).
 */
export interface JjelAction {
    target: StateAccessExpr | SlotTarget;
    value: JjelExpression;
    location?: ASTLocation;
}

/** The options of `parseAction`: `dcn` selects the DCN action mode (R-DCN-12). Off by default. */
export interface JjelActionParseOptions {
    dcn?: boolean;
    /**
     * With `dcn`: a bare identifier target, `battery := e`, is the slot target
     * `self.battery` (R-DCN-54). Off by default; ignored without `dcn`.
     */
    bareTarget?: boolean;
}

export interface JjelActionParserResult {
    action: JjelAction | null;
    errors: JjelParserError[];
}
