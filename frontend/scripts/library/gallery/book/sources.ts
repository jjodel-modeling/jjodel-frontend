/**
 * The sources of the book's gallery projects (P-2026-12-10-1400): the listings of *Model-Driven Engineering with
 * Jjodel*, verbatim where the book prints them, and the metamodels and sample models of Chapter 11 that the book
 * names but defines nowhere (UML_MM/JavaMM, ERD/Relational, SimpleUML/SimpleRDBMS), derived from what its listings
 * read and write (Juri's choice, 2026-12-10). build-book.ts runs them in the app; the guide quotes them.
 *
 * Book paths are relative to jjodel_book/author.
 */

/** A script saved in the project (`DProject.scripts`), at the level it changes. */
export interface BookScript { name: string; level: 'M2' | 'M1'; text: string }

/** A metamodel built by New metamodel then the Console's JjScript at M2. */
export interface BookMetamodel { name: string; m2: string }

/** A model built by New model then the Console's JjScript at M1. */
export interface BookModel { name: string; of: string; m1: string }

/** A transformation of the Transformation Editor. */
export interface BookTransformation { name: string; from: string; to: string; code: string }

/** A validation rule, written as the rule authoring surface writes it. */
export interface BookRule { name: string; context: string; body: string; message: string; enabled: boolean }

// ── Chapter 9: the rules (part2/ch-validation.tex:72-105, 231-263) ───────────────────────────────────────────────

export const CH9_RULES: BookRule[] = [
    // hasOutgoingTransition is in version 1 already.
    { name: 'oneInitialState', context: 'State', body: '(forall s in State.instances such that s.isInitial).size == 1',
      message: 'The machine must have exactly one initial state', enabled: true },
    { name: 'uniqueStateNames', context: 'State', body: 'not (exists x, y in State.instances such that x != y and x.name == y.name)',
      message: 'Two states share a name', enabled: true },
    { name: 'transitionsHaveTargetProjection', context: 'State', body: 'forall t in ownedTransitions: t.nextState != null',
      message: 'A transition has no next state (projection form: not evaluable, see Chapter 9)', enabled: false },
    { name: 'transitionsHaveTarget', context: 'State', body: 'ownedTransitions.all(t => t.nextState != null)',
      message: 'A transition has no next state', enabled: false },
];

// ── Chapter 13 (part3/ch13-jjscript.tex), Chapter 12 (part2/ch-codegen.tex:514), Chapter 15
//    (part2/ch10-coevolution.tex:497-531), Chapter 17 (part3/ch14-jjodie.tex:368-410) ─────────────────────────────

export const SCRIPTS: BookScript[] = [
    { name: 'Ch13.1 create a class', level: 'M2', text: 'create class State' },
    { name: 'Ch13.2 classes and features', level: 'M2', text: [
        'create class State', 'create class Transition', 'create abstract class NamedElement',
        'create attribute isInitial in State type Boolean', 'create attribute name in NamedElement type String',
        'create reference nextState in Transition type State [1]', 'create containment ownedTransitions in State type Transition [*]',
    ].join('\n') },
    { name: 'Ch13.3 inheritance', level: 'M2', text: 'State extends NamedElement' },
    { name: 'Ch13.4 set a property', level: 'M2', text: 'set State.abstract = true' },
    { name: 'Ch13.5 an instance', level: 'M1', text: 'create instance of State "red"\nset red.name = "Red"\nset red.isInitial = true' },
    { name: 'Ch13.6 forall', level: 'M2', text: 'forall a in classes such that a.attributes.isEmpty\n  do set a.abstract = true' },
    { name: 'Ch13.7 let and confirm', level: 'M2', text: 'let $ok = confirm("Delete every derived attribute?")\n  in forall a in attributes such that a.isDerived do delete a' },
    { name: 'Ch13.8 the StateMachine metamodel', level: 'M2', text: [
        'create abstract class NamedElement', 'create attribute name in NamedElement type String', '',
        'create class State', 'create attribute isInitial in State type Boolean', 'create attribute isFinal in State type Boolean',
        'State extends NamedElement', '',
        'create class Transition', 'create class Event', 'Transition extends NamedElement', 'Event extends NamedElement', '',
        'create containment ownedTransitions in State type Transition [*]', 'create reference nextState in Transition type State [1]',
        'create reference event in Transition type Event [?]',
    ].join('\n') },
    { name: 'Ch13.9 the TrafficLight model', level: 'M1', text: [
        'create instance of State "red"', 'set red.name = "Red"', 'set red.isInitial = true',
        'create instance of State "green"', 'set green.name = "Green"', 'create instance of State "yellow"', 'set yellow.name = "Yellow"', '',
        'create instance of Event "timer"', 'set timer.name = "timerExpired"', '',
        'create instance of Transition "toGreen" in red.ownedTransitions', 'set toGreen.name = "toGreen"', 'set toGreen.nextState = green', 'set toGreen.event = timer',
        'create instance of Transition "toYellow" in green.ownedTransitions', 'set toYellow.name = "toYellow"', 'set toYellow.nextState = yellow', 'set toYellow.event = timer',
        'create instance of Transition "toRed" in yellow.ownedTransitions', 'set toRed.name = "toRed"', 'set toRed.nextState = red', 'set toRed.event = timer',
    ].join('\n') },
    { name: 'Ch12 pedestrianButton (run on a copy)', level: 'M1', text: [
        'create instance of Event "pedestrianButton"', 'set pedestrianButton.name = "pedestrianButton"',
        'create instance of Transition "toYellowOnDemand" in Green.ownedTransitions', 'set toYellowOnDemand.name = "toYellowOnDemand"',
        'set toYellowOnDemand.nextState = Yellow', 'set toYellowOnDemand.event = pedestrianButton',
    ].join('\n') },
    { name: 'Ch15 step 1 add trigger (run on a copy)', level: 'M2', text: 'create attribute trigger in Transition type String' },
    { name: 'Ch15 step 3 fill trigger (run on a copy)', level: 'M1', text: 'forall t in Transition.instances such that t.event != null do let $n = t.event.name in set t.trigger = $n' },
    { name: 'Ch15 step 4 delete Event (run on a copy)', level: 'M2', text: 'delete class Event' },
    { name: 'Ch17.1 State', level: 'M2', text: 'create class State\ncreate attribute isInitial in State type Boolean\ncreate attribute isFinal in State type Boolean' },
    { name: 'Ch17.2 Transition', level: 'M2', text: 'create class Transition\ncreate containment ownedTransitions in State type Transition [*]' },
    { name: 'Ch17.3 three states', level: 'M1', text: 'create instance of State "Red"\nset Red.isInitial = true\ncreate instance of State "Green"\ncreate instance of State "Yellow"' },
];

// ── Chapter 16: Timing (part3/ch12-multiview-collaborative.tex:155-300) ──────────────────────────────────────────
// Timer extends NamedElement and its two references are typed by StateMachine classes: they are written after the
// dependency is declared, so the build adds them (see build-book.ts `timing`). The durations of greenTimer and
// yellowTimer are not in the book (only redTimer, 30).

export const TIMING = {
    metamodel: 'Timing', model: 'TrafficLightTiming',
    m2: 'create class Timer\ncreate attribute duration in Timer type Integer',
    timers: [
        { name: 'redTimer', duration: 30, state: 'Red' },
        { name: 'greenTimer', duration: 25, state: 'Green' },
        { name: 'yellowTimer', duration: 5, state: 'Yellow' },
    ],
};

// ── Chapter 14: the environment (part2/ch-datamanager.tex:534-545) ───────────────────────────────────────────────

export const ENVIRONMENT = {
    topLevel: ['State', 'Event'],
    profile: 'Operator',
    permissions: { State: 'read', Transition: 'read' } as Record<string, 'hidden' | 'read' | 'edit'>, // Event: edit, the default
};

// ── Chapter 11: the metamodels and the sample models (derived from the listings) ─────────────────────────────────

export const CH11_METAMODELS: BookMetamodel[] = [
    { name: 'PetriNetMM', m2: [ // ch09-jjtl.tex:937-947
        'create class Place', 'create attribute tokens in Place type Integer',
        'create class Transition', 'create attribute name in Transition type String',
        'create class Arc', 'create attribute weight in Arc type Integer',
        'create reference source in Arc type Place [?]', 'create reference target in Arc type Place [?]',
        'create containment inputArcs in Transition type Arc [*]', 'create containment outputArcs in Transition type Arc [*]',
    ].join('\n') },
    { name: 'SimpleUML', m2: [
        'create class Package', 'create attribute name in Package type String',
        'create class PrimitiveDataType', 'create attribute name in PrimitiveDataType type String',
        'create class Attribute', 'create attribute name in Attribute type String', 'create reference type in Attribute type PrimitiveDataType [?]',
        'create class Class', 'create attribute name in Class type String', 'create attribute isPersistent in Class type Boolean',
        'create reference package in Class type Package [?]', 'create containment attrs in Class type Attribute [*]',
    ].join('\n') },
    { name: 'SimpleRDBMS', m2: [
        'create class Schema', 'create attribute name in Schema type String',
        'create class Column', 'create attribute name in Column type String', 'create attribute type in Column type String',
        'create class Table', 'create attribute name in Table type String',
        'create reference schema in Table type Schema [?]', 'create containment cols in Table type Column [*]',
    ].join('\n') },
    { name: 'ERD', m2: [
        'create class Attribute', 'create attribute name in Attribute type String', 'create attribute type in Attribute type String',
        'create attribute isKey in Attribute type Boolean',
        'create class Entity', 'create attribute name in Entity type String', 'create containment ownedAttributes in Entity type Attribute [*]',
        'create class Relationship', 'create attribute name in Relationship type String',
        'create reference left in Relationship type Entity [1]', 'create reference right in Relationship type Entity [1]',
    ].join('\n') },
    { name: 'Relational', m2: [
        'create class Column', 'create attribute name in Column type String', 'create attribute type in Column type String',
        'create attribute isPrimaryKey in Column type Boolean',
        'create class Table', 'create attribute name in Table type String', 'create containment columns in Table type Column [*]',
        'create class ForeignKey', 'create attribute name in ForeignKey type String',
        'create reference source in ForeignKey type Table [1]', 'create reference target in ForeignKey type Table [1]',
    ].join('\n') },
    { name: 'UML_MM', m2: [
        'create class Attribute', 'create attribute name in Attribute type String', 'create attribute type in Attribute type String',
        'create attribute isDerived in Attribute type Boolean',
        'create class Class', 'create attribute name in Class type String', 'create attribute isAbstract in Class type Boolean',
        'create reference superClass in Class type Class [?]', 'create containment attributes in Class type Attribute [*]',
    ].join('\n') },
    { name: 'JavaMM', m2: [
        'create class Field', 'create attribute name in Field type String', 'create attribute type in Field type String',
        'create class Method', 'create attribute name in Method type String', 'create attribute returnType in Method type String',
        'create attribute body in Method type String',
        'create class JavaClass', 'create attribute name in JavaClass type String', 'create attribute isAbstract in JavaClass type Boolean',
        'create reference superClass in JavaClass type JavaClass [?]',
        'create containment fields in JavaClass type Field [*]', 'create containment methods in JavaClass type Method [*]',
    ].join('\n') },
];

export const CH11_MODELS: BookModel[] = [
    { name: 'Shop', of: 'SimpleUML', m1: [
        'create instance of Package "shop"', 'set shop.name = "shop"',
        'create instance of PrimitiveDataType "String"', 'set String.name = "String"',
        'create instance of PrimitiveDataType "Integer"', 'set Integer.name = "Integer"',
        'create instance of Class "Customer"', 'set Customer.name = "Customer"', 'set Customer.isPersistent = true', 'set Customer.package = shop',
        'create instance of Attribute "customerName" in Customer.attrs', 'set customerName.name = "name"', 'set customerName.type = String',
        'create instance of Attribute "customerAge" in Customer.attrs', 'set customerAge.name = "age"', 'set customerAge.type = Integer',
        'create instance of Class "Order"', 'set Order.name = "Order"', 'set Order.isPersistent = true', 'set Order.package = shop',
        'create instance of Attribute "orderNumber" in Order.attrs', 'set orderNumber.name = "number"', 'set orderNumber.type = Integer',
        'create instance of Class "Cart"', 'set Cart.name = "Cart"', 'set Cart.isPersistent = false', 'set Cart.package = shop',
    ].join('\n') },
    { name: 'LibraryER', of: 'ERD', m1: [
        'create instance of Entity "Book"', 'set Book.name = "Book"',
        'create instance of Attribute "isbn" in Book.ownedAttributes', 'set isbn.name = "isbn"', 'set isbn.type = "String"', 'set isbn.isKey = true',
        'create instance of Attribute "title" in Book.ownedAttributes', 'set title.name = "title"', 'set title.type = "String"', 'set title.isKey = false',
        'create instance of Entity "Author"', 'set Author.name = "Author"',
        'create instance of Attribute "authorName" in Author.ownedAttributes', 'set authorName.name = "name"', 'set authorName.type = "String"', 'set authorName.isKey = true',
        'create instance of Attribute "born" in Author.ownedAttributes', 'set born.name = "born"', 'set born.type = "Integer"', 'set born.isKey = false',
        'create instance of Relationship "writtenBy"', 'set writtenBy.name = "writtenBy"', 'set writtenBy.left = Book', 'set writtenBy.right = Author',
    ].join('\n') },
    { name: 'Accounts', of: 'UML_MM', m1: [
        'create instance of Class "bankAccount"', 'set bankAccount.name = "bank account"', 'set bankAccount.isAbstract = true',
        'create instance of Attribute "accountNumber" in bankAccount.attributes', 'set accountNumber.name = "account number"', 'set accountNumber.type = "String"', 'set accountNumber.isDerived = false',
        'create instance of Attribute "balance" in bankAccount.attributes', 'set balance.name = "balance"', 'set balance.type = "double"', 'set balance.isDerived = false',
        'create instance of Attribute "displayLabel" in bankAccount.attributes', 'set displayLabel.name = "display label"', 'set displayLabel.type = "String"', 'set displayLabel.isDerived = true',
        'create instance of Class "savingsAccount"', 'set savingsAccount.name = "savings account"', 'set savingsAccount.isAbstract = false', 'set savingsAccount.superClass = bankAccount',
        'create instance of Attribute "interestRate" in savingsAccount.attributes', 'set interestRate.name = "interest rate"', 'set interestRate.type = "double"', 'set interestRate.isDerived = false',
    ].join('\n') },
];

/** The four transformations of Chapter 11, verbatim (part2/ch09-jjtl.tex:956, 1067, 1159, 1217). */
export const CH11_TRANSFORMATIONS: BookTransformation[] = [
    { name: 'StateMachine2PetriNet', from: 'StateMachine', to: 'PetriNetMM', code: `transformation StateMachine2PetriNet

from StateMachine
to   PetriNetMM

State -> Place {
    tokens := if isInitial then 1 else 0
}

Transition -> Transition {
    name := name

    # Input arc: source state -> this transition
    -> inputArcs {
        -> Arc {
            source := parent
            weight := 1
        }
    }

    # Output arc: this transition -> target state
    -> outputArcs {
        -> Arc {
            target := nextState
            weight := 1
        }
    }
}
` },
    { name: 'UmlToRdbms', from: 'SimpleUML', to: 'SimpleRDBMS', code: `transformation UmlToRdbms

from SimpleUML
to   SimpleRDBMS

# Mapping 1: Package to Schema
Package -> Schema {
    name := name
}

# Mapping 2: Persistent Class to Table
Class -> Table where isPersistent {
    name   := name
    schema := package          -- resolved via the trace

    # Generated primary-key column
    -> cols {
        -> Column {
            name := name + "_tid"
            type := "NUMBER"
        }
    }

    # Columns from the attributes of the class
    -> cols {
        forall a in attrs
        -> Column {
            name := a.name
            type := convertType(a.type)
        }
    }
}

helper convertType(t: PrimitiveDataType) -> String {
    if t.name == "String" then "VARCHAR"
    else if t.name == "Integer" then "NUMBER"
    else "VARCHAR"
}
` },
    { name: 'ER_to_Relational', from: 'ERD', to: 'Relational', code: `transformation ER_to_Relational

from ERD
to   Relational

Entity -> Table {
    name    := name
    columns := ownedAttributes
}

Attribute -> Column {
    name         := name
    type         := type : String=VARCHAR, Integer=INTEGER, Boolean=BOOLEAN
    isPrimaryKey := isKey
}

Relationship -> ForeignKey {
    name   := name
    source := left
    target := right
}
` },
    { name: 'UML2Java', from: 'UML_MM', to: 'JavaMM', code: `transformation UML2Java

from UML_MM
to   JavaMM

Class -> JavaClass {
    name       := name.pascalCase()
    isAbstract := isAbstract
    superClass := superClass

    # Fields from non-derived attributes
    -> fields {
        forall a in attributes such that not a.isDerived
        -> Field {
            name := a.name.camelCase()
            type := a.type
        }
    }

    # Getter methods
    -> methods {
        forall a in attributes such that not a.isDerived
        -> Method {
            name       := "get" + a.name.pascalCase()
            returnType := a.type
            body       := "return this." + a.name.camelCase() + ";"
        }
    }
}
` },
];
