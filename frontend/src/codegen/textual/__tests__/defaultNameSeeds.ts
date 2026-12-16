/**
 * Seed texts whose feature names equal their defaults (R-TXT-123), so the short print (R-TXT-124) drops their bindings
 * (P-2026-12-15-1355, follow-up of P-2026-12-15-1235: the 200 generated seeds of requiredRepeats.test.ts name no feature
 * by its default, 0 bindings dropped). Kept apart from the generator so its measured values stay as they are. Each text has
 * every binding written; `dropped` is the number of bindings its short print leaves to the default.
 */

export interface DefaultNameSeed {
    readonly label: string;
    readonly text: string;
    readonly dropped: number;
}

export const DEFAULT_NAME_SEEDS: readonly DefaultNameSeed[] = [
    {
        label: 'lists',
        text: `Model   ::= {Program} ;
Program ::= "program" name=NAME "{" {decls+=Decl} {stmts+=Stmt_} "}" ;
Decl    ::= "var" name=NAME ;
Skip    ::= "skip" ; (* extends Stmt *)
Halt    ::= "halt" ; (* extends Stmt *)
Stmt_   ::= Skip | Halt ;
`,
        dropped: 2,
    },
    {
        label: 'singles',
        text: `Model ::= {Pair} ;
Pair  ::= "pair" name=NAME "(" left=Left ")" ["=" init=Init] ;
Left  ::= "l" v=INT ;
Init  ::= "i" v=INT ;
`,
        dropped: 2,
    },
    {
        label: 'X {X}',
        text: `Model ::= {Seq} ;
Seq   ::= "seq" name=NAME items+=Item {items+=Item} ";" ;
Item  ::= "i" v=INT ;
`,
        dropped: 2,
    },
    {
        label: 'all-caps rule',
        text: `Model       ::= {Graph} ;
Graph       ::= "graph" name=NAME {nodes+=NODE} [httpRequest=HTTPRequest] ;
NODE        ::= "node" name=NAME ;
HTTPRequest ::= "get" url=STRING ;
`,
        dropped: 2,
    },
    {
        label: '_ rule',
        text: `Model ::= {Line} ;
Line  ::= "line" name=NAME expr=Expr_ {"," exprs+=Expr_} ;
Lit   ::= v=INT ; (* extends Expr *)
Ref   ::= "ref" target=NAME ; (* extends Expr *)
Expr_ ::= Lit | Ref ;
`,
        // Two defaults from one non-terminal: bare, `Expr_ {Expr_}` would read as one feature, so both stay bound.
        dropped: 0,
    },
    {
        label: '_ rule, alone',
        text: `Model ::= {Line} ;
Line  ::= "line" name=NAME {exprs+=Expr_} ;
Lit   ::= v=INT ; (* extends Expr *)
Ref   ::= "ref" target=NAME ; (* extends Expr *)
Expr_ ::= Lit | Ref ;
`,
        dropped: 1,
    },
];
