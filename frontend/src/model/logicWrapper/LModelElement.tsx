import {
    Abstract,
    Any,
    AttributePointers,
    ClassPointers,
    Constructor,
    Constructors,
    D,
    DataTransientProperties,
    Debug,
    DEdge,
    Defaults as TDefaults,
    Dictionary,
    DocString,
    DPointerTargetable,
    DState,
    DtoL, ECoreDetail,
    ECoreObject,
    ECoreSubPackage, EcoreXmiTags,
    EnumPointers,
    Function2,
    getWParams,
    GObject,
    GraphSize,
    Info,
    Instantiable,
    Json,
    L,
    Leaf,
    LEdge,
    LEdgePoint,
    LGraph,
    LGraphElement,
    LiteralPointers,
    Log,
    LogicContext,
    LPointerTargetable,
    LtoD,
    LVertex,
    LVoidVertex,
    ModelPointers,
    MultiSelectOptGroup,
    MultiSelectOption,
    Node,
    ObjectPointers,
    ObjectWithoutPointers,
    OperationPointers,
    orArr,
    Pack,
    Pack1,
    PackagePointers,
    PackArr,
    ParameterPointers,
    PointedBy,
    Pointer,
    Pointers,
    PrimitiveType,
    ReferencePointers,
    RuntimeAccessible,
    RuntimeAccessibleClass,
    Selectors,
    SetFieldAction,
    SetRootFieldAction,
    ShortAttribETypes,
    ShortAttribSuperTypes,
    store,
    TargetableProxyHandler,
    TRANSACTION,
    U,
    Uarr,
    unArr,
    Uobj,
    UX,
    windoww,
} from "../../joiner";
import { AFTER_UPDATE } from "../../redux/action/action";

import {
    AccessModifier,
    ECoreAnnotation,
    ECoreAttribute,
    ECoreClass,
    ECoreEnum,
    ECoreLiteral,
    ECoreOperation,
    ECorePackage,
    EcoreParser,
    ECoreReference,
    ECoreRoot
} from "../../api/data";
import {ValuePointers} from "./PointerDefinitions";
import {transientProperties} from "../../joiner/classes";
import {checkNameUniqueness, checkM2NameUniqueness, getNamespaceOf, m2KindOf, type M2NamespaceKind} from "./nameUniqueness";
import {lookupNamedEntry, uniqueModelName} from "../nameLookup";
import {isClassKind, isTypeKindAllowed, isDataTypeExtendsWriteAllowed} from "../classifierKindRules";
import { computeAttributeDefaults, describeAttributes, writeAttributeDefaults } from "../defaultValueSeed";
import { toast } from "../../components/Toast";
import React, {JSX} from "react";
import { checkObjectCreation, checkLinkCreation, checkValueAssignment, emitGuardViolation } from '../conformance/ConformanceGuard';
import {Dummy} from "../../common/Dummy";
import {inferAttributeType} from "../attributeTypeInference";

type outactions = {clear:(()=>void)[], set:(()=>void)[], immediatefire?: boolean};
export type SchemaMatchingScore = {
    id: Pointer<DClass>, score: number,
    excessFeatures: Dictionary<string>, matchingFeatures: Dictionary<string>, missingFeatures: Dictionary<string>,
    excessFeaturesCount: number, matchingFeaturesCount: number, missingFeaturesCount: number,
    isPartial: boolean,
    class:LClass, instantiable: boolean, namesMap: Dictionary<DocString<"feature name">>};


/**
 * The M2 create gate (S1-M2) — the create consults the SAME verdict as the rename.
 *
 * There is no single `get_addObject` at M2: the create primitives are eleven, spread
 * over five receivers (LPackage, LClass, LEnumerator, LOperation, LModel, plus the two
 * that build a classifier from a feature — `LReference.get_addClass` and
 * `LAttribute.get_addEnumerator`). This function is what keeps them from becoming
 * eleven rules: each one calls it, none of them decides anything.
 *
 * The gate is on the EXPLICIT name only, exactly as in `LValue.get_addObject` after
 * S1a. With none given, `DPointerTargetable.defaultname` computes the auto-name, and
 * gating that would refuse creates the rule has no verdict about — measured, an
 * auto-name cannot even see a sibling made in the same tick (`idlookup` resolves a
 * pending create by id but does not enumerate it). See
 * docs/discovery/discovery_2026-08-30_s1m2_una_regola.md §3.
 *
 * Call it BEFORE any TRANSACTION, never inside one: it adds no creator, and CLAUDE.md
 * §3.3 forbids wrapping one.
 *
 * @param father the PROSPECTIVE parent — the element the new one will hang from,
 *               which for `LReference.addClass` is the package, not the receiver.
 * @returns true when the caller must refuse and create nothing.
 */
function m2CreateRefused(
    father: LModelElement | undefined | null,
    kind: M2NamespaceKind,
    name: string | undefined,
    where: string
): boolean {
    if (!name) return false;
    const verdict = checkM2NameUniqueness({father, kind, name});
    if (!verdict.ok) {
        toast.error(verdict.reason as string, {title: 'Validation failed'});
        Log.ww(where + ' refused: ' + verdict.reason, {father, kind, name});
        return true;
    }
    // Case-sensitive by decision: the near-homonym is legal, and declared.
    if (verdict.warning) toast.warning(verdict.warning, {title: 'Near-duplicate name'});
    return false;
}


@Node
@RuntimeAccessible('DModelElement')
export class DModelElement extends DPointerTargetable {
    // static _super = DPointerTargetable;
    // static logic: typeof LModelElement;
    // static structure: typeof DModelElement;
    // static singleton: LModelElement;
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];

    id!: Pointer<DModelElement, 1, 1, LModelElement>;
    parent: Pointer<DModelElement, 0, 'N', LModelElement> = [];
    father!: Pointer<DModelElement, 1, 1, LModelElement>;
    annotations: Pointer<DAnnotation, 0, 'N', LAnnotation> = [];
    // for ecore t2m compatibilty, when i find a "classifier" collection with pointers of new elements,
    // i cannot immediately resolve them, so instead i store them and resolve later in .classes or .enumerators (same for structuralfeature)
    // __childrenToSort: Pointer<any>[] = []; obsoleted in m2, might be needed in m1
    // instances: Pointer<DModelElement, 0, 'N', LModelElement> = [];

    public static new(): DModelElement {
        Log.exx("DModelElement is abstract, cannot instantiate");
        return null as any;
        //return new Constructors(new DModelElement('dwc')).DPointerTargetable().DModelElement().end();
    }
    public static new3(...a:any): DModelElement {
        Log.exx("DModelElement is abstract, cannot instantiate");
        return null as any; }

    static LFromHtml(target?: Element | null): LModelElement | undefined { return LPointerTargetable.fromPointer(DModelElement.PtrFromHtml(target) as Pointer); }
    static DFromHtml(target?: Element | null): DModelElement | undefined { return DPointerTargetable.fromPointer(DModelElement.PtrFromHtml(target) as Pointer); }
    static PtrFromHtml(target?: Element | null): Pointer<DModelElement> | undefined {
        while (target) {
            if ((target.attributes as any).dataid) return (target.attributes as any).dataid.value;
            target = target.parentElement;
        }
        return undefined;
    }
}

@Leaf
@RuntimeAccessible('DAnnotationDetail')
export class DAnnotationDetail extends DModelElement {
    id!: Pointer<DAnnotationDetail, 1, 1, LAnnotationDetail>;
    // todo
}



@Abstract
@RuntimeAccessible('LModelElement')
export class LModelElement<Context extends LogicContext<DModelElement> = any, D extends DModelElement = DModelElement> extends LPointerTargetable {
    // extends Mixin(DModelElement0, LPointerTargetable)
    // static logic: typeof LModelElement;
    // static structure: typeof DModelElement;
    static singleton: LModelElement;
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    /*static ResolvePointer = resolvePointerFunction;
    private static ResolvePointers? = resolvePointersFunction;
    private resolvePointer<T extends DPointerTargetable = DPointerTargetable, LB extends number = 0, UB extends number = 0, RET extends LPointerTargetable = LPointerTargetable>(ptr: Pointer<T, LB, UB, RET>): RET | null {
        return LModelElement.ResolvePointer(ptr); }
    private resolvePointers<T extends DPointerTargetable = DPointerTargetable, LB extends number = 0, RET extends LPointerTargetable = LPointerTargetable>(ptr: Pointer<T, LB, 'N', RET>)
        : (RET | null)[] { return resolvePointersFunction(ptr); }
    */
    public __raw!: DModelElement;
    id!: Pointer<DModelElement, 1, 1, LModelElement>;
    parent!: LModelElement[];
    father!: LModelElement; // annotations can be children of everything. except them fathers are: Model, Package, Classifier(class+enum), Operation

    private __info_of__father = {type: "LModelElement", txt:"<a href=\"https://github.com/DamianoNaraku/jodel-react/wiki/LModelElement\"><span>The element containing this object.</span></a>"};
    public fatherList!: LModelElement[]; // chain of fathers going up recursively
    annotations!: LAnnotation[];
    children!: (LPackage | LClassifier | LTypedElement | LAnnotation | LObject | LValue)[];
    __info_of__children__: Info = {type: "LModelElement[]", txt: <div>Merging of all the subelement collections (attributes, references, parameters...) except annotations</div>}
    nodes!: LGraphElement[];
    node!: LGraphElement | undefined;

    // utilities to go up in the tree (singular names)
    model!: LModel; // utility, follow father chain until get a Model parent or null
    package!: LPackage | null;
    class!: LClass | null;
    enum!: LEnumerator | null;
    operation!: LOperation | null;
    subNodes!: LGraphElement[] | null;


    property!: keyof DModelElement;
    containers!: LNamedElement[]; // list of fathers until the model is reached.
    //name?:string;


    [key: `@${string}`]: LModelElement;
    [key: `$${string}`]: LModelElement;

    // protected _defaultGetter(c: Context, k: keyof Context["data"]): any {}

    td!: DataTransientProperties;
    transientData!: DataTransientProperties;
    __info_of__transientData: Info = {type: 'GObject (check it in console)', txt: 'Properties that are not persistent or shared in collaborative environments, such as cached values.'}
    __info_of__td: Info = {type: 'GObject (check it in console)', txt: 'Shorter alias for transient model.'}
    get_transientData(c: Context) { return transientProperties.modelElement[c.data.id] || {}; }
    get_td(c: Context) { return this.get_transientData(c); }
    set_td(val: never, c: Context) { return this.cannotSet('transient'); }
    set_transientData(val: never, c: Context) { return this.cannotSet('transient'); }
    // __info_of__transient: Info = {type: 'GObject (check it in console)', txt: 'Properties that are not persistent or shared in collaborative environments, such as cached values.'}
    // get_transient(c: Context) { return transientProperties.modelElement[c.data.id] || {}; }
    // set_transient(val: never, c: Context) { return this.cannotSet('transient'); }

    protected _defaultGetter(c: Context, k: keyof any): any {
        let targetObj = c.data;
        let proxyitself = c.proxyObject;
        // if not exist check for children names
        if (typeof k === "string" && k !== "children" && (!(k in c.data) && !(k in this))) { // __info_of_children__
            let lchildren: LPointerTargetable[];
            try { lchildren = this.get_children(c); }
            catch (e) { lchildren = []; }
            // let dchildren: DPointerTargetable[] = lchildren.map<DPointerTargetable>(l => l.__raw as any);
            let lc: GObject;
            let pk: string;
            if (TargetableProxyHandler.childKeys[k[0]]) { pk = k.substring(1); }
            else pk = k;
            if (Array.isArray(lchildren)) for (lc of lchildren) {
                let n = lc?.name;
                if (n && n.toLowerCase() === pk.toLowerCase()) return lc;
            }
        }
        return super.__defaultGetter(c, k);
    }

    // this one must return true or the js engine throws an exception
    protected _defaultSetter(val: any, c: GObject<Context>, k: string): true {
        if (this._setterFor$stuff_canReturnFalse(val, c as any, k as any)) return true;
        super._defaultSetter(val, c as any, k);
        return true;
    }
    // this one must be able to return false because is called by DObject and DValue default setters and return type is checked
    protected _setterFor$stuff_canReturnFalse(val: any, c: Context, k: keyof Context["data"] & string): boolean {
        // if (!["@", "$"].includes(k[0])) return false;
        if (!TargetableProxyHandler.childKeys[k[0]]) return false;
        let target: LPointerTargetable = (c.proxyObject as GObject)[k];
        if (!target) return false;
        let l;
        let tClassName: string = target.className;

        // messanger classNames (pass it to next sublevel)
        navigationloop: while(true) {
            switch (tClassName) {
                default: break navigationloop;
                case DPackage.cname:
                case DClass.cname:
                case DEnumerator.cname:
                case DObject.cname:
                    target = (target as LModelElement).children[0]; continue navigationloop;
            }
        }

        // actiong classNames
        switch (tClassName) {
            default: Log.exx("default setter not supported for model element: " + c.data.className, {c, k, val, target}); return false;
            case DEnumLiteral.cname:
                l = target as LEnumLiteral;
                switch (typeof val){
                    default: return false;
                    case "string": l.literal = val; return true;
                    case "number": l.ordinal = val; return true;
                }
                return false;
            case DValue.cname:
                // makes object.$x = 1      be equivalent to object.$x.value = 1 (or values if is arr)
                l = target as LValue;
                l.values = val;
                return true;
        }
    }

    // abstract get_ecore(c: LogicContext<any, any>): string;

    /*i
        set___childrenToSort(v: Pointer<any>[], c: Context){
            return this.cannotSet('__childrenToSort need to fuly erase the property i think');
         /*if (!v) return;
            if (!Array.isArray(v)) v = [v];
            for (let e of v) {
                if (e.className === '')
            }
            SetFieldAction.new(c.data, '__childrenToSort', v, '+=', false);

    }  */

    get_getByFullPath(c: Context): this['getByFullPath'] {
        return (path: string | string[]): L | null => {
            let patharr = Array.isArray(path) ? path : path.split('.');
            let rootType: typeof D;
            let root: L | null = Selectors.getByName(DModel, patharr[0], true, true) as L;
            // NB: do not use .parent or .model because the first key because it is the model name, and it might not be the current one.
            if (!root) return null;
            if (patharr.length === 1) return root;
            patharr.splice(0, 1);
            return root.getByPath(patharr);
        }
    }

    protected _convertEcoreToJom_m1(c: Context, ecore0: GObject): GObject{
        let ecore = {...ecore0};
        if (typeof ecore.features === "object" && ecore.features && !Array.isArray(ecore.features)) {
            // transform feature dictionary into array keeping name
            let arr = [];
            for (let k in ecore.features) {
                let v = ecore.features[k];
                if (!v || typeof v !== 'object') { Log.ww("Object.t2m() invalid argument: json.features must contain sub-objects", {json:ecore0, k, v}); continue; }
                if (Pointers.isPointer(k)) v.id = k;
                else v.name = k;
                arr.push(v);
            }
            ecore.features = arr;
        }
        else ecore.features = Uarr.asArray(ecore.features);

        ecore.__childrenToSort = Uarr.asArray(ecore.__childrenToSort);
        U.arrayMergeInPlace(ecore.features, ecore.__childrenToSort);
        delete ecore.__childrenToSort;

        // ecore.children = Uarr.asArray(ecore.children);
        // U.arrayMergeInPlace(ecore.features, ecore.children || []);
        // delete ecore.children;
        return ecore;
    }

    // used in Dummy.t2m()
    protected _convertEcoreToJom_m2(ecore: GObject): GObject{
        let ogKeys = Object.keys(ecore || {});
        // console.log('pre convert ecore', JSON.parse(JSON.stringify(ecore||{})));
        // remove xmi inline prefixs (@)
        function todo(key: string) { Log.exDevv('ecoreParser found unsupported key, this is dev\'s fault.', {key, val:ecore[key]}); }
        function del(k: string) { delete ecore[k] }
        for (let k of ogKeys) {
            let v = ecore[k];
            // if (typeof v === 'string') v = ecore[k] = v.trim(); // because from xmi indentation gives problems indenting names
            // at very least need to do so on literal from xml nope solved on xmi
            switch (k) {
                default: break;
                case '@xmlns:ecore': delete ecore[k]; break;
                // common properties
                case ECoreClass.xsitype: case 'xsitype': case 'xsi:type':
                    if (v.indexOf('ecore:E') !== 0) Log.exDevv('unexpected XSI type: ' + v, {ecore});
                    delete ecore[k];
                    ecore.className = 'D' + v.substring('ecore:E'.length);
                    break;
                case ECorePackage.eAnnotations: todo(k); break;
                // common to all features
                case ECoreAttribute.eType: case 'eType':      delete ecore[k]; if (v) ecore.type = U.solveEcoreType(v);   break;
                case ECorePackage.namee:        delete ecore[k]; if (v) ecore.name = v;                     break;
                case ECoreAttribute.lowerbound: delete ecore[k]; if (v !== '') ecore.lowerBound = v;        break;
                case ECoreAttribute.upperbound: delete ecore[k]; if (v !== '') ecore.upperBound = v;        break;
                case ECoreOperation.unique:     delete ecore[k]; if (v || v === false) ecore.unique = v;    break;
                case ECoreOperation.ordered:    delete ecore[k]; if (v || v === false) ecore.ordered = v;   break;
                // individual properties
                case ECorePackage.xmlnsecore:        todo(k); break;
                case ECorePackage.nsURI:             delete ecore[k]; ecore.uri = v;    ecore.className = 'DPackage'; break;
                case ECorePackage.nsPrefix:          delete ecore[k]; ecore.prefix = v; ecore.className = 'DPackage'; break;
                case ECoreClass.abstract:            delete ecore[k]; ecore.abstract = v; break;
                case ECoreClass.interface:           delete ecore[k]; ecore.interface = v; break;
                case ECoreClass.instanceTypeName:    todo(k); break;
                case ECoreEnum.instanceTypeName:     todo(k); break;
                case ECoreEnum.serializable:         delete ecore[k]; ecore.serializable = v; break;
                case ECoreLiteral.value:             delete ecore[k]; ecore.value = v; break;
                case ECorePackage.eClassifiers: case 'classifiers':
                case ECoreClass.eStructuralFeatures: case 'features': case 'structuralFeatures':
                case 'children': case 'childrens':
                    delete ecore[k]; if (v && v.length) ecore.__childrenToSort = v; break;
                case ECoreSubPackage.eSubpackages: case 'subpackages': case 'subPackages':
                                                     delete ecore[k]; if (v && v.length) ecore.subpackages = v; break;
                case ECoreRoot.ecoreEPackage:        delete ecore[k]; if (v && v.length) ecore.packages = v; break;
                case ECoreClass.eSuperTypes:         delete ecore[k]; if (v && v.length) ecore.extends = v; break;
                case ECoreEnum.eLiterals:            delete ecore[k]; if (v && v.length) ecore.literals = v; break;
                case ECoreClass.eOperations:         delete ecore[k]; if (v && v.length) ecore.operations = v; break;
                case ECoreLiteral.literal:           delete ecore[k]; ecore.literal = v; break;
                case ECoreOperation.eexceptions:     delete ecore[k]; if (v && v.length) ecore.exceptions = v; break;
                case ECoreOperation.eParameters:     delete ecore[k]; if (v && v.length) ecore.parameters = v; break;
                case ECoreReference.containment:     delete ecore[k]; if (v && v.length) ecore.containment = v; break;
                case ECoreReference.container:       delete ecore[k]; if (v && v.length) ecore.container = v; break;
                case ECorePackage.xmlnsxmi:
                case ECoreObject.xmlns_xmi:          delete ecore[k]; break;
                case ECorePackage.xmlnsxsi:          delete ecore[k]; break;
                case ECoreObject.xmlns_uri:          todo(k); break;
                case ECorePackage.xmiversion:
                case ECoreObject.xmi_version:        delete ecore[k]; if (v !== '2.0') Log.exDevv('unsupported xmi version: ' + v, {v}); break;
            }
            // if (k[0] !== '@') continue;
            // ecore[k.substring(1)] = ecore[k];
            // delete ecore[k];
        }
        // console.log('post convert ecore', JSON.parse(JSON.stringify(ecore||{})));
        return ecore || {};
    }

    public t2m(json: GObject): this { this.cannotCall('LModelElement.t2m'); return this; }

    public get_t2m(c: Context): LModelElement['t2m'] {
        return Dummy.doT2M(c, this);
    }

    fullname!:string;
    protected get_fullName(context: Context): this["fullname"] { return this.get_fullname(context); }
    protected get_fullname(context: Context): this["fullname"] {
        const containers = this.get_containers(context).reverse();
        // let sliceindex = (containers[0] as LModel).dependencies.length ? 1 : 0;
        let fullname: string = containers.slice(0, containers.length).map(c => c.name).join('.');
        return fullname;
    }


    protected _autofix_name(val: string, context: Context): string {
        // NB: NON fare autofix di univocità nome tra i children o qualsiasi cosa dipendente dal contesto, questo potrebbe essere valido in alcuni modelli e invalido in altri e modificare un oggetto condiviso.
        return val.replaceAll(/\s/g, '_');
    }

    protected get_autofix_name(val: string, context: Context): (val: string) => string {
        return (val: string) => this._autofix_name(val, context);
    }

    public autofix_name(val: string): string {
        return this.wrongAccessMessage("autofix_name");
    }

    public static M1Classes = ['DModel', 'DObject', 'DValue']; // Dstrudturalfeature in shapeless obj??
    public static AbstractClasses = ['DModelElement', 'DNamedElement', '...'];
    public static M2InstantiableClasses = ['DModel', 'DOperation', 'DClass', 'DReference', 'DAttribute'];
    isM1!: (()=>boolean);
    __info_of__isM1: Info = {type:'()=>boolean', txt:<div>Whether the element belong to the metamodel or the model.</div>}
    get_isM1(c: Context): ()=>boolean {
        // NB: if called with "abstract classes" like DModelElement, DTypedElement... responds they are in m2
        return (() => (!(c.data as DModel).isMetamodel && LModelElement.M1Classes.includes(c.data.className)));
    }
    isM2!: (()=>boolean);
    __info_of__isM2: Info = {type:'()=>boolean', txt:<div>Whether the element belong to the metamodel or the model.</div>}
    get_isM2(c: Context): ()=>boolean { return (() => !(this.get_isM1(c))); }

    isInstantiable!: boolean;
    instantiable!: boolean;
    __info_of__isInstantiable: Info = {type:'boolean', txt:<div>Whether the element type (DClass, DAttribute...) can produce an instance in the model.</div>}
    get_isInstantiable(c: Context): boolean { return this.get_instantiable(c); }
    get_instantiable(c: Context): boolean { return LModelElement.M2InstantiableClasses.includes(c.data.className); }

    childNames!: string[];
    __info_of__childNames: Info = {type: "(json: object, instanceof?: LClass) => LObject", txt: "Array containing the names of all children sub-elements."};
    get_childNames(c: Context): string[] { return this.get_children(c).map( (c: GObject<LModelElement>) => c.name).filter(c=>!!c) as string[]; }

    ecore!: Json;
    eCore!: Json;
    __info_of__ecore: Info = {type: 'Object', txt: 'ecore textual representation of the current element and his sub-elements (a sub-tree)' +
            '\nIt includes cross-references and is equivalent to a serialized version of this.deepCrossEcore.'}
    __info_of__eCore: Info = {type: 'Object', txt: 'Fault tolerance alias for this.ecore', isAlias: true}
    get_ecore(c: Context): GObject { return this.get_eCore(c); }
    get_eCore(c: Context): GObject { return this.get_deepCrossEcore(c); }

    ownEcore!: GObject;
    crossEcore!: GObject;
    __info_of__ownEcore: Info = {type: 'Object', txt: 'Alias for deepOwnEcore.'};
    __info_of__crossEcore: Info = {type: 'Object', txt: 'Alias for deepCrossEcore.'};
    get_ownEcore(c: Context): GObject { return this.get_deepOwnEcore(c); }
    get_crossEcore(c: Context): GObject { return this.get_deepCrossEcore(c); }

    deepOwnEcore!: GObject;
    deepCrossEcore!: GObject;
    __info_of__deepOwnEcore: Info = {type: 'Object', txt: 'Returns an object having the same structure as an ecore file, it can be serialized as text to ecore/json or ecore/xmi formats with API.\n' +
            'Model dependencies are merged in a single model. It includes cross-dependencies and nested elements.'};
    __info_of__deepCrossEcore: Info = {type: 'Object', txt: 'Returns an object having the same structure as an ecore file, it can be serialized as text to ecore/json or ecore/xmi formats with API.\n' +
            'Model dependencies are kept as dependency links in the root element. It includes cross-dependencies and nested elements.', isAlias: true};
    get_deepOwnEcore(c: Context): GObject { return this.generateEcoreJson_impl(c, {}, true, false); }
    get_deepCrossEcore(c: Context): GObject { return this.generateEcoreJson_impl(c, {}, true, true); }

    shallowOwnEcore!: GObject;
    shallowCrossEcore!: GObject;
    __info_of__shallowOwnEcore: Info = {type: 'Object', txt: 'See deepOwnEcore description, the shallow version does not include subelements.'};
    __info_of__shallowCrossEcore: Info = {type: 'Object', txt: 'See deepCrossEcore description, the shallow version does not include subelements.'};
    get_shallowOwnEcore(c: Context): GObject { return this.generateEcoreJson_impl(c, {}, false, false); }
    get_shallowCrossEcore(c: Context): GObject { return this.generateEcoreJson_impl(c, {}, false, true); }

    protected generateEcoreJson_impl(c: Context, loopDetectionObj?: Dictionary<Pointer, DModelElement>, deep: boolean = true, crossRef: boolean = true): Json {
        return this.cannotCall("generateEcoreJson_impl");
    }
    public generateEcoreJson(loopDetectionObj: Dictionary<Pointer, DModelElement> = {}, deep?: boolean, crossRef?: boolean): GObject { return this.cannotCall('generateEcoreJson'); }
    private get_generateEcoreJson(context: Context): (...p:Parameters<this['generateEcoreJson']>) => Json {
        return (loopDetectionObj?: Dictionary<Pointer, DModelElement>, deep: boolean = true, crossRef: boolean = true) => (
            this.generateEcoreJson_impl(context, loopDetectionObj, deep, crossRef)
        )
    }

    public duplicate(deep: boolean = true): this {
        return this.cannotCall("duplicate");
    }

    public addAnnotation(source?: DAnnotation["source"], details?: DAnnotation["details"]): DAnnotation {
        return this.cannotCall("addAnnotation");
    }

    protected get_addAnnotation(context: Context): this["addAnnotation"] {
        return (source?: DAnnotation["source"], details?: DAnnotation["details"]) => DAnnotation.new(source, details, context.data.id, true);
    }

    protected set_containers(): boolean {
        return this.cannotSet('containers');
    }

    protected get_containers(context: Context): LModelElement["containers"] {
        let thiss: LModelElement = context.proxyObject;
        const ret: LModelElement[] = [thiss];
        while (true) {
            thiss = thiss.father;
            if (!thiss) break;
            ret.push(thiss);
        }
        return ret as LNamedElement[];
    }


    protected get_namespace(context: Context): string {
        throw new Error("?? get namespace ?? todo");
        return "";
    }

    protected get_subNodes(context: LogicContext<DClass>, includingthis: boolean = false): LGraphElement[] {
        const lclass: LClass = context.proxyObject as any;
        let $class = $('[data-dataid="' + context.data.id + '"]');
        let $subnodes = $class.find('[data-nodeid]');

        function mapfunc(this: HTMLElement) {
            return this.dataset.nodeid;
        }

        let nodehtmlarr: HTMLElement[] = $subnodes.toArray();
        if (includingthis) nodehtmlarr.push($class[0]);
        let nodeidarr: string[] = nodehtmlarr.map((html: HTMLElement) => html.dataset.nodeid) as string[];
        let state = store.getState();
        let dnodes = nodeidarr.map(id => state.idlookup[id]).filter((d) => !!d);
        return dnodes.map(d => LPointerTargetable.wrap(d)) as any;
    }


    // name -> redux (es. DClass -> classs)
    protected get_property(context: Context): this["property"] {
        return (context.data.className.substring(1) + "s").toLowerCase() as any;
    }

    protected targetRemoved(context: Context, field: keyof DPointerTargetable): void {
        context.proxyObject.delete();
    }


    protected get_fatherList(context: Context): LModelElement[] {
        let ret: LModelElement[] = [context.proxyObject];
        let loopdetection: Dictionary<Pointer, boolean> = {};
        loopdetection[context.data.id] = true;
        let current = this.get_father(context);
        while (current) {
            if (loopdetection[current.id]) { console.error("found loop", {loopdetection, ret, current}); return ret; }
            loopdetection[current.id] = true;
            ret.push(current);
            current = current.father;
        }
        return ret;
    }

    // @ts-ignore
    private get_until_parent<D extends Constructor, L extends DtoL<InstanceType<D>>>(l: LModelElement, d: DModelElement, father: typeof D): L | null {
        while (true) {
            // console.log('get_until_parent', {l, d, father}, {dname: d.className, fname: father.name});
            if (d.className === (father.cname || father.name)) return l as L;
            l = l.father;
            let oldd = d;
            d = l?.__raw;
            if (oldd === d || !l) return null; // reached end of father chain (a model) without finding the desired parent.
        }
    }

    __info_of__nodes:Info={type: 'LGraphElement[]', txt: "Return all kind of graphic elements representing this modelElement currently displayed in the graph, including edges"};
    protected get_nodes(context: Context): this["nodes"] {
        return Object.values(transientProperties.modelElement[context.data.id]?.nodes || {}).filter(n=>n&&n.html);/*
        const nodes: LGraphElement[] = [];
        const nodeElements = $('[data-dataid="' + context.data.id + '"]'); nope, this must become more efficient. when node is created set action to update data.nodes array? or to update a transient property (better)
        for (let nodeElement of nodeElements) {
            const nodeId = nodeElement.id;
            if (nodeId) {
                const lNode: LGraphElement | undefined = LPointerTargetable.wrap(nodeId);
                if (lNode) nodes.push(lNode);
            }
        }
        return nodes;*/
    }

    __info_of__node:Info={type: 'LGraphElement[]', txt: "Return the latest updated node representing this ModelElement, including those not currently displayed in the graph."};
    protected get_node(context: Context): this["node"] {
        return transientProperties.modelElement[context.data.id]?.node;
        // const nodes = context.proxyObject.nodes;
        // return nodes.filter( n => n.favoriteNode)[0] || nodes[0];
    }
    edges!: LEdge[];
    edge!: LEdge;
    __info_of__edges:Info={type: 'LEdge[]', txt: "The subset of \"nodes\" containing only edges."};
    __info_of__edge:Info={type: 'LEdge[]', txt: "The first element of the collection edges"};
    protected get_edges(context: Context): this["edges"] {
        return this.get_nodes(context).filter( l => l.className?.includes('Edge')) as any;
    }
    protected get_edge(context: Context): this["edge"] {
        return this.get_nodes(context).find( l => l.className?.includes('Edge')) as any;
    }
    notEdges!: LGraphElement[];
    notEdge!: LGraphElement;
    __info_of__notEdges:Info={type: 'LGraphElement[]', txt: "The subset of \"nodes\" excluding only edges."};
    protected get_notEdges(context: Context): this["notEdges"] {
        return this.get_nodes(context).filter( l => !(l.className?.includes('Edge'))) as any;
    }
    __info_of__notEdge:Info={type: 'LGraphElement', txt: "The first element of the collection notEdges"};
    protected get_notEdge(context: Context): this["notEdge"] {
        return this.get_nodes(context).find( l => !(l.className?.includes('Edge'))) as any;
    }
    vertexes!: LVertex[];
    vertex!: LVertex;
    __info_of__vertexes:Info={type: 'LVertex[]', txt: "The subset of \"nodes\" containing only vertexes."};
    __info_of__vertex:Info={type: 'LVertex', txt: "The first element of the collection vertexes"};
    protected get_vertexes(context: Context): this["vertexes"] {
        return this.get_nodes(context).filter( l => l.className?.includes('Vertex')) as any;
    }
    protected get_vertex(context: Context): this["vertex"] {
        return this.get_nodes(context).find( l => l.className?.includes('Vertex')) as any;
    }
    edgePoints!: LEdgePoint[];
    edgePoint!: LEdgePoint;
    __info_of__edgePoints:Info={type: 'LVertex[]', txt: "The subset of \"nodes\" containing only edgePoints."};
    __info_of__edgePoint:Info={type: 'LVertex', txt: "The first element of the collection edgePoints"};
    protected get_edgePoints(context: Context): this["edgePoints"] {
        return this.get_nodes(context).filter( l => l.className?.includes('EdgePoint')) as any;
    }
    protected get_edgePoint(context: Context): this["edgePoint"] {
        return this.get_nodes(context).find( l => l.className?.includes('EdgePoint')) as any;
    }
    graphs!: LGraph[];
    graph!: LGraph;
    __info_of__graphs:Info={type: 'LGraph[]', txt: "The subset of \"nodes\" containing only graphs."};
    __info_of__graph:Info={type: 'LGraph', txt: "The first element of the collection graphs"};
    protected get_graphs(context: Context): this["graphs"] {
        return this.get_nodes(context).filter( l => {
            let d = l.__raw;
            return d.className === 'DGraph' || d.className === 'DGraphVertex'
        }) as any;
    }
    protected get_graph(context: Context): this["graph"] {
        return this.get_nodes(context).find( l => {
            let d = l.__raw;
            return d.className === 'DGraph' || d.className === 'DGraphVertex'
        }) as any;
    }
    fields!: LGraphElement[];
    field!: LGraphElement;
    __info_of__fields:Info={type: 'LGraphElement[]', txt: "The subset of \"nodes\" containing only fields."};
    __info_of__field:Info={type: 'LGraphElement', txt: "The first element of the collection fields"};
    protected get_fields(context: Context): this["fields"] {
        return this.get_nodes(context).filter( l => l.className === 'DGraphElement') as any;
    }
    protected get_field(context: Context): this["field"] {
        return this.get_nodes(context).find( l => l.className === 'DGraphElement') as any;
    }

    /*
    protected get_nodes(context: Context): this["nodes"] {
        return context.data.nodes.map((pointer) => {
            return LPointerTargetable.from(pointer)
        });
    }
    protected set_nodes(val: PackArr<this["nodes"]>, context: Context): boolean {
        const list = Pointers.fromArr(val, true);
        const diff = Uarr.arrayDifference(list, c.data.nodes);
        if (diff.added.length + diff.removed.length === 0) return true;
        SetFieldAction.new(context.data, 'nodes', list);
        return true;
    }
    */

    protected get_model(context: Context): LModel {
        return this.get_until_parent(context.proxyObject, context.data, DModel) as LModel;
    }

    protected get_package(context: Context): LPackage {
        return this.get_until_parent(context.proxyObject, context.data, DPackage) as LPackage;
    }

    protected get_class(context: Context): LClass | null {
        return this.get_until_parent(context.proxyObject, context.data, DClass);
    } // todo: might be better for pergormance to erase this universal method and add implementations to every single L-class counting the correct amount of "father" navigations for each ( attrib to package? use attrib.father.father)
    protected get_operation(context: Context): LOperation | null {
        return this.get_until_parent(context.proxyObject, context.data, DOperation);
    }

    protected get_enum(c: Context): LEnumerator | null {
        return this.get_until_parent(c.proxyObject, c.data, DEnumerator);
    }

    protected get_father(c: Context): LModelElement {
        return LPointerTargetable.from(c.data.father);
    }
    protected set_father(val: Pointer<any>, c: Context): boolean {
        if (!val || !Pointers.isPointer(val)) return false;
        if (c.data.father === val) return false;
        let old = c.data.father;
        let newD: GObject<DPointerTargetable> = D.fromPointer(val);
        TRANSACTION('change parent', ()=>{
            if (!newD) return true;
            let oldD: GObject<DPointerTargetable> | null = old && D.fromPointer(old) || null;
            SetFieldAction.new(c.data, 'father', val, '', true);
            let oldCollection = oldD ? LPointerTargetable.getCollection(c.data.className, oldD.className) : '';
            let newCollection = LPointerTargetable.getCollection(c.data.className, newD.className);
            if (oldD && Array.isArray((oldD)[oldCollection])) SetFieldAction.new(oldD, oldCollection as any, val, '-=', true);
            if (newD && Array.isArray((newD)[newCollection])) SetFieldAction.new(newD, newCollection as any, val, '+=', true);
        }, old, val);
        return true;
    }

    protected get_children_idlist(context: Context): Pointer<DAnnotation | DPackage | DClassifier | DEnumerator | DEnumLiteral | DParameter | DStructuralFeature | DOperation | DObject | DValue, 1, 'N'> { // LPackage | LClassifier | LTypedElement | LAnnotation | LEnumLiteral | LParameter | LStructuralFeature | LOperation
        return context.data.annotations ? [...context.data.annotations] : [];
    }

    protected get_children(context: Context): this["children"] {
        // return this.get_children_idlist(context).map(e => LPointerTargetable.from(e));
        return LPointerTargetable.fromArr(this.get_children_idlist(context)).filter((e: any)=>!!e);
    }

    protected set_children(a: never, context: Context): boolean {
        return Log.exx('children is a derived read-only collection', context.data);
    }

/*
    add_parent(val: Pack<this["parent"]>, c: Context): boolean { // will be used?
        const ptr = Pointers.from(val);
        TRANSACTION(this.get_name(c)+'.parent+=', ()=>{
            SetFieldAction.new(c.data, 'parent', ptr, '+=', true); // need to update children of the old and new parents
        })
        return true;
    }
    protected remove_parent(c: Context): boolean {
        let list = Pointers.fromArr(val, true);
        list = Uarr.arrayIntersection(list, c.data.parent);
        if (list.length === 0) return true;
        return SetFieldAction.new(c.data, 'parent', [], '', true);
    }

    protected get_parent(c: Context): this["parent"] {
        return LPointerTargetable.from(c.data.id);
    }*/

    protected set_parent(val: Pack<LAnnotation>, c: Context): boolean { // val: Pack<DModelElement>
        const list = Pointers.fromArr(val, true);
        const diff = Uarr.arrayDifference(list, c.data.parent);
        if (diff.added.length + diff.removed.length === 0) return true;
        let ptr: Pointer;
        if (Array.isArray(list)) ptr = list[0];
        else ptr = list;
        if (c.data.father === ptr) return true;
        TRANSACTION(this.get_name(c)+'.parent', ()=>{
            SetFieldAction.new(c.data, 'father', ptr, '', true);
            //SetFieldAction.new(c.data, 'parent', ptrs, '', true);
        }, this.get_father(c)?.name, LPointerTargetable.wrap(ptr)?.name)
        return true;
    }

    add_annotation(val: Pack<this["annotations"]>, c: Context): boolean {
        const list = Pointers.fromArr(val, true);
        const diff = Uarr.arrayDifference(list, c.data.annotations);
        if (diff.added.length + diff.removed.length === 0) return true;
        TRANSACTION(this.get_name(c)+'.annotations+=', ()=>{
            SetFieldAction.new(c.data, 'annotations', list, '+=', true);
        }, undefined, list.length)
        return true;
    }

    remove_annotation(val: Pack<this["annotations"]>, c: Context): boolean { // todo: when this will be ever used? this should be triggered by LObject but only get_ / set_ and delete of whole elements should be triggerable.
        let list = Pointers.fromArr(val, true);
        list = Uarr.arrayIntersection(list, c.data.annotations);
        if (list.length === 0) return true;
        TRANSACTION(this.get_name(c)+'.annotations-=', ()=>{
            SetFieldAction.new(c.data, 'annotations', list, '-=', true);
        }, undefined, list.length)
        return true;
    }

    protected get_annotations(context: Context): this["annotations"] {
        return LPointerTargetable.fromArr(context.data.annotations).filter((e: LAnnotation)=>!!e);
    }

    protected set_annotations(val: Pack<LAnnotation>, c: Context): boolean {
        //  if (!Array.isArray(val)) val = [val];
        //         val = val.map( v => (v instanceof LAnnotation ? v.id : ( Pointers.filterValid(v) ? v : null ))) as Pointer<DAnnotation>[];
        const list = Pointers.fromArr(val, true);
        const diff = Uarr.arrayDifference(list, c.data.annotations);
        if (diff.added.length + diff.removed.length === 0) return true;
        TRANSACTION(this.get_name(c)+'.annotations', ()=>{
            SetFieldAction.new(c.data, 'annotations', list, '', true);
        }, undefined, list.length)
        return true;
    }

    protected get_addChild(c: Context): (type?: string, ...params: any[]) => LModelElement { // just for add new, not for add pre-existing.
        return (type?: string, ...args: any) => {
            let ret: undefined | ((...params: any[]) => LModelElement) = undefined;
            TRANSACTION(this.get_name(c)+'.addChild()', ()=>{
                let type0 = type;
                if (!type || type === "auto") {
                    switch(c.data.className){
                        case DModel.cname: if ((c.data as DModel).isMetamodel) type = "package"; else type = "object"; break;
                        case DObject.cname: type = "value"; break;
                        case DPackage.cname: type = "package"; break;
                        case DClass.cname: type = "attribute"; break;
                        case DEnumerator.cname: type = "literal"; break;
                        case DOperation.cname: type = "parameter"; break;
                        default: type = "annotation"; break;
                    }
                }
                let fatherElement;
                switch (type.toLowerCase()) {
                    default:
                        Log.ee('cannot find children type requested to add:', {type: (type || '').toLowerCase(), c});
                        ret = () => undefined as any;
                        break;
                    case "package":
                        ret = (this.get_package(c) || this.get_model(c))?.addPackage;
                        break;
                    case "class":
                        // let current = c.proxyObject;
                        fatherElement = this.get_package(c);
                        if (!fatherElement) {
                            let model = this.get_model(c);
                            //if (model && !model.isMetamodel) model = model.instanceof;
                            fatherElement = model.packages[0];
                            if (!fatherElement) fatherElement = model.addPackage();
                        }
                        ret = fatherElement.addClass;
                        //ret = (this as any).get_addClass(context as any);
                        break;
                    case "enum":
                    case "enumerator":
                        fatherElement = this.get_package(c);
                        if (!fatherElement) {
                            let model = this.get_model(c);
                            //if (model && !model.isMetamodel) model = model.instanceof;
                            fatherElement = model.packages[0];
                            if (!fatherElement) fatherElement = model.addPackage();
                        }
                        ret = fatherElement.addEnumerator;
                        break;
                    case "attribute":
                        ret = this.get_class(c)?.addAttribute;
                        break;
                    case "reference":
                        ret = this.get_class(c)?.addReference;
                        break;
                    case "literal":
                        ret = this.get_enum(c)?.addLiteral;
                        break;
                    case "operation":
                        ret = this.get_class(c)?.addOperation;
                        break;
                    case "parameter":
                        ret = this.get_operation(c)?.addParameter;
                        break;
                    case "object":
                        if (c.data.className === "DValue") {
                            ret = (this as any as LValue).get_addObject(c as any as LogicContext<DValue>);
                        }
                        else {
                            ret = this.get_model(c).addObject;
                        }

                    //case "exception": ret = ((exception: Pack1<LClassifier>) => { let rett = this.get_addException(context as any); rett(exception); }) as any; break;
                    /*case "exception": exceptions should not be "added" here, this is for creating objects. exceptions are not created but just linked. they are classes.
                        ret = (this as any).get_addException(c as any);
                        break; */
                }
                // console.log('x6 addchild()', {type0, type, args, fatherElement, ret, rts:ret?.toString()});
                ret = ret ? ret(...args) : null as any;
            })
            return ret as any;
        }
    }

    protected get_addException(c: Context): () => void {
        let ret = () => {};
        const dOperation: DOperation | null = (c.data?.className === "DOperation") ? c.data as DOperation : null;
        if (!dOperation) return ret;
        const dClass = DPointerTargetable.from(dOperation.father);
        if (!dClass) return ret;
        ret = () => {
            TRANSACTION(this.get_name(c)+'.exceptions+=', ()=>{
                SetFieldAction.new(dOperation, "exceptions", dClass.id, '+=', true);
            }, undefined, LPointerTargetable.fromD(dClass).name)
        }
        ret();
        // todo: test & fix this double call, i suspect if you call it
        //  from get_addChildren it triggers once (return is ignored) but twice if directly
        return ret;
    }

    // activated by user in JSX
    // todo: this.wrongAccessMessage("addClass");
    protected cannotCall(name: string, ...params: string[]): any {
        let cname = ((this.constructor as typeof RuntimeAccessibleClass)?.cname || this.constructor?.name);
        Log.exDevv(cname+'.'+name + '() should never be called directly, but should trigger get_' + name + '(' + params.join(', ') + '), this is only a signature for type checking.');
        return true;
    }

    public addClass(): void {
        this.cannotCall('addClass');
    }

    public addAttribute(): void {
        this.cannotCall('addAttribute');
    }

    public addReference(): void {
        this.cannotCall('addReference');
    }

    public addEnumerator(): void {
        this.cannotCall('addEnumerator');
    }

    public addParameter(): void {
        this.cannotCall('addParameter');
    }

    // chiedere al prof: cosa può lanciato come eccezione: se tutte le classi o se solo quelle che estendono Exception
    public addException(exception?: DClassifier): () => void {
        throw this.wrongAccessMessage("AddException");
    }

    public addChild(type: string): DModelElement {
        return this.cannotCall('addChild', type);
    }

}

/*function isValidPointer<T extends DPointerTargetable = DModelElement, LB extends number = 0, UB extends number = 1, RET extends LPointerTargetable = LModelElement>
(p: Pointer<T, LB, UB, RET>, constraintType?: typeof DPointerTargetable): boolean {
    const pointerval: RET | null = LModelElement.ResolvePointer(p);
    if (!pointerval) return false;
    if (!constraintType) return true;
    return (pointerval instanceof constraintType); }*/

/* todo:
nel proxy aggiungi regola di default, se prendi qualcosa che inizia con "set_X" esplicitamente (dovrebbe farlo solo il dev)
richiama _set_X(context, ...params)     <---- nuova funzione set di default, anche this.x = x richiama _set_x

il dev specifica set_x come public di sola firma senza implementazione (throw exception) e senza context
il dev specifica _set_x come implementazione private

per la get esiste solo _get_x, non "get_x"

 todo2: aggiungi readonly a tutti i campi L per non sbagliarsi e fare in modo che il dev usi sempre i "set_" che sono correttamente tipizzati
*
* */

/*todo:
* for every feature X: typed L, in CLASS_L0 with a side effects when they are edited (like need to update other data for consistency)
*
* dev will use this
* protected set_X(val: D | L | Pointer<D> ) { throw new Error("set_X should never be executed, the proxy should redirect to get_set_X."); }
* protected get_set_X( val: D | L | Pointer<D>, otherparams, ContextD>) { throw new Error("set_X should never be executed, the proxy should redirect to get_set_X."); }
*
*
* */
// export type WModelElement = DModelElement | LModelElement | _WModelElement;
RuntimeAccessibleClass.set_extend(DPointerTargetable, DModelElement);
RuntimeAccessibleClass.set_extend(DPointerTargetable, LModelElement);

@Leaf
@RuntimeAccessible('DAnnotation')
export class DAnnotation extends DModelElement { // extends Mixin(DAnnotation0, DModelElement)
    // static singleton: LAnnotation;
    // static logic: typeof LAnnotation;
    // static structure: typeof DAnnotation;
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    // inherit redefine
    id!: Pointer<DAnnotation, 1, 1, LAnnotation>;
    parent: Pointer<DModelElement, 0, 'N', LModelElement> = [];
    father!: Pointer<DModelElement, 1, 1, LModelElement>;
    annotations: Pointer<DAnnotation, 0, 'N', LAnnotation> = [];
    // personal
    source!: string;
    details!: DAnnotationDetail[];//Dictionary<string, string>;

    public static new(source?: DAnnotation["source"], details?: DAnnotation["details"], father?: Pointer, persist: boolean = true): DAnnotation {
        // if (!name) name = this.defaultname("annotation ", father);
        return new Constructors(new DAnnotation('dwc'), father, persist, undefined).DPointerTargetable().DModelElement().DAnnotation(source, details).end();
    }
}

@Node
@RuntimeAccessible('LAnnotation')
export class LAnnotation<Context extends LogicContext<DAnnotation> = any, D extends DAnnotation = DAnnotation> extends LModelElement {
    // Mixin(DAnnotation0, LModelElement)
    // @ts-ignore
    __namee!: "LAnnotation" = "LAnnotation";
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    public __raw!: DAnnotation;
    id!: Pointer<DAnnotation, 1, 1, LAnnotation>;
    // static singleton: LAnnotation;
    // static logic: typeof LAnnotation;
    // static structure: typeof DAnnotation;

    // inherit redefine
    parent!: LModelElement[];
    father!: LModelElement;
    annotations!: LAnnotation[];
    // personal
    source!: string;
    details!: LAnnotationDetail[];// Dictionary<string, string> = {};

    protected generateEcoreJson_impl(c: Context, loopDetectionObj: Dictionary<Pointer, DModelElement> = {}, deep: boolean = true, crossRef: boolean = true): Json {
        if (loopDetectionObj[c.data.id]) return Log.exx('Cannot serialize in ecore, found loop', {loopDetectionObj, c});
        loopDetectionObj[c.data.id] = c.data;
        const json: Json = {};
        EcoreParser.write(json, ECoreAnnotation.source, c.data.source);
        // EcoreParser.write(json, ECoreAnnotation.references, context.proxyObject.referencesStr);
        // keep sub-elements last
        EcoreParser.write(json, ECoreAnnotation.details, c.proxyObject.details.map(d => d.generateEcoreJson(loopDetectionObj, deep , crossRef)));
        return json;
    }

    public duplicate(deep: boolean = true): this {
        return this.cannotCall(((this.constructor as typeof RuntimeAccessibleClass).cname || this.constructor.name) + "duplicate()");
    }

    protected get_duplicate(c: Context): ((deep?: boolean) => LAnnotation) {
        return (deep: boolean = false) => {
            let ret: LAnnotation = null as any;
            TRANSACTION('duplicate ' + this.get_name(c), ()=>{
                let de = c.proxyObject.father.addAnnotation(c.data.source, (deep ? c.proxyObject.details.map(ldet => ldet.duplicate().__raw) : c.data.details));
                let le: LAnnotation = LPointerTargetable.fromD(de);
                let we: WAnnotation = le as any;
                we.annotations = deep ? c.proxyObject.annotations.map(lchild => lchild.duplicate(deep).id) : c.data.annotations;
                ret = le; // set ret = le only if the transaction is complete.
            })
            return ret;
        }
    }

    protected get_source(context: Context): this["source"] {
        return context.data.source;
    }

    protected set_source(val: this["source"], c: Context): boolean {
        if (val === c.data.source) return true;
        TRANSACTION(this.get_name(c)+'.source', ()=>{
            SetFieldAction.new(c.data, 'source', val, '', false);
        }, c.data.source, val);
        return true;
    }

    protected get_details(context: Context): this["details"] {
        return TargetableProxyHandler.wrapAll(context.data.details);
    }

    protected set_details(val0: this["details"], c: Context): boolean {
        if (val0 as any === c.data.details) return true;
        if (!val0) val0 = [];
        else if (!Array.isArray(val0)) val0 = [];
        let val: DAnnotationDetail[] = val0.map(v=>DAnnotationDetail.from(v));
        TRANSACTION(this.get_name(c)+'.details', ()=>{
            SetFieldAction.new(c.data, 'details', val);
        }, c.data.details, val)
        return true;
    }
}

RuntimeAccessibleClass.set_extend(DModelElement, DAnnotation);
RuntimeAccessibleClass.set_extend(LModelElement, LAnnotation);
@Leaf
@RuntimeAccessible('LAnnotationDetail')
export class LAnnotationDetail<Context extends LogicContext<DAnnotationDetail> = any> extends LModelElement { // todo
    father!: LAnnotation;

    protected generateEcoreJson_impl(c: Context, loopDetectionObj: Dictionary<Pointer, DModelElement> = {}, deep: boolean = true, crossRef: boolean = true): Json {
        if (loopDetectionObj[c.data.id]) return Log.exx('Cannot serialize in ecore, found loop', {loopDetectionObj, c});
        loopDetectionObj[c.data.id] = c.data;
        const json: Json = {'eAnnotationDetail':'todo'};
        // keep sub-elements last
        // if (c.data.name !== null) EcoreParser.write(json, ECoreDetail.key, c.data.name);
        // if (c.data.value !== null) EcoreParser.write(json, ECoreDetail.value, c.data.value);
        return json;
    }

    public duplicate(deep: boolean = true): this {
        return this.cannotCall(((this.constructor as typeof RuntimeAccessibleClass).cname || this.constructor.name) + "duplicate()");
    }

    protected get_duplicate(context: Context): ((deep?: boolean) => this) {
        Log.exDevv("LAnnotationDetail.getDuplicate(): todo");
        return () => this;
        // return (deep: boolean = false) => (context.proxyObject as LAnnotationDetail).father.addAnnotationDetail( {...context.data._subMaps})
    }
}

RuntimeAccessibleClass.set_extend(DModelElement, DAnnotationDetail);
RuntimeAccessibleClass.set_extend(LModelElement, LAnnotationDetail);

@Node
@RuntimeAccessible('DNamedElement')
export class DNamedElement extends DModelElement { // Mixin(DNamedElement0, DAnnotation)
    // static _super = DAnnotation;
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    // static singleton: LNamedElement;
    // static logic: typeof LNamedElement;
    // static structure: typeof DNamedElement;

    // inherit redefine
    id!: Pointer<DNamedElement, 1, 1, LNamedElement>;
    parent: Pointer<DModelElement, 0, 'N', LModelElement> = [];
    father!: Pointer<DModelElement, 1, 1, LModelElement>;
    annotations: Pointer<DAnnotation, 0, 'N', LAnnotation> = [];
    // personal
    name!: string;

    public static new(name?: DNamedElement["name"]): DNamedElement {
        Log.exx("DNamedElement is abstract, cannot instantiate");
        return null as any;
        // return new Constructors(new DNamedElement('dwc')).DPointerTargetable().DModelElement().DNamedElement(name).end();
    }

}

@Abstract
@RuntimeAccessible('LNamedElement')
export class LNamedElement<Context extends LogicContext<DNamedElement> = any> extends LModelElement { // Mixin(DNamedElement0, DAnnotation)
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    // public __raw!: DNamedElement;
    id!: Pointer<DNamedElement, 1, 1, LNamedElement>;
    // static singleton: LNamedElement;
    // static logic: typeof LNamedElement;
    // static structure: typeof DNamedElement;

    // inherit redefine
    parent!: LModelElement[];
    father!: LModelElement;
    annotations!: LAnnotation[];
    // personal
    name!: string;
    namespace!: string;

    protected set_containers(): boolean {
        return this.cannotSet('containers');
    }

    protected get_containers(context: Context): LNamedElement["containers"] {
        let thiss: LNamedElement = context.proxyObject;
        const ret: LNamedElement[] = [thiss];
        while (true) {
            thiss = thiss.father as LNamedElement;
            if (!thiss) break;
            ret.push(thiss);
        }
        return ret;
    }

    // protected get_namespace(context: Context): string { throw new Error("?? get namespace ?? todo"); return ""; }

}


// export type WNamedElement = DNamedElement | LNamedElement | _WNamedElement;
RuntimeAccessibleClass.set_extend(DModelElement, DNamedElement);
RuntimeAccessibleClass.set_extend(LModelElement, LNamedElement);
@RuntimeAccessible('DTypedElement')
export class DTypedElement extends DModelElement { // Mixin(DTypedElement0, DNamedElement)
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    // static singleton: LTypedElement;
    // static logic: typeof LTypedElement;
    // static structure: typeof DTypedElement;

    // inherit redefine
    id!: Pointer<DTypedElement, 1, 1, LTypedElement>;
    annotations: Pointer<DAnnotation, 0, 'N', LAnnotation> = [];
    parent: Pointer<DModelElement, 0, 'N', LModelElement> = [];
    father!: Pointer<DModelElement, 1, 1, LModelElement>;
    name!: string;
    instances!: Pointer<DValue, 0, 'N', LValue>;
    // personal
    type!: Pointer<DClassifier, 1, 1, LClassifier>;
    ordered: boolean = true;
    unique: boolean = true;
    lowerBound: number = 0;
    upperBound: number = 1;
    many!: boolean; // ?
    required!: boolean; // ?
    allowCrossReference!:boolean;


    public static new(name?: DNamedElement["name"], type?: DTypedElement["type"], father?: Pointer, persist: boolean = true): DTypedElement {
        Log.exx("DTypedElement is abstract, cannot instantiate");
        return null as any;
        //return new Constructors(new DTypedElement('dwc'), father, persist, undefined).DPointerTargetable().DModelElement().DNamedElement(name).DTypedElement(type).end();
    }
}

@Abstract
@RuntimeAccessible('LTypedElement')
export class LTypedElement<Context extends LogicContext<DTypedElement> = any> extends LNamedElement { // extends Mixin(DTypedElement0, LNamedElement)
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    public __raw!: DTypedElement;
    id!: Pointer<DTypedElement, 1, 1, LTypedElement>;
    // static singleton: LTypedElement;
    // static logic: typeof LTypedElement;
    // static structure: typeof DTypedElement;

    // inherit redefine
    parent!: LModelElement[];
    father!: LModelElement;
    annotations!: LAnnotation[];
    name!: string;
    namespace!: string;
    instances!: LValue[];
    // personal
    type!: LClassifier;

    primitiveType?: LClass;
    classType?: LClass;
    enumType?: LEnumerator;

    ordered!: boolean;
    unique!: boolean;
    lowerBound!: number;
    upperBound!: number;
    many!: boolean;
    required!: boolean;
    allowCrossReference!: boolean;
    hasCrossReference!: boolean;
    crossReferences!: [LClass] | []; // array of [0, 1] classes



    set_crossReferences(v: never, c: Context) { return this.cannotSet('crossReferences'); }
    set_hasCrossReference(v: never, c: Context) { return this.cannotSet('hasCrossReference'); }
    get_hasCrossReference(c: Context): this['hasCrossReference'] { return this.get_crossReferences(c).length > 0; }
    get_crossReferences(c: Context): this['crossReferences'] {
        if (!this.get_allowCrossReference(c)) return [];
        let refs = [this.get_type(c)];
        let mid = this.get_model(c).id;
        return refs.filter(r => r?.model?.id !== mid) as [LClass];
    }
    get_crossReference(c: Context): this['allowCrossReference'] { return this.get_allowCrossReference(c); }
    get_isCrossReference(c: Context): this['allowCrossReference'] { return this.get_allowCrossReference(c); }
    set_crossReference(v: this['allowCrossReference'], c: Context): boolean { return this.set_allowCrossReference(v, c); }
    set_isCrossReference(v: this['allowCrossReference'], c: Context): boolean { return this.set_allowCrossReference(v, c); }
    get_allowCrossReference(c: Context): boolean { return c.data.allowCrossReference; }
    set_allowCrossReference(v: this['allowCrossReference'], c: Context): boolean {
        v = U.fromBoolString(v);
        if (v === c.data.allowCrossReference) return true;
        TRANSACTION(this.get_name(c)+'.allowCrossReference', ()=>{
            SetFieldAction.new(c.data, 'allowCrossReference', v);
        }, c.data.allowCrossReference, v)
        return true;
    }

    validTargetsJSX!: JSX.Element[];
    get_validTargetsJSX(c: Context): this['validTargetsJSX'] {
        let opts: MultiSelectOptGroup[] = [];
        this.get_validTargets(c, opts);
        return UX.options(opts);
    }
    validTargetOptions!: MultiSelectOptGroup[];
    get_validTargetOptions(c: Context): this['validTargetOptions'] {
        let opts: MultiSelectOptGroup[] = [];
        this.get_validTargets(c, opts);
        return opts;
    }
    validTargets!: (LObject | LEnumLiteral)[];
    get_validTargets(c: Context, out?: MultiSelectOptGroup[]): this['validTargets'] {
        let addClasses: boolean = false;
        let addModels: boolean = false;
        let addEnums: boolean = false;
        let addPrimitives: boolean = false;
        let addReturnTypes: boolean = false;
        let isCrossRef = this.get_isCrossReference(c);
        let d = c.data;
        switch (d.className){
            case DModel.cname:     addModels = true; break;
            case DReference.cname: addClasses = true; break;
            case DAttribute.cname:              addPrimitives = addEnums = true; break;
            case DParameter.cname: addClasses = addPrimitives = addEnums = true; break;
            case DOperation.cname: addClasses = addPrimitives = addEnums = addReturnTypes = true; break;
        }
        let m2: LModel = this.get_model(c);
        let map = (object: LNamedElement): MultiSelectOption => {
            let fname = object.fullname;
            return {value:object.id, label: isCrossRef ? fname : object.name, title: object.fullname}
        };
        let map2 = (object: LNamedElement): MultiSelectOption => {
            let name = object.name;
            return {value:object.id, label: name, title: name}
        };
        let sort = (a:MultiSelectOption, b: MultiSelectOption) => (a.label > b.label ? +1 : -1);
        let validClasses: LClass[] = [];
        let validEnums: LEnumerator[] = [];
        let validPrimitives: LClass[] = [];
        let validModels: LModel[] = [];
        let state: DState | null = null;
        if (addModels) {
            if (!state) state = store.getState();
            validModels = LPointerTargetable.fromPointer(state.m2models);
            if (out) out.push({label: 'Models', options: validModels.map(map2).sort(sort)});
        }
        if (addPrimitives) {
            if (!state) state = store.getState();
            validPrimitives = LPointerTargetable.fromPointer(state.primitiveTypes);
        }
        if (addReturnTypes) {
            if (!state) state = store.getState();
            U.arrayMergeInPlace(validPrimitives, LPointerTargetable.fromPointer(state.returnTypes));
        }
        if (out && validPrimitives.length) out.push({label: 'Primitives', options: validPrimitives.map(map2).sort(sort)});

        if (addClasses) {
            let m = this.get_model(c);
            let pkgs = isCrossRef ? m.allCrossSubPackages : m.allSubPackages;
            if (out) for (let pkg of pkgs){
                let classes = pkg.classes;
                if (classes.length === 0) continue;
                out.push({label: 'Classes ('+pkg.fullname+')', options: classes.map(map2).sort(sort)});
                U.arrayMergeInPlace(validClasses, classes);
            } else validClasses = (isCrossRef ? m2.crossClasses : m2.classes);
        }
        if (addEnums) {
            let m = this.get_model(c);
            let pkgs = isCrossRef ? m.allCrossSubPackages : m.allSubPackages;
            if (out) for (let pkg of pkgs){
                let enums = pkg.enumerators;
                if (enums.length === 0) continue;
                out.push({label: 'Enumerators ('+pkg.fullname+')', options: enums.map(map2).sort(sort)});
                U.arrayMergeInPlace(validEnums, enums);
            } else validEnums = (isCrossRef ? m2.crossEnumerators : m2.enumerators);
            //if (out) out.push({label: 'Enumerators', options: validEnums.map(map).sort(sort)});
        }
        return U.arrayMergeInPlace(validClasses as any[], validPrimitives, validEnums, validModels);
    }


    protected get_classType(context: Context): this["classType"] {
        let type = this.get_type(context);
        return type.isClass ? type as LClass : undefined;
    }

    protected get_enumType(context: Context): this["enumType"] {
        let type = this.get_type(context);
        return type.isEnum ? type as LEnumerator : undefined;
    }

    protected get_primitiveType(context: Context): this["primitiveType"] {
        let type = this.get_type(context);
        return type.isPrimitive ? type as LClass : undefined;
    }

    protected get_type(c: Context): this["type"] {
        let type: LClassifier = LPointerTargetable.from(c.data.type) as LClassifier;
        // 1) actual type if present
        if (type) return type;
        // 2) translate "Human" string to object reference, or "Boolean" to primitive reference
        let rawType = c.data.type;
        if (typeof rawType === 'string') {
            // if classref was set by name, and wasn't existing at set time, resolve it at runtime and update state.
            //
            // STEP 2 IS DEAD, AND STAYS DEAD BY DECISION (R-M2U-5, 2026-08-30).
            // `model` is declared here and never assigned: the four `this.get_model(c)`
            // below discard their return value, so every `if (model)` is false and only
            // the `Selectors.getByName` branch ever runs. Measured by discrimination on
            // 'EInt' — see docs/discovery/discovery_2026-08-30_micro_core_tre_fix.md §4.1.
            // NOT repaired: assigning `model` would narrow the resolution pool from
            // global to per-model, which is a design change and not a typo fix, and the
            // per-model pool is exactly the one S1-M2 has just made metamodel-wide.
            // Whoever revisits this decides the pool first and the assignment second.
            let model: LModel = null as any;
            // resolve for enumerators (primitives and void are resolved at set time)
            if (c.data.className !== 'DReference') {
                if (!model) this.get_model(c);
                // NB: in newly created elements, model is still null
                // console.log('getType', {rawType, model, m: model && model.getEnumByName(rawType), s: Selectors.getByName(DEnumerator, rawType, false, true)})
                if (model) type = model.getEnumByName(rawType) as LEnumerator;
                else type = Selectors.getByName(DEnumerator, rawType, false, true) as LEnumerator;
            }
            // resolve for classes
            if (!type && c.data.className !== 'DAttribute') {
                if (!model) this.get_model(c);
                // NB: in newly created elements, model is still null
                if (model) type = model.getClassByName(rawType) as LClass;
                else type = Selectors.getByName(DClass, rawType, false, true) as LClass;
            }
            let ptr: Pointer<DClassifier> | undefined = type?.id;
            if (ptr) {
                console.error('autocorrected type get: ', {rawType, tn:type?.name, ptr, type, });
                this.set_type(ptr as any, c);
                return type;
            }
        }
        // 3) fallback values.
        // A DReference with no type used to get its own container back. That was the same
        // seed the constructor wrote, and the constructor stopped writing it for a declared
        // rejection (`Constructors.DTypedElement`, joiner/classes.ts): the two lines said
        // different things, and this one said the false one. It gets the same weakest target
        // instead -- the m3 `EObject`, a real DClass in the store (redux/store.tsx:340), so
        // `get_classType`/`get_primitiveType` keep reading `.isClass` on a live proxy.
        // Measured, not assumed (R-GT-1, docs/discovery/discovery_2026-08-30_gettype_finestra_parser.md):
        // the Ecore parser never reaches this step -- `DReference.new` substitutes the father
        // for the absent type before the constructor sees anything, so `data.type` is never
        // falsy on that path -- and outside that window the census of in-tree callers is
        // empty. The two ways here are the console and the public API.
        const Defaults: typeof TDefaults = windoww.Defaults;
        return LPointerTargetable.fromPointer(c.data.className === 'DReference' ? Defaults.Pointer_EOBJECT : 'Pointer_ESTRING');
    }

    protected set_type(val: Pack1<this["type"]>, c: Context): boolean {
        // let instances: LValue[] = this.get_instances(c);
        let ptr: Pointer<any> = Pointers.from(val);
        if (ptr === c.data.type) return true;
        let model: LModel = null as any;
        if (ptr && typeof ptr === 'string' && !Pointers.isPointer(ptr)) {
            let old = ptr;
            if (c.data.className !== 'DReference') {
                // if Operation, Parameter or Attribute (anything but Reference), allow setting primitive types by name.
                let Defaults: typeof TDefaults = windoww.Defaults;
                let lc = ptr?.trim().toLowerCase();
                let prefixes = ["http://www.eclipse.org/emf/2002/Ecore#//", "#//", "ecore:", "ecore:#//", "ecore#//"]; // not sure which are actually valid, some are.
                for (let p of prefixes) {
                    if (lc.indexOf(p) === 0) lc = lc.substring(p.length);
                }
                switch (lc) {
                    case 'boolean':  case 'eboolean': case 'dboolean':
                    case 'dbool':    case 'ebool':    case 'bool':    ptr = Defaults.Pointer_EBOOLEAN; break;
                    case 'dchar':    case 'echar':    case 'char':    ptr = Defaults.Pointer_ECHAR; break;
                    case 'dstring':  case 'estring':  case 'string':  ptr = Defaults.Pointer_ESTRING; break;
                    case 'ddate':    case 'edate':    case 'date':    ptr = Defaults.Pointer_EDATE; break;
                    case 'dbyte':    case 'ebyte':    case 'byte':    ptr = Defaults.Pointer_EBYTE; break;
                    case 'dshort':   case 'eshort':   case 'short':   ptr = Defaults.Pointer_ESHORT; break;
                    case 'integer':  case 'einteger': case 'dinteger':
                    case 'dint':     case 'eint':     case 'int':     ptr = Defaults.Pointer_EINT; break;
                    case 'dlong':    case 'elong':    case 'long':    ptr = Defaults.Pointer_ELONG; break;
                    case 'dfloat':   case 'efloat':   case 'float':   ptr = Defaults.Pointer_EFLOAT; break;
                    case 'number':   case 'real':
                    case 'ddouble':  case 'edouble':  case 'double':  ptr = Defaults.Pointer_EDOUBLE; break;
                    case 'expression':                                ptr = Defaults.Pointer_EXPRESSION; break;
                    case 'action':                                    ptr = Defaults.Pointer_ACTION; break;
                    case 'dvoid':    case 'evoid':    case 'void':    if (c.data.className !== 'DAttribute') ptr = Defaults.Pointer_EVOID; break;
                    default:
                    // if not primitive, check enumerators
                    if (!model) this.get_model(c);
                    // NB: in newly created elements, model is still null
                    if (model) ptr = (model.getEnumByName(ptr)?.id || ptr);
                    else ptr = Selectors.getByName(DEnumerator, ptr, false, false)?.id as Pointer<DEnumerator>;
                    break;
                }
            }
            // if Operation, Parameter or Reference (anything but Attribute), allow setting class types by name.
            if (c.data.className !== 'DAttribute') {
                if (!model) this.get_model(c);
                // NB: in newly created elements, model is still null
                // console.log('getClassByName', {ptr});
                if (model) ptr = (model.getClassByName(ptr)?.id || ptr);
                else ptr = Selectors.getByName(DClass, ptr, false, false)?.id as Pointer<DClass>;
                // if (!ptr) { for( DPointerTargetable.pendingCreation no point, they are not named yet, need to wait action to finish in t2m}
            }
            if (!ptr) ptr = old;
            // if (old !== ptr) console.log('autocorrected type set: ', {old, ptr, tn:LPointerTargetable.from(ptr)?.name});
        }

        // Enum step B (R-EDGE-2): a reference is typed by a class. A pointer that resolves to an enum, a data type
        // or a package is refused; one that does not resolve passes, as the name resolution above keeps it.
        // Rule in model/classifierKindRules.ts; load, undo/redo and replay never reach this setter
        // (docs/discovery/discovery_2026-09-27_enum_step_b.md §3.2-3.6).
        let targetKind: string | undefined = typeof ptr === 'string' ? (store.getState().idlookup as GObject)[ptr]?.className : undefined;
        if (!isTypeKindAllowed(c.data.className, targetKind)) {
            Log.ee('Cannot set the type of '+this.get_fullname(c)+' to '+ LPointerTargetable.from(ptr)?.name+ ': a reference can only be typed by a class.');
            return true;
        }

        if (ptr === c.data.father && (c.data as DReference).composition) {
            Log.ee('Cannot change '+this.get_fullname(c)+' type  to '+ LPointerTargetable.from(ptr)?.name+ ', it would generate a composition loop. \nConsider switching to aggregation.');
            // Log.ww('Changing '+this.get_fullname(c)+' type is generating a composition loop. This class cannot be instantiated anymore.\nConsider switching to aggregation.');
            return true;
        }
        if (ptr === c.data.type) return true;
        TRANSACTION(this.get_name(c)+'.type', ()=> {
            Log.w(ptr !== val, 'autocorrected setting type: ', {old:val, ptr, tn:LPointerTargetable.from(ptr)?.name});
            SetFieldAction.new(c.data, 'type', ptr, "", true);
        }, LPointerTargetable.from(c.data.type)?.fullname || c.data.type, LPointerTargetable.wrap(ptr)?.fullname);
        return true;
    }

    protected get_ordered(context: Context): this["ordered"] {
        return context.data.ordered;
    }

    protected set_ordered(val: this["ordered"], c: Context): boolean {
        val = U.fromBoolString(val);
        if (c.data.ordered === val) return true;
        TRANSACTION(this.get_name(c)+'.ordered', ()=>{
            SetFieldAction.new(c.data, 'ordered', val);
        }, c.data.ordered, val)
        return true;
    }

    protected get_unique(context: Context): this["unique"] {
        return context.data.unique;
    }

    protected set_unique(val: this["unique"], c: Context): boolean {
        val = U.fromBoolString(val);
        if (c.data.ordered === val) return true;
        TRANSACTION(this.get_name(c)+'.unique', ()=>{
            SetFieldAction.new(c.data, 'unique', val);
        }, c.data.unique, val)
        return true;
    }

    protected get_lowerBound(context: Context): this["lowerBound"] {
        return context.data.lowerBound;
    }

    protected set_lowerBound(val: this["lowerBound"], c: Context): boolean {
        val = +val;
        if (isNaN(val)) val = 0;
        else val = Math.max(0, val);
        if (val === c.data.lowerBound) return true;
        TRANSACTION(this.get_name(c)+'.lowerBound', ()=>{
            SetFieldAction.new(c.data, 'lowerBound', val);
            if (c.data.upperBound != -1 && val > c.data.upperBound) SetFieldAction.new(c.data, 'upperBound', val);
        }, c.data.lowerBound, val)
        return true;
    }

    protected get_upperBound(context: Context): this["upperBound"] {
        return context.data.upperBound;
    }

    protected set_upperBound(val: this["upperBound"], c: Context): boolean {
        val = +val;
        if (isNaN(val)) val = -1;
        else val = Math.max(-1, val);
        if (val === c.data.upperBound) return true;

        TRANSACTION(this.get_name(c)+'.upperBound', ()=>{
            SetFieldAction.new(c.data, 'upperBound', val);
            if (val !== -1 && val < c.data.lowerBound) SetFieldAction.new(c.data, 'lowerBound', val);
        }, c.data.upperBound, val)
        return true;
    }

    protected get_many(context: Context): this["many"] {
        return context.data.many;
    }

    protected set_many(val: this["many"], c: Context): boolean {
        val = U.fromBoolString(val);
        if (val === c.data.many) return true;
        TRANSACTION(this.get_name(c)+'.many', ()=>{
            SetFieldAction.new(c.data, 'many', val);
        }, c.data.many, val)
        return true;
    }

    protected get_required(context: Context): this["required"] {
        return context.data.required;
    }

    protected set_required(val: this["required"], c: Context): boolean {
        val = U.fromBoolString(val);
        if (val === c.data.many) return true;
        TRANSACTION(this.get_name(c)+'.required', ()=>{
            SetFieldAction.new(c.data, 'required', val);
        }, c.data.many, val)
        return true;
    }

    public typeToEcoreString(): string {
        return this.cannotCall("typeToEcoreString");
    }

    protected get_typeToEcoreString(context: Context): () => string {
        // if (context.data.classType) return EcoreParser.classTypePrefix + context.proxyObject.classType.name;
        // if (context.data.enumType) return EcoreParser.classTypePrefix + context.proxyObject.enumType.name;
        // if (context.data.primitiveType) return context.proxyObject.primitiveType.long;
        return () => context.proxyObject.type.typeEcoreString;
    }

    public typeToShortString(): string {
        return this.cannotCall("typeToShortString");
    }

    protected get_typeToShortString(context: Context): () => string {
        // if (context.data.classType) return '' + context.data.classType.name;
        // if (context.data.enumType) return '' + context.data.enumType.name;
        // if (context.data.primitiveType) return '' + context.data.primitiveType.getName();
        return () => {
            return context.proxyObject.type.typeString;
        }
    }

    canOverride(context: Context, other: LTypedElement): boolean {
        // i primitivi identici sono compatibili
        if (context.data.type === other.type.id) return true;
        let t1 = context.proxyObject.type;
        let t2 = other.type;
        // se entrambi primitivi
        if (context.proxyObject.primitiveType && other.primitiveType) {
            ShortAttribSuperTypes[t1.name as ShortAttribETypes].includes(other.name as ShortAttribETypes);
        }
        if (context.proxyObject.enumType) return t1 === t2; // only if they are same enumerator
        // now assumed to be class type
        if (other.classType === other.classType) return true;
        return (context.proxyObject.classType as LClass).isExtending(other.classType as LClass);
    }

}

// @RuntimeAccessible('') export class _WTypedElement extends _WNamedElement { }
// export type WTypedElement = DTypedElement | LTypedElement | _WTypedElement;
RuntimeAccessibleClass.set_extend(DNamedElement, DTypedElement);
RuntimeAccessibleClass.set_extend(LNamedElement, LTypedElement);
@RuntimeAccessible('DClassifier')
export class DClassifier extends DModelElement { // extends DNamedElement
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    // static singleton: LClassifier;
    // static logic: typeof LClassifier;
    // static structure: typeof DClassifier;

    // inherit redefine
    id!: Pointer<DClassifier, 1, 1, LClassifier>;
    parent: Pointer<DPackage, 0, 'N', LPackage> = [];
    father!: Pointer<DPackage, 1, 1, LPackage>;
    annotations: Pointer<DAnnotation, 0, 'N', LAnnotation> = [];
    name!: string;
    // personal
    instanceClassName!: string;
    // instanceClass: EJavaClass // ?
    defaultValue!: Pointer<DObject, 1, 1, LObject>[] | string[];
    // isInstance(object: EJavaObject): boolean; ?
    // getClassifierID(): number;

    public static new(name?: DNamedElement["name"], father?: Pointer, persist: boolean = true): DClassifier {
        Log.exx("DClassifier is abstract, cannot instantiate");
        return null as any;
        // return new Constructors(new DClassifier('dwc'), father, persist, undefined).DPointerTargetable().DModelElement().DNamedElement(name).DClassifier().end();
    }
}

@Abstract
@RuntimeAccessible('LClassifier')
export class LClassifier<Context extends LogicContext<DClassifier> = any> extends LNamedElement { // extends DNamedElement
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    public __raw!: DClassifier;
    id!: Pointer<DClassifier, 1, 1, LClassifier>;
    // static singleton: LClassifier;
    // static logic: typeof LClassifier;
    // static structure: typeof DClassifier;

    // inherit redefine
    parent!: LPackage[];
    father!: LPackage;
    annotations!: LAnnotation[];
    name!: string;
    namespace!: string;
    // personal
    instanceClassName!: string;
    // instanceClass: EJavaClass // ?
    defaultValue!: LObject[] | string[];
    isPrimitive!: boolean;
    isClass!: boolean;
    isEnum!: boolean;
    // isInstance(object: EJavaObject): boolean; ?
    // getClassifierID(): number;

    protected get_instanceClassName(context: Context): this["instanceClassName"] {
        return context.data.instanceClassName;
    }

    protected set_instanceClassName(val: this["instanceClassName"], c: Context): boolean {
        TRANSACTION(this.get_name(c)+'.instanceClassName', ()=>{
            SetFieldAction.new(c.data, 'instanceClassName', val, "", false);
        }, c.data.instanceClassName, val)
        return true;
    }

    protected set_isPrimitive(val: this["isPrimitive"], context: Context): boolean {
        return this.cannotSet("isPrimitive");
    }

    protected set_isClass(val: this["isClass"], context: Context): boolean {
        return this.cannotSet("isClass");
    }

    protected set_isEnum(val: this["isEnum"], context: Context): boolean {
        return this.cannotSet("isEnum");
    }

    protected get_isPrimitive(context: Context): this["isPrimitive"] {
        return !!((context.data as DClass).isPrimitive as unknown);
    }

    protected get_isClass(context: Context): this["isClass"] {
        return (context.data as DClass).isPrimitive ? false : context.data.className === DClass.cname;
    }

    protected get_isEnum(context: Context): this["isEnum"] {
        return context.data.className === DEnumerator.cname;
    }

    protected set_defaultValue(val: this["defaultValue"] | DClassifier["defaultValue"], c: Context): boolean {
        TRANSACTION(this.get_name(c)+'.defaultValue', ()=>{
            if (typeof val !== "object" && !Pointers.isPointer(val)) {
                // primitive default value for enums
                SetFieldAction.new(c.data, 'defaultValue', val, "", false);
            } else {
                SetFieldAction.new(c.data, 'defaultValue', Pointers.from(val as Pointer[]) || [], "", true);
            }
        })
        return true;
    }

    typeEcoreString!: string;
    typeString!: string;

    private get_typeEcoreString(c: Context) {
        return EcoreParser.classTypePrefix + c.data.name;
    }

    get_typeString(context: Context) {
        return context.data.name;
    }
}

// @RuntimeAccessible('') export class _WClassifier extends _WNamedElement { }
// export type WClassifier = DClassifier | LClassifier | _WClassifier;
RuntimeAccessibleClass.set_extend(DNamedElement, DClassifier);
RuntimeAccessibleClass.set_extend(LNamedElement, LClassifier);

@Leaf
@RuntimeAccessible('DPackage')
export class DPackage extends DModelElement { // extends DNamedElement
    // static _super = DNamedElement;
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    // static singleton: LPackage;
    // static logic: typeof LPackage;
    // static structure: typeof DPackage;

    // inherit redefine
    id!: Pointer<DPackage, 1, 1, LPackage>;
    parent: Pointer<DPackage | DModel, 0, 'N', LPackage | LModel> = [];
    father!: Pointer<DPackage | DModel, 1, 1, LPackage | LModel>;
    annotations: Pointer<DAnnotation, 0, 'N', LAnnotation> = [];
    name!: string;
    // personal
    // classifiers: Pointer<DClassifier, 0, 'N', LClassifier> = [];
    classes: Pointer<DClass>[] = [];
    enumerators: Pointer<DEnumerator>[] = [];
    datatypes: Pointer<DDataType>[] = [];

    subpackages: Pointer<DPackage, 0, 'N', LPackage> = [];
    uri!: string;
    prefix!: string;

    public static new(name?: DNamedElement["name"], uri?: DPackage["uri"], prefix?: DPackage["prefix"], father?: Pointer, persist: boolean = true, fatherType?: Constructor): DPackage {
        let dmodel: DModel | undefined;
        if (!name) {
            dmodel = father && DPointerTargetable.from(father);
            name = this.defaultname("pkg_", dmodel);
        }
        /*if (!uri) {
            dmodel = dmodel || father && DPointerTargetable.from(father);
            uri = ('org.jodel-react.') + (dmodel?.name || "username"); // (DPointerTargetable.from(DUser.current)).name) todo: when DUser is done
        }*/
        return new Constructors(new DPackage('dwc'), father, persist, fatherType).DPointerTargetable().DModelElement()
            .DNamedElement(name).DPackage(uri, prefix).end();
    }/*
    static new15(setter: (d: DPackage) => void, father: DPackage["father"], fatherType: Constructor, name?: string): DPackage {
        if (!name) name = this.defaultname("pkg_", father);
        return new Constructors(new DPackage('dwc'), father, true, fatherType).DPointerTargetable().DModelElement()
            .DNamedElement(name).DPackage().end(setter);
    }
    static new2(setter: Partial<ObjectWithoutPointers<DPackage>>, fatherType: Constructor, persist: boolean = true): DPackage {
        if (!name) name = this.defaultname("pkg_", father);
        return new Constructors(new DPackage('dwc'), father, true, fatherType).DPointerTargetable().DModelElement()
            .DNamedElement(name).DPackage().end((d)=> { Object.assign(d, setter); });
    }*/
    static new3(a: Partial<PackagePointers>, callback: undefined | ((d: DPackage, c: Constructors) => void), fatherType: Constructor, persist: boolean = true): DPackage {
        if (!a.name) a.name = this.defaultname("pkg_", a.father);
        return new Constructors(new DPackage('dwc'), a.father, persist, fatherType, a.id).DPointerTargetable().DModelElement()
            .DNamedElement(a.name).DPackage().end(callback);
    }
}

@Leaf
@RuntimeAccessible('LPackage')
export class LPackage<Context extends LogicContext<DPackage> = any, C extends Context = Context, D extends DPackage = DPackage> extends LNamedElement { // extends DNamedElement
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    public __raw!: DPackage;
    id!: Pointer<DPackage, 1, 1, LPackage>;
    // static singleton: LPackage;
    // static logic: typeof LPackage;
    // static structure: typeof DPackage;
    // inherit redefine
    parent!: (LPackage| LModel)[];
    father!: LPackage | LModel;
    annotations!: LAnnotation[];
    name!: string;
    namespace!: string;
    // personal
    classes!: LClass[] & Dictionary<DocString<"$name">, LClass>;
    enumerators!: LEnumerator[] & Dictionary<DocString<"$name">, LEnumerator>;
    enums!: LEnumerator[] & Dictionary<DocString<"$name">, LEnumerator>;
    datatypes!: LDataType[] & Dictionary<DocString<"$name">, LDataType>;
    subpackages!: LPackage[];
    packages!: LPackage[];
    uri!: string;
    prefix: string = '';
    // derived
    classifiers!: LClassifier[];

    // utilities to go down in the tree (plural names)
    allSubPackages!: LPackage[];
    allSubEnums!: LEnumerator[];
    allSubClasses!: LClass[];
    operations!: LOperation[];
    parameters!: LParameter[];
    exceptions!: LClassifier[];
    attributes!: LAttribute[];
    references!: LReference[];
    literals!: LEnumLiteral[];

    protected get_name(c: Context): this['name'] {
        let l = c.proxyObject;
        let ret: string = (l as GObject)['$name']?.value || c.data.name;
        if (ret === 'default') {
            let model = this.get_model(c);
            if (model.__raw.packages[0] === c.data.id) return model.name;
        }
        return ret;
    }


    protected generateEcoreJson_impl(c: Context, loopDetectionObj: Dictionary<Pointer, DModelElement> = {}, deep: boolean = true, crossRef: boolean = true): Json {
        if (loopDetectionObj[c.data.id]) return Log.exx('Cannot serialize in ecore, found loop', {loopDetectionObj, c});
        loopDetectionObj[c.data.id] = c.data;
        const model: GObject = {};
        const d = c.data;
        let classarr = deep ? this.get_classes(c).map(c => c.generateEcoreJson(loopDetectionObj, deep, crossRef)) : [];
        let enumarr = deep ? this.get_enumerators(c).map(e => e.generateEcoreJson(loopDetectionObj, deep, crossRef)) : [];
        const classifiers: Json[] = U.arrayMergeInPlace(classarr, enumarr);
        const subpackages = deep ? this.get_subpackages(c).map(p => p.generateEcoreJson(loopDetectionObj, deep, crossRef)) : [];
        model[ECorePackage.xmiversion] = '2.0';
        model[ECorePackage.xmlnsxmi] = 'http://www.omg.org/XMI';
        model[ECorePackage.xmlnsxsi] = 'http://www.w3.org/2001/XMLSchema-instance';
        model[ECorePackage.xmlnsecore] = 'http://www.eclipse.org/emf/2002/Ecore';
        model[ECorePackage.namee] = d.name;
        model[ECorePackage.nsURI] = d.uri;
        model[ECorePackage.nsPrefix] = d.prefix; //getModelRoot().namespace();
        // keep sub-elements last
        if (classifiers.length) model[ECorePackage.eClassifiers] = classifiers;
        if (subpackages.length) model[ECorePackage.eSubpackages] = subpackages;
        return model;
    }

    public duplicate(deep: boolean = true): this {
        return this.cannotCall( ((this.constructor as typeof RuntimeAccessibleClass).cname || this.constructor.name) + "duplicate()"); }
    protected get_duplicate(c: Context): ((deep?: boolean) => LPackage) {
        return (deep: boolean = false) => {
            let ret: LPackage = null as any;
            TRANSACTION('duplicate ' + this.get_name(c), ()=>{
                let le: LPackage = c.proxyObject.father.addPackage(c.data.name, c.data.uri, c.data.prefix);
                let de: D = le.__raw as D;
                let we: WPackage = le as any;
                we.subpackages = deep ? c.proxyObject.subpackages.map( lchild => lchild.duplicate(deep).id) : c.data.subpackages;
                we.classes = deep ? c.proxyObject.classes.map( lchild => lchild.duplicate(deep).id) : c.data.classes;
                we.enumerators = deep ? c.proxyObject.enumerators.map( lchild => lchild.duplicate(deep).id) : c.data.enumerators;
                we.annotations = deep ? c.proxyObject.annotations.map( lchild => lchild.duplicate(deep).id) : c.data.annotations;
                ret = le;
            })
            return ret;
        }
    }

    public addPackage(name?: D["name"], uri?: D["uri"], prefix?: D["prefix"]): LPackage { return this.cannotCall("addPackage"); }

    protected get_addPackage(context: Context): this["addPackage"] {
        // console.log("Package.get_addPackage()", {context, thiss:this});
        return (name?: D["name"], uri?: D["uri"], prefix?: D["prefix"]) => {
            if (m2CreateRefused(context.proxyObject as LModelElement, 'package', name, 'LPackage.addPackage()')) return undefined as any;
            return LPointerTargetable.fromD(DPackage.new(name, uri, prefix, context.data.id, true, DPackage));
        }
    }

    public addClass(name?: DClass["name"], isInterface?: DClass["interface"], isAbstract?: DClass["abstract"], isPrimitive?: DClass["isPrimitive"],
                    isPartial?: DClass["partial"], partialDefaultName?: DClass["partialdefaultname"]): LClass {
        return this.cannotCall("addClass"); }
    protected get_addClass(context: Context): this["addClass"] {
        return (name?: DClass["name"], isInterface?: DClass["interface"], isAbstract?: DClass["abstract"], isPrimitive?: DClass["isPrimitive"],
                isPartial?: DClass["partial"], partialDefaultName?: DClass["partialdefaultname"]
        ) => {
            if (m2CreateRefused(context.proxyObject as LModelElement, 'classifier', name, 'LPackage.addClass()')) return undefined as any;
            return LPointerTargetable.fromD(DClass.new(name, isInterface, isAbstract, isPrimitive, isPartial, partialDefaultName, context.data.id, true));
        };
    }

    public addEnum(...p:Parameters<this["addEnumerator"]>): LEnumerator { return this.addEnumerator(...p); }
    protected get_addEnum(context: Context): this["addEnumerator"] {
        return this.get_addEnumerator(context); }
    public addEnumerator(name?: DEnumerator["name"]): LEnumerator { return this.cannotCall("addEnumerator"); }
    protected get_addEnumerator(context: Context): this["addEnumerator"] {
        return (name?: DEnumerator["name"]) => {
            if (m2CreateRefused(context.proxyObject as LModelElement, 'classifier', name, 'LPackage.addEnumerator()')) return undefined as any;
            return LPointerTargetable.fromD(DEnumerator.new(name, context.data.id, true));
        };
    }

    protected get_classes(context: Context, state?: DState, setNameKeys: boolean = true): LClass[] & Dictionary<DocString<"$name">, LClass> {
        if (!context.data.classes.length) return [] as any;
        if (!state) state = store.getState();
        let dclasses = DPointerTargetable.fromPointer(context.data.classes, state).filter(e=>!!e);
        let lclasses: LClass[] & Dictionary<DocString<"$name">, LClass> = LPointerTargetable.fromD(dclasses) as any;
        if (setNameKeys) for (let i = 0; i < dclasses.length; i++) lclasses["$"+dclasses[i].name] = lclasses[i];
        return lclasses;
    }
    protected get_enums(context: Context): (LEnumerator[] & Dictionary<DocString<"$name">, LEnumerator>) { return this.get_enumerators(context); }
    protected get_enumerators(context: Context, state?: DState, setNameKeys: boolean = true): (LEnumerator[] & Dictionary<DocString<"$name">, LEnumerator>) {
        if (!context.data.enumerators.length) return [] as any;
        if (!state) state = store.getState();
        let denums = DPointerTargetable.fromPointer(context.data.enumerators, state).filter(e=>!!e);
        let lenums: LEnumerator[] & Dictionary<DocString<"$name">, LEnumerator> = LPointerTargetable.fromD(denums) as any;
        if (setNameKeys) for (let i = 0; i < denums.length; i++) (lenums as GObject)["$"+denums[i].name] = lenums[i];
        return lenums;
    }
    //private get_allClasses(context: Context): LClass[] & Dictionary<DocString<"$name">, LClass> { return this.get_allSubClasses(c); }
    private get_allSubClasses(context: Context): LClass[] & Dictionary<DocString<"$name">, LClass> {
        // if (!context.data.isMetamodel) return (context.data.instanceof?.allSubClasses(context) || [] as any);
        const s: DState = store.getState();
        let arr = this.get_allSubPackages(context, s);
        let ret: (LClass[] & Dictionary<DocString<"$name">, LClass>) = [] as any;
        // this.get_allSubPackages(context, s).flatMap(p => (p.classes || [])); this was losing the naming $keys!
        for (let a of arr) {
            let classarr: LClass[] & Dictionary<DocString<"$name">, LClass> = (a.classes || []) as any;
            U.mergeNamedArray(ret, classarr);
        }
        return ret; }

    private get_allSubEnums(context: Context): (LEnumerator[] & Dictionary<DocString<"$name">, LEnumerator>) { return this.get_allSubEnumerators(context); }
    private get_allSubEnumerators(context: Context): (LEnumerator[] & Dictionary<DocString<"$name">, LEnumerator>) {
        const s: DState = store.getState();
        let arr = this.get_allSubPackages(context, s);
        let ret: (LEnumerator[] & Dictionary<DocString<"$name">, LEnumerator>) = [] as any;
        // this.get_allSubPackages(context, s).flatMap(p => (p.enums || [])); this was losing the naming $keys!
        for (let a of arr) {
            let enumarr: (LEnumerator[] & Dictionary<DocString<"$name">, LEnumerator>) = (a.enumerators || []) as any;
            U.mergeNamedArray(ret, enumarr);
        }
        return ret;
    }

    protected get_allSubPackages(c: Context, state?: DState): this["allSubPackages"] {
        // return context.data.packages.map(p => LPointerTargetable.from(p));
        state = state || store.getState();
        let tocheck: Pointer<DPackage>[] = c.data.subpackages || [];
        let checked: Dictionary<Pointer, DPackage> = {};
        checked[c.data.id] = c.data;
        while (tocheck.length) {
            let newtocheck: Pointer<DPackage>[] = [];
            for (let ptr of tocheck) {
                if (checked[ptr]) throw new Error("loop in packages containing themselves");
                let dpackage: DPackage = DPointerTargetable.from(ptr, state);
                checked[ptr] = dpackage;
                U.arrayMergeInPlace(newtocheck, dpackage?.subpackages);
            }
            tocheck = newtocheck;
        }
        let darr: DPackage[] = Object.values(checked);
        let larr: LPackage[] & Dictionary<DocString<"$name">, LPackage> = LPointerTargetable.fromArr(darr, state);
        U.toNamedArray(larr, darr);
        return larr;
    }

    protected get_children_idlist(context: Context): Pointer<DAnnotation | DPackage | DClassifier, 1, 'N'> {
        return [...super.get_children_idlist(context) as Pointer<DAnnotation | DPackage | DClassifier, 1, 'N'>, ...context.data.subpackages, ...context.data.classes, ...context.data.enumerators];
    }

    protected get_classifiers(context: Context): this["classifiers"] {
        return U.arrayMergeInPlace(
            context.data.classes.map(pointer => LPointerTargetable.from(pointer)).filter(e=>!!e),
            context.data.enumerators.map(pointer => LPointerTargetable.from(pointer)).filter(e=>!!e),
            (context.data.datatypes || []).map(pointer => LPointerTargetable.from(pointer)).filter(e=>!!e)
        ) as any[];
    }
    protected set_enumerators(val: PackArr<this["enumerators"]>, c: Context): boolean { return this._set_classifiers(val, c, 'enumerators'); }
    protected set_classes(val: PackArr<this["classes"]>, c: Context): boolean { return this._set_classifiers(val, c, 'classes'); }
    protected set_datatypes(val: PackArr<this["datatypes"]>, c: Context): boolean { return this._set_classifiers(val, c, 'datatypes'); }
    protected set_classifiers(val: PackArr<this["classifiers"]>, c: Context): boolean { return this.cannotSet('classifiers'); }
    protected _set_classifiers(val: PackArr<this["classifiers"]>, c: Context, kind: 'classes' | 'enumerators' | 'datatypes'): boolean {
        const list = Pointers.fromArr(val, true);
        const oldList = c.data[kind] || [];
        const diff = U.arrayDifference(oldList, list, true);
        if (diff.added.length + diff.removed.length === 0) return true;
        TRANSACTION(''+this.get_name(c)+'.'+kind, ()=>{
            SetFieldAction.new(c.data, kind, list, "", true);
            for (let id of diff.added) {
                if (!id) continue;
                SetFieldAction.new(id, 'father', c.data.id, '', true);
                SetFieldAction.new(id, 'parent', c.data.id, '+=', true);
            }
            for (let id of diff.removed as Pointer<DModelElement>[]) {
                if (!id) continue;
                SetFieldAction.new(id, 'father', undefined, '', true);
                const parent = DPointerTargetable.from(id).parent;
                U.arrayRemoveAll(parent, c.data.id);
                SetFieldAction.new(id, 'parent', parent, '', true);
            }
        })
        return true;
    }

    __info_of__packages: Info = {type: 'Package[]', txt: 'Alias for .subpackages'}
    protected get_packages(c: Context): this["subpackages"] { return this.get_subpackages(c); }
    protected set_packages(val: PackArr<this["subpackages"]>, c: Context): boolean { return this.set_subpackages(val, c); }
    protected get_subPackages(c: Context): this["subpackages"] { return this.get_subpackages(c); }
    protected set_subPackages(val: PackArr<this["subpackages"]>, c: Context): boolean { return this.set_subpackages(val, c); }

    protected get_subpackages(context: Context): this["subpackages"] {
        return context.data.subpackages.map((pointer) => {
            return LPointerTargetable.from(pointer)
        }).filter(e=>!!e) as any[];
    }
    protected set_subpackages(val: PackArr<this["subpackages"]>, c: Context): boolean {
        const list = Pointers.fromArr(val, true);
        const oldList = c.data.subpackages;
        const diff = U.arrayDifference(oldList, list);
        if (diff.added.length + diff.removed.length === 0) return true;
        TRANSACTION(this.get_name(c)+'.packages', ()=>{
            SetFieldAction.new(c.data, 'subpackages', list, "", true);
            for (let id of diff.added) {
                if (!id) continue;
                SetFieldAction.new(id, 'father', c.data.id, '', true);
                SetFieldAction.new(id, 'parent', c.data.id, '+=', true);
            }
            for (let id of diff.removed as Pointer<DModelElement>[]) {
                if (!id) continue;
                SetFieldAction.new(id, 'father', undefined, '', true);
                const parent = DPointerTargetable.from(id).parent;
                U.arrayRemoveAll(parent, c.data.id);
                SetFieldAction.new(id, 'parent', parent, '', true);
            }
        })
        return true;
    }

    protected get_uri(context: Context): this["uri"] {
        if (context.data.uri) return context.data.uri + "." + context.data.name;
        return ('org.jjodelreact.') + (context.proxyObject.model?.name || "username") + "." + context.data.name;
    }
    protected set_uri(val: this["uri"], c: Context): boolean {
        val = val || '';
        let pos = val.lastIndexOf(c.data.name);
        if (pos) val = val.substring(0, pos - 1); // removes final name and dot, to keep the name part dinamically added in the getter.
        if (val === c.data.uri) return true;
        TRANSACTION(this.get_name(c)+'.uri', ()=>{
            SetFieldAction.new(c.data, 'uri', val, "", false);
        }, c.data.uri, val);
        return true;
    }
    protected get_prefix(context: Context): this["uri"] { return context.data.prefix; }
    protected set_prefix(val: this["prefix"], c: Context): boolean {
        if (c.data.prefix === val) return true;
        TRANSACTION(this.get_name(c)+'.prefix', ()=>{
            SetFieldAction.new(c.data, 'prefix', val, "", false);
        }, c.data.prefix, val)
        return true;
    }

}
// @RuntimeAccessible('') export class _WPackage extends _WNamedElement { }
// export type WPackage = DPackage | LPackage | _WPackage;
RuntimeAccessibleClass.set_extend(DNamedElement, DPackage);
RuntimeAccessibleClass.set_extend(LNamedElement, LPackage);


@Abstract
@RuntimeAccessible('DStructuralFeature')
export class DStructuralFeature extends DModelElement { // DTypedElement
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    // static singleton: LStructuralFeature;
    // static logic: typeof LStructuralFeature;
    // static structure: typeof DStructuralFeature;

    // inherit redefine
    id!: Pointer<DStructuralFeature, 1, 1, LStructuralFeature>;
    annotations: Pointer<DAnnotation, 0, 'N', LAnnotation> = [];
    parent: Pointer<DClass, 0, 'N', LClass> = [];
    father!: Pointer<DClass, 1, 1, LClass>;
    name!: string;
    type!: Pointer<DClassifier, 1, 1, LClassifier>;
    ordered: boolean = true;
    unique: boolean = true;
    lowerBound: number = 0;
    upperBound: number = 1;
    many!: boolean;
    required!: boolean;
    // personal
    instances: Pointer<DValue, 0, 'N', LValue> = [];
    changeable: boolean = true;
    volatile: boolean = false;
    transient: boolean = false;
    unsettable: boolean = false;// if the feature can be "unsetted" aka undefined/deleted ?
    allowCrossReference!:boolean;
    public derived!: boolean;
    /*protected */derived_read?: string;
    /*protected */derived_write?: string;

    defaultValue!: (Pointer<DObject, 1, 1, LObject> | PrimitiveType)[];

    public static new(name?: DNamedElement["name"], type?: DTypedElement["type"], father?: Pointer, persist: boolean = true): DStructuralFeature {
        Log.exx("DStructuralFeature is abstract, cannot instantiate");
        return null as any;
        // if (!name) name = this.defaultname("feature ", father);
        // return new Constructors(new DStructuralFeature('dwc'), father, persist, undefined).DPointerTargetable().DModelElement().DNamedElement(name).DTypedElement(type).DStructuralFeature().end();
    }
    // getFeatureID(): number;
    // getContainerClass(): EJavaClass
}

@Abstract
@RuntimeAccessible('LStructuralFeature')
export class LStructuralFeature<Context extends LogicContext<DStructuralFeature> = any,
    C extends Context = Context, D extends DStructuralFeature = DStructuralFeature>  extends LTypedElement { // DTypedElement
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    public __raw!: DStructuralFeature;
    id!: Pointer<DStructuralFeature, 1, 1, LStructuralFeature>;
    // static singleton: LStructuralFeature;
    // static logic: typeof LStructuralFeature;
    // static structure: typeof DStructuralFeature;

    // inherit redefine
    annotations!: LAnnotation[];
    parent!: LClass[];
    father!: LClass;
    name!: string;
    namespace!: string;
    type!: LClassifier;
    ordered: boolean = true;
    unique: boolean = true;
    lowerBound: number = 0;
    upperBound: number = 1;
    many!: boolean;
    required!: boolean;
    public derived!: boolean;

    /*protected*/ __info_of__derived: Info = {type: 'string', txt:'A ECore flag to signal the values of this feature depend on other features.\n' +
            'To make it usable at runtime in jjodel check derived_read and derivedMap.'}



    // personal
    instances!: LValue[];
    changeable!: boolean;
    volatile!: boolean;
    transient!: boolean;
    unsettable!: boolean;
    defaultValueLiteral!: string;
    defaultValue!: (LObject[] | PrimitiveType[]);
    // getFeatureID(): number;
    // getContainerClass(): EJavaClass
    allowCrossReference!:boolean;

    protected get_instances(context: Context): this["instances"] {
        return context.data.instances.map((pointer) => {
            return LPointerTargetable.from(pointer)
        });
    }

    protected set_instances(val: PackArr<this["instances"]>, c: Context): boolean {
        return this.cannotSet('instances');
        /*
        const list = Pointers.fromArr(val, true);
        const diff = Uarr.arrayDifference(list, c.data.instances);
        if (diff.added.length + diff.removed.length === 0) return true;
        TRANSACTION(this.get_name(c)+'.instances', ()=>{
            SetFieldAction.new(c.data, 'instances', list, "", true);
            must also set instanceof of new elements, delete orphaned elements? or transform in shapeless?
        })
        return true;*/
    }

    protected get_isUnique(c: Context): boolean { return this.get_unique(c); }
    protected get_isRequired(c: Context): boolean { return this.get_required(c); }
    protected get_isTransient(c: Context): boolean { return this.get_transient(c); }
    protected get_isDerived(c: Context): boolean { return this.get_derived(c); }
    protected get_isMany(c: Context): boolean { return this.get_many(c); }
    protected get_isOrdered(c: Context): boolean { return this.get_ordered(c); }
    protected get_isUnsettable(c: Context): boolean { return this.get_unsettable(c); }
    protected get_isChangeable(c: Context): boolean { return this.get_changeable(c); }
    protected get_isVolatile(c: Context): boolean { return this.get_volatile(c); }


    protected set_isUnique(v: boolean, c: Context): boolean { return this.set_unique(v, c); }
    protected set_isRequired(v: boolean, c: Context): boolean { return this.set_required(v, c); }
    protected set_isTransient(v: boolean, c: Context): boolean { return this.set_transient(v, c); }
    protected set_isDerived(v: boolean, c: Context): boolean { return this.set_derived(v, c); }
    protected set_isMany(v: boolean, c: Context): boolean { return this.set_many(v, c); }
    protected set_isOrdered(v: boolean, c: Context): boolean { return this.set_ordered(v, c); }
    protected set_isUnsettable(v: boolean, c: Context): boolean { return this.set_unsettable(v, c); }
    protected set_isChangeable(v: boolean, c: Context): boolean { return this.set_changeable(v, c); }
    protected set_isVolatile(v: boolean, c: Context): boolean { return this.set_volatile(v, c); }

    protected get_changeable(context: Context): this["changeable"] { return context.data.changeable; }
    protected set_changeable(val: this["changeable"], c: Context): boolean {
        val = U.fromBoolString(val);
        if (c.data.changeable === val) return true;
        TRANSACTION(this.get_name(c)+'.changeable', ()=>{
            SetFieldAction.new(c.data, 'changeable', val);
        }, c.data.changeable, val)
        return true;
    }

    protected get_volatile(context: Context): this["volatile"] { return context.data.volatile; }
    protected set_volatile(val: this["volatile"], c: Context): boolean {
        val = U.fromBoolString(val);
        if (c.data.volatile === val) return true;
        TRANSACTION(this.get_name(c)+'.volatile', ()=>{
            SetFieldAction.new(c.data, 'volatile', val);
        }, c.data.volatile, val)
        return true;
    }

    protected get_transient(context: Context): this["transient"] { return context.data.transient; }
    protected set_transient(val: this["transient"], c: Context): boolean {
        val = U.fromBoolString(val);
        if (c.data.transient === val) return true;
        TRANSACTION(this.get_name(c)+'.transient', ()=>{
            SetFieldAction.new(c.data, 'transient', val);
        }, c.data.transient, val)
        return true;
    }

    protected get_unsettable(context: Context): this["unsettable"] { return context.data.unsettable; }
    protected set_unsettable(val: this["unsettable"], c: Context): boolean {
        val = U.fromBoolString(val);
        if (c.data.unsettable === val) return true;
        TRANSACTION(this.get_name(c)+'.unsettable', ()=>{
            SetFieldAction.new(c.data, 'unsettable', val);
        }, c.data.unsettable, val)
        return true;
    }

    protected get_derived(context: Context): D["derived"] { return context.data.derived; }
    protected set_derived(val: D["derived"], c: Context): boolean {
        val = U.fromBoolString(val);
        if (c.data.derived === val) return true;
        TRANSACTION(this.get_name(c)+'.derived', ()=>{
            SetFieldAction.new(c.data, 'derived', val);
        }, c.data.derived, val)
        return true;
    }

    protected get_defaultValueLiteral(context: Context): this["defaultValueLiteral"] { return (context.data as GObject).defaultValueLiteral; }
    protected set_defaultValueLiteral(val: this["defaultValueLiteral"], c: Context): boolean {
        const old = (c.data as GObject).defaultValueLiteral;
        if (old === val) return true;
        TRANSACTION(this.get_name(c)+'.defaultValueLiteral', ()=>{
            SetFieldAction.new(c.data as any, 'defaultValueLiteral' as any, val, "", false);
        }, old, val)
        return true;
    }

}
RuntimeAccessibleClass.set_extend(DTypedElement, DStructuralFeature);
RuntimeAccessibleClass.set_extend(LTypedElement, LStructuralFeature);


@Leaf
@RuntimeAccessible('DOperation')
export class DOperation extends DModelElement { // extends DTypedElement
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    // static singleton: LOperation;
    // static logic: typeof LOperation;
    // static structure: typeof DOperation;

    // inherit redefine
    instances!: never[];
    id!: Pointer<DOperation, 1, 1, LObject>;
    annotations: Pointer<DAnnotation, 0, 'N', LAnnotation> = [];
    parent: Pointer<DClass, 0, 'N', LClass> = [];
    father!: Pointer<DClass, 1, 1, LClass>;
    name!: string;
    type!: Pointer<DClassifier, 1, 1, LClassifier>;
    ordered: boolean = true;
    unique: boolean = true;
    lowerBound: number = 0;
    upperBound: number = 1;
    many!: boolean;
    required!: boolean;
    // personal
    exceptions: Pointer<DClassifier, 0, 'N', LClassifier> = [];
    parameters: Pointer<DParameter, 0, 'N', LParameter> = [];
    visibility: AccessModifier = AccessModifier.private;
    implementation!: string;

    changeable: boolean = true;
    volatile: boolean = false;
    transient: boolean = false;
    unsettable: boolean = false;// if the feature can be "unsetted" aka undefined/deleted ?
    allowCrossReference!:boolean;
    public derived!: boolean;
    defaultValue!: (Pointer<DObject, 1, 1, LObject> | PrimitiveType)[];
    __isDOperation!: boolean; // to avoid duck typing mistaking it for DStructuralFeature



    public static new(name?: DNamedElement["name"], type?: DOperation["type"], exceptions: DOperation["exceptions"] = [], father?: DOperation["father"], persist: boolean = true): DOperation {
        if (!name) name = this.defaultname("fx_", father);
        if (!type) type = father;
        return new Constructors(new DOperation('dwc'), father, persist, undefined).DPointerTargetable().DModelElement()
            .DNamedElement(name).DTypedElement(type).DOperation(exceptions).end();
    }

    static new2(setter: Partial<ObjectWithoutPointers<DOperation>>, father: DOperation["father"], type?: DOperation["type"], name?: string): DOperation {
        if (!name) name = this.defaultname("fx_", father);
        if (!type) type = father;
        return new Constructors(new DOperation('dwc'), father, true).DPointerTargetable().DModelElement()
            .DNamedElement(name).DTypedElement(type).DOperation().end((d)=> { Object.assign(d, setter); });
    }

    static new3(a: Partial<OperationPointers>, callback: undefined | ((d: DOperation, c: Constructors) => void), persist: boolean = true): DOperation {
        if (!a.name) a.name = this.defaultname("fx_", a.father);
        if (!a.type) a.type = a.father;
        return new Constructors(new DOperation('dwc'), a.father, persist, undefined, a.id).DPointerTargetable().DModelElement()
            .DNamedElement(a.name).DTypedElement(a.type).DOperation().end(callback);
    }


}

@Node
@RuntimeAccessible('LOperation')
export class LOperation<Context extends LogicContext<DOperation, LOperation> = any, C extends Context = Context, D extends DOperation = DOperation> extends LStructuralFeature { // extends DTypedElement
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    public __raw!: DOperation;
    id!: Pointer<DOperation, 1, 1, LOperation>;
    // static singleton: LOperation;
    // static logic: typeof LOperation;
    // static structure: typeof DOperation;

    // inherit redefine
    instances!: never[];
    annotations!: LAnnotation[];
    parent!: LClass[];
    father!: LClass;
    name!: string;
    namespace!: string;
    type!: LClassifier;
    ordered: boolean = true;
    unique: boolean = true;
    lowerBound: number = 0;
    upperBound: number = 1;
    many!: boolean;
    required!: boolean;
    // personal
    implementation!: string;
    signatureImplementation!: string; // (param1 /*type*/, param2 = value, ...) => /*return type*/
    exceptions!: LClassifier[];
    parameters!: LParameter[];
    visibility!: AccessModifier;
    allowCrossReference!: boolean;
    defaultValue!: (Pointer<DObject, 1, 1, LObject> | PrimitiveType)[];
    __isLOperation!: boolean; // to avoid duck typing mistaking it for LStructuralFeature

    protected generateEcoreJson_impl(c: Context, loopDetectionObj: Dictionary<Pointer, DModelElement> = {}, deep: boolean = true, crossRef: boolean = true): Json {
        if (loopDetectionObj[c.data.id]) return Log.exx('Cannot serialize in ecore, found loop', {loopDetectionObj, c});
        loopDetectionObj[c.data.id] = c.data;
        const json: Json = {};
        let params = deep ? c.proxyObject.parameters.map( par => par.generateEcoreJson(loopDetectionObj, deep, crossRef)) : [];
        EcoreParser.write(json, ECoreOperation.namee, c.data.name);
        EcoreParser.write(json, ECoreOperation.eType, c.proxyObject.type.typeEcoreString);
        EcoreParser.write(json, ECoreOperation.lowerBound, '' + c.data.lowerBound);
        EcoreParser.write(json, ECoreOperation.upperBound, '' + c.data.upperBound);
        EcoreParser.write(json, ECoreOperation.eexceptions, c.proxyObject.exceptions.map( (l: LClassifier) => l.typeEcoreString).join(' ')); // todo: not really sure it's this format
        EcoreParser.write(json, ECoreOperation.ordered, '' + c.data.ordered);
        EcoreParser.write(json, ECoreOperation.unique, '' + c.data.unique);
        // keep sub-elements last
        if (params.length) json[ECoreOperation.eParameters] = params;
        return json; }

    public duplicate(deep: boolean = true): this {
        return this.cannotCall( ((this.constructor as typeof RuntimeAccessibleClass).cname || this.constructor.name) + "duplicate()"); }
    protected get_duplicate(context: Context): ((deep?: boolean) => LOperation) {
        return (deep: boolean = false) => {
            let ret: LOperation = null as any;
            TRANSACTION('duplicate ' + this.get_name(context), ()=>{
                let le: LOperation = context.proxyObject.father.addOperation(context.data.name, context.data.type);
                let de: D = le.__raw as D;
                de.many = context.data.many;
                de.lowerBound = context.data.lowerBound;
                de.upperBound = context.data.upperBound;
                de.ordered = context.data.ordered;
                de.required = context.data.required;
                de.unique = context.data.unique;
                de.visibility = context.data.visibility;
                de.exceptions = context.data.exceptions;
                let we: WOperation = le as any;
                we.annotations = deep ? context.proxyObject.annotations.map(lchild => lchild.duplicate(deep).id) : context.data.annotations;
                we.parameters = deep ? context.proxyObject.parameters.map(lchild => lchild.duplicate(deep).id) : context.data.parameters;
                we.exceptions = context.data.exceptions;
                ret = le;
            })
            return ret; }
    }

    public addParameter(name?: DParameter["name"], type?: DParameter["type"]): LParameter { return this.cannotCall("addParameter"); }
    protected get_addParameter(context: Context): this["addParameter"] {
        return (name?: DParameter["name"], type?: DParameter["type"]) => {
            if (m2CreateRefused(context.proxyObject as LModelElement, 'parameter', name, 'LOperation.addParameter()')) return undefined as any;
            return LPointerTargetable.fromD(DParameter.new(name, type, context.data.id, true));
        }; }

    public execute(thiss: LObject, ...params: any): any { return this.cannotCall("execute"); }
    protected get_execute(context: Context): ((thiss: LObject, ...params: any[])=>any) {
        return (thiss: LObject, ...params: any) => {
            let func: Function = eval(this.get_signatureImplementation(context, true) + " {\n"+ context.data.implementation + "\n}");
            func.apply(thiss, params);
        };
    }
    public set_implementation(val: this["implementation"], c: Context): boolean {
        TRANSACTION(this.get_fullname(c)+'.implementation', ()=>{
            SetFieldAction.new(c.data.id, "implementation", val, undefined, false);
        })
        return true;
    }
    public get_implementation(context: Context): this["implementation"] { return context.data.implementation; }
    public set_signatureImplementation(val: this["signatureImplementation"], context: Context): boolean { return this.cannotSet("signatureImplementation"); }
    public get_signatureImplementation(context: Context, typedComments: boolean = true): this["signatureImplementation"] {
        let operation = context.proxyObject;
        let typedcommentpre = typedComments ? "/* :" : ': ' ;
        let typedcommentpost = typedComments ? " */" : '';
        return "(" +
            operation.parameters.map(
                (p) => p.name + (p.defaultValue !== undefined ? "=" + p.defaultValue : typedcommentpre + p.typeToShortString() + typedcommentpost)
            ).join(", ")
            + ") => " +typedcommentpre.replace(":", "") + operation.type + typedcommentpost;
    }
    public get_signature(context: Context): this["signatureImplementation"] { return this.get_signatureImplementation(context, false); }

    protected get_children_idlist(context: Context): Pointer<DAnnotation | DClassifier | DParameter, 1, 'N'> {
        return [...super.get_children_idlist(context) as Pointer<DAnnotation | DParameter | DClassifier, 1, 'N'>, ...context.data.exceptions, ...context.data.parameters]; }

    protected get_exceptions(context: Context): this["exceptions"] {
        return context.data.exceptions.map((pointer) => {
            return LPointerTargetable.from(pointer)
        });
    }
    protected set_exceptions(val: PackArr<this["exceptions"]>, c: Context): boolean {
        const list = Pointers.fromArr(val, true);
        const diff = Uarr.arrayDifference(list, c.data.exceptions);
        if (diff.added.length + diff.removed.length === 0) return true;
        TRANSACTION(this.get_name(c)+'.exceptions', ()=>{
            SetFieldAction.new(c.data, 'exceptions', list, "", true);
        })
        return true;
    }

    protected get_parameters(context: Context): this["parameters"] {
        return context.data.parameters.map((pointer) => {
            return LPointerTargetable.from(pointer)
        }).filter(e=>!!e) as any[];
    }
    protected set_parameters(val: PackArr<this["parameters"]>, c: Context): boolean {
        const list = Pointers.fromArr(val, true);
        const oldList = c.data.parameters;
        const diff = U.arrayDifference(oldList, list);
        if (diff.added.length + diff.removed.length === 0) return true;
        TRANSACTION(this.get_name(c)+'.parameters', ()=>{
            SetFieldAction.new(c.data, 'parameters', list, "", true);
            for (let id of diff.added) {
                if (!id) continue;
                SetFieldAction.new(id, 'father', c.data.id, '', true);
                SetFieldAction.new(id, 'parent', c.data.id, '+=', true);
            }
            for (let id of diff.removed as Pointer<DModelElement>[]) {
                if (!id) continue;
                SetFieldAction.new(id, 'father', undefined, '', true);
                const parent = DPointerTargetable.from(id).parent;
                U.arrayRemoveAll(parent, c.data.id);
                SetFieldAction.new(id, 'parent', parent, '', true);
            }
        })
        return true;
    }

    // protected get_type(context: Context): this["type"] { return context.proxyObject.parameters[0].type; }
    // protected set_type(val: Pack1<this["type"]>, context: Context): this["type"] { return super.set_type(val, context); }

    _mark(b: boolean, superchildren: LOperation, override: string) {

    }

    _canOverride(superchildren: LOperation) {
        return undefined;
    }

    _canPolymorph(superchildren: LOperation) {
        return undefined;
    }
}
RuntimeAccessibleClass.set_extend(DTypedElement, DOperation);
RuntimeAccessibleClass.set_extend(LTypedElement, LOperation);

@Leaf
@RuntimeAccessible('DParameter')
export class DParameter extends DModelElement { // extends DTypedElement
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    // static singleton: LParameter;
    // static logic: typeof LParameter;
    // static structure: typeof DParameter;

    // inherit redefine
    instances!: never[];
    id!: Pointer<DParameter, 1, 1, LParameter>;
    annotations: Pointer<DAnnotation, 0, 'N', LAnnotation> = [];
    parent: Pointer<DOperation, 0, 'N', LOperation> = [];
    father!: Pointer<DOperation, 1, 1, LOperation>;
    name!: string;
    type!: Pointer<DClassifier, 1, 1, LClassifier>;
    ordered: boolean = true;
    unique: boolean = true;
    lowerBound: number = 0;
    upperBound: number = 1;
    many!: boolean;
    required!: boolean;
    defaultValue!: any;
    // personal
    allowCrossReference!: boolean;

    public static new(name?: DNamedElement["name"], type?: DTypedElement["type"], father?: Pointer, persist: boolean = true): DParameter {
        if (!type) type = LPointerTargetable.from(Selectors.getFirstPrimitiveTypes()).id; // default type as string
        if (!name) name = this.defaultname("arg", father);
        return new Constructors(new DParameter('dwc'), father, persist, undefined).DPointerTargetable().DModelElement()
            .DNamedElement(name).DTypedElement(type).DParameter().end();
    }

    static new2(setter: Partial<ObjectWithoutPointers<DParameter>>, father: DParameter["father"], type?: DParameter["type"], name?: DParameter["name"]): DParameter {
        if (!name) name = this.defaultname((name || "arg"), father);
        return new Constructors(new DParameter('dwc'), father, true).DPointerTargetable().DModelElement()
            .DNamedElement(name).DTypedElement(type).end((d) => { Object.assign(d, setter); });
    }

    static new3(a: Partial<ParameterPointers>, callback: undefined | ((d: DParameter, c: Constructors) => void), persist: boolean = true): DParameter {
        if (!a.name) a.name = this.defaultname("arg", a.father);
        return new Constructors(new DParameter('dwc'), a.father, persist, undefined, a.id).DPointerTargetable().DModelElement()
            .DNamedElement(a.name).DTypedElement(a.type).DOperation().end(callback);
    }
}

@Leaf
@RuntimeAccessible('LParameter')
export class LParameter<Context extends LogicContext<DParameter> = any, C extends Context = Context, D extends DParameter = DParameter>  extends LTypedElement { // extends DTypedElement
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    public __raw!: DParameter;
    id!: Pointer<DParameter, 1, 1, LParameter>;
    // static singleton: LParameter;
    // static logic: typeof LParameter;
    // static structure: typeof DParameter;

    // inherit redefine
    instances!: never[];
    annotations!: LAnnotation[];
    parent!: LOperation[];
    father!: LOperation;
    name!: string;
    namespace!: string;
    type!: LClassifier;
    ordered: boolean = true;
    unique: boolean = true;
    lowerBound: number = 0;
    upperBound: number = 1;
    many!: boolean;
    required!: boolean;
    // personal
    defaultValue!: any;
    allowCrossReference!: boolean;

    protected generateEcoreJson_impl(c: Context, loopDetectionObj: Dictionary<Pointer, DModelElement> = {}, deep: boolean = true, crossRef: boolean = true): Json {
        if (loopDetectionObj[c.data.id]) return Log.exx('Cannot serialize in ecore, found loop', {loopDetectionObj, c});
        loopDetectionObj[c.data.id] = c.data;
        const json: Json = {};
        const l = c.proxyObject;
        const d = c.data;
        EcoreParser.write(json, ECoreOperation.lowerBound, '' + d.lowerBound);
        EcoreParser.write(json, ECoreOperation.upperBound, '' + d.upperBound);
        EcoreParser.write(json, ECoreOperation.ordered, '' + d.ordered);
        EcoreParser.write(json, ECoreOperation.unique, '' + d.unique);
        EcoreParser.write(json, ECoreOperation.eType, '' + l.type.typeEcoreString);
        return json; }

    public duplicate(deep: boolean = true): this {
        return this.cannotCall( ((this.constructor as typeof RuntimeAccessibleClass).cname || this.constructor.name) + "duplicate()"); }
    protected get_duplicate(context: Context): ((deep?: boolean) => LParameter) {
        return (deep: boolean = false) => {
            let ret: LParameter = null as any;
            TRANSACTION('duplicate ' + this.get_name(context), ()=>{
                let le: LParameter = context.proxyObject.father.addParameter(context.data.name, context.data.type);
                let de: D = le.__raw as D;
                de.many = context.data.many;
                de.lowerBound = context.data.lowerBound;
                de.upperBound = context.data.upperBound;
                de.ordered = context.data.ordered;
                de.required = context.data.required;
                de.unique = context.data.unique;
                let we: WParameter = le as any;
                we.annotations = deep ? context.proxyObject.annotations.map(lchild => lchild.duplicate(deep).id) : context.data.annotations;
                ret = le;
            })
            return ret; }
    }
}
RuntimeAccessibleClass.set_extend(DTypedElement, DParameter);
RuntimeAccessibleClass.set_extend(LTypedElement, LParameter);
export class ClassReferences{
    id?: Pack1<LClass>
    parent?: this["father"][];
    father?: Pack1<LPackage>;
    instances?: Pointer<DObject, 0, 'N', LObject> = [];
    operations?: Pointer<DOperation, 0, 'N', LOperation> = [];
    features?: Pointer<DStructuralFeature, 0, 'N', LStructuralFeature> = [];
    references?: Pointer<DReference, 0, 'N', LReference> = [];
    attributes?: Pointer<DAttribute, 0, 'N', LAttribute> = [];
    referencedBy?: Pointer<DReference, 0, 'N', LReference> = [];
    extends?: Pointer<DClass, 0, 'N', LClass> = [];
    //extendedBy?: Pointer<DClass, 0, 'N', LClass> = [];
    implements?: Pointer<DClass, 0, 'N', LClass> = [];
    implementedBy?: Pointer<DClass, 0, 'N', LClass> = [];
}

@RuntimeAccessible('DClass')
export class DClass extends DModelElement { // extends DClassifier
    // static _super = DClassifier;
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    // static singleton: LClass;
    // static logic: typeof LClass;
    // static structure: typeof DClass;

    // inherit redefine
    // instanceClass: EJavaClass // ?
    // isInstance(object: EJavaObject): boolean; ?
    // getClassifierID(): number;
    id!: Pointer<DClass, 1, 1, LClass>;
    instanceClassName!: string;
    parent: Pointer<DPackage, 0, 'N', LPackage> = [];
    father!: Pointer<DPackage, 1, 1, LPackage>;
    annotations: Pointer<DAnnotation, 0, 'N', LAnnotation> = [];
    name!: string;
    defaultValue!: Pointer<DObject, 1, 1, LObject>[];
    // personal
    // isSuperTypeOf(someClass: DClassifier): boolean { return todoret; }
    // getEstructuralFeatureByID(featureID: number): DStructuralFeature { return todoret; }
    // getEstructuralFeature(featureName: string): DStructuralFeature { return todoret; }
    abstract: boolean = false;
    interface: boolean = false;
    instances: Pointer<DObject, 0, 'N', LObject> = [];
    operations: Pointer<DOperation, 0, 'N', LOperation> = [];
    features: Pointer<DStructuralFeature, 0, 'N', LStructuralFeature> = [];
    references: Pointer<DReference, 0, 'N', LReference> = [];
    attributes: Pointer<DAttribute, 0, 'N', LAttribute> = [];
    referencedBy: Pointer<DReference, 0, 'N', LReference> = [];
    extends: Pointer<DClass, 0, 'N', LClass> = [];
    // extendedBy: Pointer<DClass, 0, 'N', LClass> = [];

    // mia aggiunta:
    isPrimitive!: boolean;
    implements: Pointer<DClass, 0, 'N', LClass> = [];
    implementedBy: Pointer<DClass, 0, 'N', LClass> = [];
    partial!: boolean;
    partialdefaultname!: string;

    isSingleton!: boolean;
    rootable?: boolean;
    sealed!: Pointer<DClass>[];
    final!: boolean;
    allowCrossReference!: boolean;//for extend

    // for m1:
    // hideExcessFeatures: boolean = true; // isn't it like partial?? // old comment: se attivo questo e creo una DClass di sistema senza nessuna feature e di nome Object, ho creato lo schema di un oggetto schema-less a cui tutti sono conformi

    public static new(name?: DNamedElement["name"], isInterface: DClass["interface"] = false, isAbstract: DClass["abstract"] = false, isPrimitive: DClass["isPrimitive"] = false, partial?: DClass["partial"],
                      partialDefaultName?: DClass["partialdefaultname"], father?: Pointer, persist: boolean = true, id?: string): DClass {
        if (!name) name = this.defaultname("Concept_", father);

        // console.log('x6 addchild() new class', {father, arguments, name});
        return new Constructors(new DClass('dwc'), father, persist, undefined, id).DPointerTargetable().DModelElement()
            .DNamedElement(name).DClassifier().DClass(isInterface, isAbstract, isPrimitive, partial, partialDefaultName).end();
    }

    static new2(setter: Partial<ObjectWithoutPointers<DClass>>, father: DClass["father"], name?: DClass["name"]): DClass {
        if (!name) name = this.defaultname((name || "Concept_"), father);
        return new Constructors(new DClass('dwc'), father, true, undefined).DPointerTargetable().DModelElement()
            .DNamedElement(name).DClassifier().DClass().end((d) => { Object.assign(d, setter); });
    }

    static new3(a: Partial<ClassPointers>, callback: undefined | ((d: DClass, c: Constructors) => void), persist: boolean = true): DClass {
        if (!a.name) a.name = this.defaultname("Concept_", a.father);
        return new Constructors(new DClass('dwc'), a.father, persist, undefined, a.id).DPointerTargetable().DModelElement()
            .DNamedElement(a.name).DClassifier().DClass().end(callback);
    }

}

(window as any).dc = DClassifier;
(window as any).c = DClass;
@Instantiable // (LObject)
@Node
@RuntimeAccessible('LClass')
export class LClass<D extends DClass = DClass, Context extends LogicContext<DClass> = any, C extends Context = Context>  extends LClassifier{ // extends DClassifier
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    public __raw!: DClass;
    id!: Pointer<DClass, 1, 1, LClass>;
    // static singleton: LClass;
    // static logic: typeof LClass;
    // static structure: typeof DClass;

    // inherit redefine
    // instanceClass: EJavaClass // ?
    // isInstance(object: EJavaObject): boolean; ?
    // getClassifierID(): number;
    instanceClassName!: string;
    parent!: LPackage[];
    father!: LPackage;
    annotations!: LAnnotation[];
    name!: string;
    namespace!: string;
    defaultValue!: LObject[];
    // personal
    // isSuperTypeOf(someClass: DClassifier): boolean { return todoret; }
    // getEstructuralFeatureByID(featureID: number): DStructuralFeature { return todoret; }
    // getEstructuralFeature(featureName: string): DStructuralFeature { return todoret; }
    abstract!: boolean;
    interface!: boolean;
    instances!: LObject[];
    operations!: LOperation[];
    features!: LStructuralFeature[];
    references!: LReference[];
    attributes!: LAttribute[];
    referencedBy!: LReference[];
    extends!: LClass[];


    extendsChain!: LClass[];  // list of all super classes (father, father of father, ...)  todo: isn't this the same as "superclasses" ? check implementation differeces, eventually remove one.
    extendedBy!: LClass[];
    nodes!: LGraphElement[]; // ipotesi, non so se tenerlo
    allowCrossReference!: boolean;
    sealed!: LClass[];
    __info_of__sealed: Info = {type: 'LClass[]', txt:'A sealed class can specify a list of other classes that are allowed to extend it.' +
            '\n A sealed class that does not allow any class to extend it is a "final" class.'}

    final!: boolean;
    __info_of__final: Info = {type: 'boolean', txt:'A final class cannot be extended.'}

    rootable!: boolean;
    __info_of__roootable: Info = {type: 'boolean', txt:'Specifies if the class can become a m1 model root, overriding the usual restriction of not being target of a containment reference.'}

    isSingleton!: boolean;
    __info_of__singleton: Info = {type: 'boolean', txt:'A singleton element is always present exactly 1 time in every model.' +
            '\n A single instance is created dynamically and cannot be created by the user.'}

    // fittizi:

    instantiable!: boolean;
    __info_of__intantiable: Info = {type: 'boolean', txt:'Whether the class can be instantiated.'}

    aggregated!: boolean;
    __info_of__aggregated: Info = {type: 'boolean', txt:'Whether the class is targeted by an aggregation relationship.'}

    composed!: boolean;
    __info_of__composed: Info = {type: 'boolean', txt:'Whether the class is targeted by a composition relationship.'}

    contained!: boolean;
    __info_of__contained: Info = {type: 'boolean', txt:'Whether the class is targeted by a composition or aggregation relationship.'}

    public superclasses!: LClass[];

    __info_of__extendedBy: Info = {type: 'Class[]', txt: 'All subclasses directly extending this. does not include subclasses of a subclass, check also: subclasses.' }
    __info_of__extends: Info = {type: 'Class[]', txt: 'All superclasses directly extended by this. does not include superclasses of a superclass, check also: superclasses.' }
    __info_of__subclasses: Info = {type: 'Class[]', txt: 'All subclasses directly and indirectly extending this, direct or indirect. includes subclasses of a subclass recursively, check also: extendedBy'}
    __info_of__superclasses: Info = {type: 'Class[]', txt: 'All classes directly and indirectly extended by this. includes superclasses of a superclass recursively, check also: extends.' }
    allSubClasses!: LClass[];
    allSuperClasses!: LClass[];
    allSubclasses!: LClass[]; allSuperclasses!: LClass[]; // those 2 are alias of the fully capitalized ones

    partialdefaultname!: string;
    isPrimitive!: boolean;
    isClass!: boolean; // false if it's primitive type
    isEnum!: false;
    implements: Pointer<DClass, 0, 'N', LClass> = [];  //todo: interface
    implementedBy: Pointer<DClass, 0, 'N', LClass> = [];

    ownAttributes!: LAttribute[];
    ownReferences!: LReference[];
    ownOperations!: LOperation[];
    ownChildren!: (LStructuralFeature|LOperation)[];

    inheritedAttributes!: LAttribute[];
    inheritedReferences!: LReference[];
    inheritedOperations!: LOperation[];
    inheritedChildren!: (LStructuralFeature|LOperation)[];

    allAttributes!: LAttribute[];
    allReferences!: LReference[];
    allOperations!: LOperation[]; // includes inherited and shadowed features
    allChildren!: (LStructuralFeature|LOperation)[];
    allFeatures!: LStructuralFeature[]; // allAttributes ++ allReferences, includes inherited. No operations.



    // utilities to go down in the tree (plural names)
    exceptions!: LClassifier[] | null;
    parameters!: LParameter[] | null;
    // [`@${string}`]: LModelElement; todo: try to put it


    validTargetsJSX!: JSX.Element[];
    get_validTargetsJSX(c: Context): this['validTargetsJSX'] {
        let opts: MultiSelectOptGroup[] = [];
        this.get_validTargets(c, opts);
        return UX.options(opts);
    }
    validTargetOptions!: MultiSelectOptGroup[];
    get_validTargetOptions(c: Context): this['validTargetOptions'] {
        let opts: MultiSelectOptGroup[] = [];
        this.get_validTargets(c, opts);
        return opts;
    }
    validTargets!: LClass[];
    get_validTargets(c: Context, out?: MultiSelectOptGroup[]): this['validTargets'] {
        let lclass: LClass = c.proxyObject as any;
        // let extendOptions: {value: string, label: string}[] lclass.extends.map(lsubclass=> ({value: lsubclass.id, label: lsubclass.name}));
        let m2: LModel = lclass.model;
        let dclass = c.data;
        let extendsarr = lclass.extendsChain.map(l=>l.id); //dclass.extends;
        let pkgs = dclass.allowCrossReference ? m2.allCrossSubPackages : m2.allSubPackages;
        let extendValue: {value: string, label: string}[] = [];
        if (!out) out = [];
        let ret: LClass[] = [];
        out.push(...pkgs.map(p => (
            {label: p.fullname, options: p.classes.map(c => {
                    let opt = {value:c.id, label: c.name};
                    if (opt.value === dclass.id) return undefined;
                    if (!extendsarr.includes(opt.value)) return opt;
                    extendValue.push(opt);
                    ret.push(c);
                    return undefined;
                }).filter(e=>!!e) as {value: string, label: string}[]})));
        return ret;
    }

    get_childNames(c: Context): string[] { return this.get_allChildren(c).map( c => c.name).filter(c=>!!c) as string[]; }
    //get_isSealed(c: Context): LClass['sealed'] { return this.get_sealed(c); }
    get_sealed(c: Context): LClass['sealed'] { return LPointerTargetable.wrapAll(c.data.sealed); }
    set_sealed(val: PackArr<LClass>, c: Context): boolean{
        if (!val) val = [];
        else if (!Array.isArray(val)) val = [val];
        const list = Pointers.fromArr(val, true);
        const diff = Uarr.arrayDifference(list, c.data.sealed);
        if (diff.added.length + diff.removed.length === 0) return true;
        TRANSACTION(this.get_name(c)+'.sealed ', ()=>{
            SetFieldAction.new(c.data, 'sealed', list, '', true);
            if (list.length) {
                SetFieldAction.new(c.data, 'isSingleton', false);
                SetFieldAction.new(c.data, 'final', false);
                // The flag goes off here too, so the instances go with it (R-SGL-7).
                if (c.data.isSingleton) this._removeSingletonInstances(c);
            } else {
                SetFieldAction.new(c.data, 'final', true);
            }
        });
        return true;
    }
    get_isFinal(c: Context): LClass['final'] { return this.get_final(c); }
    get_final(c: Context): LClass['final']{ return c.data.final; }
    set_final(val: boolean, c: Context): boolean{
        val = U.fromBoolString(val);
        if (val === c.data.final) return true;
        if (this.get_extendedBy(c).length > 0) { U.alert('e', 'Class cannot become final as it is currently extended.', 'Remove the subclasses before.'); return true; }
        TRANSACTION(this.get_name(c)+'.final', ()=>{
            SetFieldAction.new(c.data, 'final', val);
            SetFieldAction.new(c.data, 'sealed', [], '', true);
            if (!val) {
                SetFieldAction.new(c.data, 'isSingleton', false);
                // The flag goes off here too, so the instances go with it (R-SGL-7).
                if (c.data.isSingleton) this._removeSingletonInstances(c);
            }
        }, c.data.final, val);
        return true;
    }
    get_isSingleton(c: Context): LClass['isSingleton'] { return this.get_singleton(c); }
    get_singleton(c: Context): LClass['isSingleton'] { return c.data.isSingleton; }
    set_isSingleton(val: boolean, c: Context): boolean { return this.set_singleton(val, c); }
    /** Remove every instance of this class, each with its graph vertices and the edges
     *  connected to them. Called by the three writers that turn `isSingleton` off
     *  (R-SGL-7), from INSIDE their TRANSACTION: the TRANSACTIONs the cascade opens for
     *  itself run at depth > 0 and close nothing, so the whole removal commits as one
     *  CompositeAction — a single undo step (R-SGL-2). Does not write the flag: the
     *  caller does. */
    private _removeSingletonInstances(c: Context): void {
        const instances: LObject[] = this.get_instances(c);
        if (!instances.length) return;
        const instanceIds = new Set<string>();
        for (const o of instances) { if (o?.id) instanceIds.add(o.id); }
        if (!instanceIds.size) return;

        // Vertices of those instances, in ONE pass over idlookup. The cascade cannot find
        // them by itself: Dummy.get_delete reads `lDeleted.nodes`, whose transient registry
        // is never populated (dead write). The className predicate is the one the singleton
        // toggle and useJjomSync.isVertexClassName use — it must cover DVertex subtypes,
        // not one literal name. `typeof e === 'object'` because idlookup also holds scalars.
        const vertexIdsByObject = new Map<string, string[]>();
        const idlookup: GObject = (store.getState().idlookup ?? {}) as GObject;
        for (const id in idlookup) {
            const e: GObject = idlookup[id];
            if (!e || typeof e !== 'object') continue;
            if (typeof e.className !== 'string' || !e.className.includes('Vertex')) continue;
            if (!instanceIds.has(e.model)) continue;
            const arr = vertexIdsByObject.get(e.model) ?? [];
            arr.push(id);
            vertexIdsByObject.set(e.model, arr);
        }

        for (const o of instances) {
            if (!o?.id) continue;
            for (const vertexId of (vertexIdsByObject.get(o.id) ?? [])) {
                const lVertex: GObject = LPointerTargetable.fromPointer(vertexId) as any;
                if (!lVertex) continue;
                // Connected edges first: the vertex cascade treats `start`/`end` dependents
                // as a no-op, so an edge whose endpoint dies here would linger in
                // graph.subElements with both ends dead. Predicate from syncDeleteVertex.
                const graphProxy: GObject = lVertex.graph;
                if (graphProxy) {
                    const allEdges: any[] = graphProxy.edges ?? [];
                    const connectedEdges = allEdges.filter((e: any) => {
                        const startId = e?.start?.id ?? e?.__raw?.start;
                        const endId = e?.end?.id ?? e?.__raw?.end;
                        return startId === vertexId || endId === vertexId;
                    });
                    for (const edge of connectedEdges) edge?.delete();
                }
                lVertex.delete();
            }
            singletonInstancesBeingRemoved.add(o.id);
            o.delete();
        }
    }

    set_singleton(val: boolean, c: Context): boolean {
        val = U.fromBoolString(val);
        // Counted PER MODEL (R-SGL-8): DClass.instances is flat over the whole project, so
        // two M1s with one legitimate instance each — the normal state of a singleton —
        // used to make the flag impossible to turn on. Only turning it ON is guarded:
        // turning it OFF is the way out of a model that already holds several instances.
        if (val) {
            const instanceCountByModel: Dictionary<string, number> = {};
            for (const o of this.get_instances(c)) {
                const mid: string | undefined = o?.model?.id;
                if (!mid) continue;
                instanceCountByModel[mid] = (instanceCountByModel[mid] ?? 0) + 1;
                if (instanceCountByModel[mid] > 1) { U.alert('e', 'Class cannot become a singleton since a model already has multiple instances.','Delete some and retry.'); return true; }
            }
        }
        if (this.get_extendedBy(c).length > 0) { U.alert('e', 'Class cannot become a singleton unless is also final, and is currently extended.', 'Remove the subclasses before.'); return true; }
        TRANSACTION(this.get_name(c)+'.singleton', ()=>{
            SetFieldAction.new(c.data, 'isSingleton', val);
            if (val) {
                SetFieldAction.new(c.data, 'final', true);
                let m2 = this.get_model(c);
                let instances: LObject[] = this.get_instances(c);
                let modelsWithInstance: Pointer<DModel>[] = instances.map( o => o.model?.id );
                for (let m1 of m2.instances) {
                    if (modelsWithInstance.includes(m1.id)) continue;
                    m1.addObject({name: c.data.name}, c.data, true);
                }
            }
            // Guarded on the CURRENT value like the other two writers: set_singleton has no
            // early return on an unchanged value, and without this a set_singleton(false) on
            // a class that was never a singleton would wipe every instance it has.
            else if (c.data.isSingleton) this._removeSingletonInstances(c);
        }, c.data.isSingleton, val);
        return true;
    }
    get_instantiable(c: Context): LClass['instantiable']{ return !(c.data.abstract || c.data.interface || c.data.isSingleton); }
    get_isInstantiable(c: Context): LClass['instantiable'] { return this.get_instantiable(c); }
    get_isComposed(c: Context): LClass['composed'] { return this.get_composed(c); }
    get_isAggregated(c: Context): LClass['aggregated'] { return this.get_aggregated(c); }
    get_isContained(c: Context): LClass['contained'] { return this.get_contained(c); }
    get_contained(c: Context): LClass['contained']{
        let refs = this.get_referencedBy(c);
        for (let r of refs) { if (r && (r.aggregation || r.composition)) return true; }
        return false;
    }
    get_aggregated(c: Context): LClass['aggregated']{
        let refs = this.get_referencedBy(c);
        for (let r of refs) if (r&&r.aggregation) return true;
        return false;
    }
    get_composed(c: Context): LClass['composed']{
        let checkSelfComposition: boolean = false; // made it impossible in 2.0 t2m version
        if (checkSelfComposition){
            let refs = this.get_isComposedBy(c);
            // if it's composed by itself, i ignore it.
            return refs.filter((r)=>(r?.__raw||r as any).father === c.data.id).length > 1;
        }
        let refs = this.get_referencedBy(c);
        for (let r of refs) if (r&&r.composition) return true;
        return false;
    }
    get_isComposedBy(c: Context): LReference[]{
        let refs = this.get_referencedBy(c);
        let ret: LReference[] = [];
        for (let r of refs) if (r&&r.composition) ret.push(r);
        return ret;
    }
    get_isRootable(c: Context): LClass['rootable'] { return this.get_rootable(c); }
    protected get_rootable(c: Context): this["rootable"] {
        // console.log('isRootable', {rootable: c.data.rootable, instantiable:this.get_instantiable(c), composed:this.get_isComposed(c)})
        if (c.data.rootable !== undefined) return c.data.rootable;
        else return this.get_instantiable(c) && !this.get_isComposed(c);
    }
    protected set_rootable(val: this["rootable"], c: Context): boolean {
        if (c.data.rootable === val) return true;

        TRANSACTION(this.get_name(c)+'.rootable', ()=>{
            SetFieldAction.new(c.data, 'rootable', val);
        }, c.data.rootable, val);
        return true;
    }

    protected get_ownAttributes(context: Context): this['ownAttributes'] {
        return LAttribute.fromArr(context.data.attributes).filter((c: LAttribute)=>!!c);
    }
    protected get_ownReferences(context: Context): this['ownReferences'] {
        return LReference.fromArr(context.data.references).filter((c: LReference)=>!!c);
    }
    protected get_ownOperations(context: Context): this['ownOperations'] {
        return LOperation.fromArr(context.data.operations).filter((c: LOperation)=>!!c);
    }
    protected get_ownChildren(context: Context): this['ownChildren'] {
        return U.arrayMergeInPlace<any>(this.get_ownAttributes(context), this.get_ownReferences(context),
            this.get_ownOperations(context)).filter(c=>!!c);
    }



    public isSubClassOf(superClass?: LClass, returnIfSameClass: boolean = true): boolean { return this.cannotCall("isSubClassOf"); }
    public isSuperClassOf(subClass?: LClass, returnIfSameClass: boolean = true): boolean { return this.cannotCall("isSuperClassOf"); }
    protected get_isSubClassOf(c: Context): ((superClass?: LClass, returnIfSameClass?: boolean) => boolean) {
        return (superClass?: LClass, returnIfSameClass: boolean = true) => {
            superClass = LPointerTargetable.wrap(superClass);
            if (!superClass) return false;
            if (superClass.id === c.data.id) return returnIfSameClass;
            for (let subclass of this.get_extendsChain(c)) {
                if (subclass.id === superClass.id) return true;
            }
            return false;
        }
    }
    protected get_isSuperClassOf(c: Context): ((subClass?: LClass, returnIfSameClass?: boolean) => boolean) {
        return (subClass?: LClass, returnIfSameClass: boolean = true) => {
            if (!subClass) return false;
            if (subClass.id === c.data.id) return returnIfSameClass;
            return subClass.isSubClassOf(c.proxyObject, returnIfSameClass);
        }
    }

    protected get_inheritedAttributes(context: Context): this['inheritedAttributes'] {
        return this.get_extendsChain(context).flatMap((superClass) => superClass.ownAttributes);
    }
    protected get_inheritedReferences(context: Context): this['inheritedReferences'] {
        return this.get_extendsChain(context).flatMap((superClass) => superClass.ownReferences);
    }
    protected get_inheritedOperations(context: Context): this['inheritedOperations'] {
        return this.get_extendsChain(context).flatMap((superClass) => superClass.ownOperations);
    }
    protected get_inheritedChildren(context: Context): this['inheritedChildren'] {
        return U.arrayMergeInPlace<any>(this.get_inheritedAttributes(context), this.get_inheritedReferences(context),
            this.get_inheritedOperations(context));
    }

    protected get_allAttributes(context: Context): this['allAttributes'] {
        return U.arrayMergeInPlace<any>(this.get_ownAttributes(context), this.get_inheritedAttributes(context));
    }
    protected get_allReferences(context: Context): this['allReferences'] {
        return U.arrayMergeInPlace<any>(this.get_ownReferences(context), this.get_inheritedReferences(context));
    }
    protected get_allFeatures(context: Context): this['allFeatures'] {
        return U.arrayMergeInPlace<any>(this.get_allAttributes(context), this.get_allReferences(context));
    }
    protected get_allOperations(context: Context): this['allOperations'] {
        return U.arrayMergeInPlace<any>(this.get_ownOperations(context), this.get_inheritedOperations(context));
    }
    protected get_allChildren(context: Context): this['allChildren'] {
        return U.arrayMergeInPlace<any>(this.get_ownChildren(context), this.get_inheritedChildren(context));
    }

    protected generateEcoreJson_impl(c: Context, loopDetectionObj: Dictionary<Pointer, DModelElement> = {}, deep: boolean = true, crossRef: boolean = true): Json {
        if (loopDetectionObj[c.data.id]) return Log.exx('Cannot serialize in ecore, found loop', {loopDetectionObj, c});
        loopDetectionObj[c.data.id] = c.data;
        const json: GObject = {};
        const d = c.data;
        const l = c.proxyObject;
        const attributes = deep ? l.attributes.map(a => a.generateEcoreJson(loopDetectionObj, deep, crossRef)) : [];
        const references = deep ? l.references.map(a => a.generateEcoreJson(loopDetectionObj, deep, crossRef)) : [];
        const operations = deep ? l.operations.map(a => a.generateEcoreJson(loopDetectionObj, deep, crossRef)) : [];
        let features = deep ? U.arrayMergeInPlace(attributes, references) : [];
        let superClasses = l.extends.map( superclass => superclass.typeEcoreString);

        json[ECoreClass.xsitype] = 'ecore:EClass';
        json[ECoreClass.namee] = d.name;
        json[ECoreClass.interface] = U.toBoolString(d.interface, false);
        json[ECoreClass.abstract] = U.toBoolString(d.abstract, false);
        if (d.instanceClassName) json[ECoreClass.instanceTypeName] = d.instanceClassName;
        if (superClasses.length) json[ECoreClass.eSuperTypes] = superClasses.join(" ");
        // keep sub-elements last
        if (features.length) json[ECoreClass.eStructuralFeatures] = features;
        if (operations.length) json[ECoreClass.eOperations] = operations;
        return json;
    }


    public duplicate(deep: boolean = true): this {
        return this.cannotCall( ((this.constructor as typeof RuntimeAccessibleClass).cname || this.constructor.name) + "duplicate()"); }
    protected get_duplicate(context: Context): ((deep?: boolean) => LClass) {
        return (deep: boolean = false) => {
            let ret: LClass = null as any;
            TRANSACTION('duplicate '+this.get_name(context), () => {
                let le: LClass = context.proxyObject.father.addClass(context.data.name, context.data.interface, context.data.abstract, context.data.isPrimitive);
                let de: D = le.__raw as D;
                // de.hideExcessFeatures = context.data.hideExcessFeatures;
                let we: WClass = le as any;
                we.defaultValue = context.data.defaultValue;
                we.extends = context.data.extends;
                we.attributes = deep ? context.proxyObject.attributes.map(lchild => lchild.duplicate(deep).id) : context.data.attributes;
                we.references = deep ? context.proxyObject.references.map(lchild => lchild.duplicate(deep).id) : context.data.references;
                we.operations = deep ? context.proxyObject.operations.map(lchild => lchild.duplicate(deep).id) : context.data.operations;
                ret = le; // set ret = le only if the transaction is complete.
            });
            return ret; }
    }

    protected get_children_idlist(context: Context): Pointer<DAnnotation | DStructuralFeature | DOperation, 1, 'N'> {
        return [...super.get_children_idlist(context) as Pointer<DAnnotation | DStructuralFeature, 1, 'N'>,
            ...context.data.attributes,
            ...context.data.references,
            ...context.data.operations];
    }


    protected set_name(val: this["name"], context: Context): boolean {
        if (context.data.name === val) return true;
        super.set_name(val, context);
        SetRootFieldAction.new('ClassNameChanged.'+context.data.id, val, '', false); // it is pointer, but related to transient stuff, so don't need pointedBy's
        return true;
    }

    identityAttribute!: LAttribute | undefined;
    // The identity slot of instances of this class: the first attribute named "name"
    // (case-insensitive) of type EString, searching own AND transitively inherited
    // attributes (allAttributes = ownAttributes ++ inheritedAttributes over the
    // extendsChain) so subclasses inherit the identity slot from a superclass such as
    // namedElement. Cardinality is ignored here — the "as-declared" cardinality decision
    // applies downstream, not at detection. Own attributes come first, so a subclass's own
    // "name:EString" wins over an inherited one; if several still match (pathological), the
    // first in iteration order wins. Returns undefined when none match; the caller decides
    // the fallback (typically initialName).
    protected get_identityAttribute(context: Context): LAttribute | undefined {
        const attrs = this.get_allAttributes(context) || [];
        for (const attr of attrs) {
            if (attr && attr.name?.toLowerCase() === 'name' && attr.type?.name === 'EString') return attr;
        }
        return undefined;
    }

    partial!: boolean;
    __info_of__partial: Info = {type: 'boolean', txt:'A partial object have can add unlisted features as a shapeless (schemaless) object does,' +
            ' on top of a set of fixed listed features.'}
    protected set_partial(val: D["partial"], c: Context): boolean {
        val = U.fromBoolString(val);
        if (val === c.data.partial) return true;
        TRANSACTION(this.get_name(c)+'.partial', ()=>{
            SetFieldAction.new(c.data.id, "partial", val);
        }, c.data.partial, val)
        return true;
    }
    protected get_partial(context: Context): D["partial"] { return context.data.partial; }

    protected set_partialdefaultname(val: D["partialdefaultname"], c: Context): boolean {
        if (val === c.data.partialdefaultname) return true;
        TRANSACTION(this.get_name(c)+'.partialdefaultname', ()=>{
            SetFieldAction.new(c.data.id, "partialdefaultname", val, undefined, false);
        })
        return true;
    }
    protected get_partialdefaultname(context: Context): D["partialdefaultname"] { return context.data.partialdefaultname; }

    public addAttribute(name?: DAttribute["name"], type?: DAttribute["type"]): LAttribute { return this.cannotCall("addAttribute"); }
    protected get_addAttribute(context: Context): this["addAttribute"] {
        return (name?: DAttribute["name"], type?: DAttribute["type"]) => {
            if (m2CreateRefused(context.proxyObject as LModelElement, 'feature', name, 'LClass.addAttribute()')) return undefined as any;
            // Creation-time type inference: only when the caller passes a non-empty name
            // and NO explicit type. An explicit type (Ecore/XMI import, undo-reconcile,
            // examples, Jjodie) is forwarded untouched, and a missing name falls through
            // to DAttribute.new's EString seed unchanged.
            if (!type && name) {
                const inferred = inferAttributeType(name);
                if (inferred && inferred !== ShortAttribETypes.EString) {
                    const dtype = Selectors.getPrimitiveType(inferred);
                    if (dtype) type = LPointerTargetable.from(dtype).id as DAttribute["type"];
                }
            }
            return LPointerTargetable.fromD(DAttribute.new(name, type, context.data.id, true));
        };
    }

    public addReference(name?: DReference["name"], type?: DReference["type"]): LReference { return this.cannotCall("addReference"); }
    protected get_addReference(context: Context): this["addReference"] {
        return (name?: DReference["name"], type?: DReference["type"]) => {
            if (m2CreateRefused(context.proxyObject as LModelElement, 'feature', name, 'LClass.addReference()')) return undefined as any;
            return LPointerTargetable.fromD(DReference.new(name, type, context.data.id, true));
        };
    }

    public addOperation(name?: DOperation["name"], type?: DOperation["type"]): LOperation { return this.cannotCall("addOperation"); }
    protected get_addOperation(context: Context): this["addOperation"] {
        return (name?: DOperation["name"], type?: DOperation["type"]) => {
            if (m2CreateRefused(context.proxyObject as LModelElement, 'feature', name, 'LClass.addOperation()')) return undefined as any;
            return LPointerTargetable.fromD(DOperation.new(name, type, [], context.data.id, true));
        };
    }


    protected get_abstract(context: Context): this["abstract"] { return context.data.abstract; }
    protected set_abstract(val0: this["abstract"], c: Context): boolean {
        const data = c.data;
        let val = U.fromBoolString(val0);
        if (val === c.data.abstract) return true;
        if(val && data.instances.length > 0) {
            console.error( 'Cannot change the abstraction level since there are instances.', {val0, c});
            U.alert('e', 'Cannot change the abstraction level since there are instances.','');
        } else {
            TRANSACTION(this.get_name(c)+'.abstract', ()=>{
                SetFieldAction.new(data, 'abstract', val);
            }, c.data.abstract, val)
        }
        return true;
    }

    protected set_isPrimitive(val: this["isPrimitive"], c: Context): boolean {
        val = U.fromBoolString(val);
        if (val === c.data.isPrimitive) return true;
        TRANSACTION(this.get_name(c)+'.isPrimitive', ()=>{
            SetFieldAction.new(c. data, 'isPrimitive', val);
        })
        return true;
    }
    // get is in classifier with all other "type"s getter and setter

    protected get_interface(context: Context): this["interface"] { return context.data.interface; }
    protected set_interface(val: this["interface"], c: Context): boolean {
        val = U.fromBoolString(val);
        if (c.data.interface === val) return true;
        if (val && c.data.instances.length > 0) {
            U.alert('e', 'Class cannot become an interface since there are instances.', '');
        } else {
            TRANSACTION(this.get_name(c)+'.interface', ()=>{
                SetFieldAction.new(c.data, 'interface', val);
            }, c.data.interface, val)
        }
        return true;
    }

    allInstances!: LObject[];
    __info_of__allInstances: Info = {type: 'LObject[]', txt: "Instances in m1 of this class and of all subclasses."};
    protected get_allInstances(context: Context): this["instances"] {
        let sc = this.get_allSubClasses(context, true);
        return sc.flatMap( (c) => c.instances);
    }

    protected get_instances(context: Context): this["instances"] {
        return context.data.instances.map((pointer) => {
            return LPointerTargetable.from(pointer)
        });
    }
    protected set_instances(val: PackArr<this["instances"]>, c: Context): boolean {
        const list = Pointers.fromArr(val, true);
        const diff = Uarr.arrayDifference(list, c.data.instances);
        if (diff.added.length + diff.removed.length === 0) return true;
        TRANSACTION(this.get_name(c)+'.instances', ()=>{
            SetFieldAction.new(c.data, 'instances', list, "", true);
        })
        return true;
    }

    protected get_operations(context: Context): this["operations"] {
        return context.data.operations.map((pointer) => {
            return LPointerTargetable.from(pointer)
        }).filter(e=>!!e) as any;
    }
    protected set_operations(val: PackArr<this["operations"]>, context: Context): boolean {
        const list = Pointers.fromArr(val, true);
        const oldList = context.data.operations;
        const diff = U.arrayDifference(oldList, list);
        if (diff.added.length + diff.removed.length === 0) return true;
        TRANSACTION(this.get_name(context)+'.operations', ()=>{
            SetFieldAction.new(context.data, 'operations', list, "", true);
            for (let id of diff.added) {
                if (!id) continue;
                SetFieldAction.new(id, 'father', context.data.id, '', true);
                SetFieldAction.new(id, 'parent', context.data.id, '+=', true);
            }
            for (let id of diff.removed as Pointer<DModelElement>[]) {
                if (!id) continue;
                SetFieldAction.new(id, 'father', undefined, '', true);
                const parent = DPointerTargetable.from(id).parent;
                U.arrayRemoveAll(parent, context.data.id);
                SetFieldAction.new(id, 'parent', parent, '', true);
            }
        })
        return true;
    }

    protected get_features(context: Context): this["features"] {
        return context.data.features.map((pointer) => { return LPointerTargetable.from(pointer) });
    }
    protected set_features(val: PackArr<this["features"]>, context: Context): boolean {
        const list = Pointers.fromArr(val, true);
        const oldList = context.data.features;
        const diff = U.arrayDifference(oldList, list);
        if (diff.added.length + diff.removed.length === 0) return true;
        let le: this = null as any;
        TRANSACTION(this.get_name(context)+'.features', ()=>{
            SetFieldAction.new(context.data, 'features', list, "", true);
            for (let id of diff.added) {
                if (!id) continue;
                SetFieldAction.new(id, 'father', context.data.id, '', true);
                SetFieldAction.new(id, 'parent', context.data.id, '+=', true);
            }
            for (let id of diff.removed as Pointer<DModelElement>[]) {
                if (!id) continue;
                SetFieldAction.new(id, 'father', undefined, '', true);
                const parent = DPointerTargetable.from(id).parent;
                U.arrayRemoveAll(parent, context.data.id);
                SetFieldAction.new(id, 'parent', parent, '', true);
            }
        })
        return true;
    }

    protected get_references(context: Context): this["references"] {
        return context.data.references.map((pointer) => {
            return LPointerTargetable.from(pointer)
        }).filter(e=>!!e) as any;
    }
    protected set_references(val: PackArr<this["references"]>, context: Context): boolean {
        const list = Pointers.fromArr(val, true);
        const oldList = context.data.references;
        const diff = U.arrayDifference(oldList, list);
        if (diff.added.length + diff.removed.length === 0) return true;
        TRANSACTION(this.get_name(context)+'.references', ()=>{
            SetFieldAction.new(context.data, 'references', list, "", true);
            for (let id of diff.added) {
                if (!id) continue;
                SetFieldAction.new(id, 'father', context.data.id, '', true);
                SetFieldAction.new(id, 'parent', context.data.id, '+=', true);
            }
            for (let id of diff.removed as Pointer<DModelElement>[]) {
                if (!id) continue;
                SetFieldAction.new(id, 'father', undefined, '', true);
                const parent = DPointerTargetable.from(id).parent;
                U.arrayRemoveAll(parent, context.data.id);
                SetFieldAction.new(id, 'parent', parent, '', true);
            }
        })
        return true;
    }

    protected get_attributes(context: Context): this["attributes"] {
        return context.data.attributes.map((pointer) => {
            return LPointerTargetable.from(pointer)
        }).filter(e=>!!e) as any[];
    }
    protected set_attributes(val: PackArr<this["attributes"]>, context: Context): boolean {
        const list = Pointers.fromArr(val, true);
        const oldList = context.data.attributes;
        const diff = U.arrayDifference(oldList, list);
        if (diff.added.length + diff.removed.length === 0) return true;
        TRANSACTION(this.get_name(context)+'.attributes', ()=>{
            SetFieldAction.new(context.data, 'attributes', list, "", true);
            for (let id of diff.added) {
                if (!id) continue;
                SetFieldAction.new(id, 'father', context.data.id, '', true);
                SetFieldAction.new(id, 'parent', context.data.id, '+=', true);
            }
            for (let id of diff.removed as Pointer<DModelElement>[]) {
                if (!id) continue;
                SetFieldAction.new(id, 'father', undefined, '', true);
                const parent = DPointerTargetable.from(id).parent;
                U.arrayRemoveAll(parent, context.data.id);
                SetFieldAction.new(id, 'parent', parent, '', true);
            }
        })
        return true;
    }

    public get_referencedBy(c: Context): this["referencedBy"] {
        let keystr: string;
        if (c.data.className === 'DClass'){ keystr = '.type'; }
        // @ts-ignore
        else if (c.data.className === 'DObject'){ return LObject.singleton.get_referencedBy(c); }
        // else if (c.data.className === 'DObject'){ keystr = '.values'; } nope, model also have .values+=
        // and lvalues might be under either ".values" | ".values+=" | ".values.0" (in rightbar)
        else return [];

        let ptrs = c.data.pointedBy.map(e=> {
            /*
            if (c.data.className === 'DObject'){
                let parent = this.get_father(c);
                return parent.className === 'DValue' ? [parent] : [];
            }*/
            let index = e.source.lastIndexOf(keystr);
            if (index !== (e.source.length - keystr.length)) return null;
            return e.source.substring('idlookup.'.length, index);

        }).filter(e=>!!e);

        return LPointerTargetable.fromArr(ptrs);
        // return context.data.referencedBy.map((pointer) => LPointerTargetable.from(pointer) );
    }
    protected set_referencedBy(val: PackArr<this["referencedBy"]>, context: Context): boolean {
        return this.cannotSet('referencedBy', 'is automatically updated through pointedBy');
        /*if (!val) val = [];
        else if (!Array.isArray(val)) val = [val];
        const list = Pointers.fromArr(val, true);
        SetFieldAction.new(context.data, 'referencedBy', list, "", true);
        return true;*/
    }

    protected get_extends(context: Context): this["extends"] {
        return context.data.extends.map((pointer) => {
            return LPointerTargetable.from(pointer)
        });
    }
    protected set_extends(val: PackArr<this["extends"]>, c: Context): boolean {
        if (!val) return true;
        if (!Array.isArray(val)) val = [val];
        let list = Pointers.fromArr(val, true);
        let diff = Uarr.arrayDifference(c.data.extends, list);
        let invalid: GObject[] = [];
        let invalidPtrs: Pointer[] = [];
        if (diff.added.length + diff.removed.length === 0) return true;
        for (let ptr of diff.added){
            let reason: GObject = {ptr};
            if (this.get_canExtend(c)(ptr as any, reason as any)) continue;
            invalid.push(reason);
            invalidPtrs.push(ptr);
        }
        if (invalid.length) {
            Log.ww('tried to add invalid extends, they were ignored:', invalid);
            // invalidPtrs, not invalid: `invalid` holds the reason objects, so filtering on it never removed a
            // pointer, and a write that also added a valid class or removed one kept the refused pointer (step B).
            list = list.filter(e=>!invalidPtrs.includes(e));
        }
        if (diff.removed.length === 0 && diff.added.length === invalid.length) return true;

        TRANSACTION(this.get_name(c)+'.extends', ()=>{
            // adapt instances
            this._fixExtendInstances(c, list);
            // finalize
            SetFieldAction.new(c.data, 'extends', list, "", true);
        }, undefined, ('+'+diff.added.length+', -'+diff.removed.length))
        return true;
    }

    private _canExtend(c: Context, superclass0: LClass | DClass | Pointer<DClass>, output: {reason: string, allTargetSuperClasses: LClass[]} = {reason: '', allTargetSuperClasses: []}): boolean {
        // console.log('_canExtends', {c, superclass0, output});
        if (!output) output = {allTargetSuperClasses:[]} as any;
        let superclass: LClass = superclass0 && LPointerTargetable.wrap(superclass0) as any;
        let dsuperclass = superclass?.__raw;
        if (!superclass) { output.reason = 'Invalid extend target: ' + superclass; return false; }
        // Enum step B (R-EDGE-2): only a class can be a supertype. Checked before `superclass.superclasses` below,
        // which an enum or a package does not have (the read died on `.map`). Rule in model/classifierKindRules.ts.
        if (!isClassKind(dsuperclass?.className)) { output.reason = 'Only a class can be a supertype, not a ' + (dsuperclass?.className || 'missing element') + '.'; return false; }
        let sealed = superclass.sealed || [];
        if (sealed.length) {
            let inSealed = false;
            for (let allowed of sealed) if (allowed && allowed.isSubClassOf(c.proxyObject)) { inSealed = true; break; }
            if (!inSealed) {
                output.reason = 'sealed on attempted superclass';
                return false;
            }
        }
        if (superclass.final) {
            output.reason = 'final on attempted superclass';
            return false;
        }
        const thiss: LClass = c.proxyObject;
        if (dsuperclass.id === thiss.id) { output.reason = 'Classes cannot extend themselves.'; return false; }
        // todo: se diversi proxy dello stesso oggetto sono considerati diversi questo fallisce, in tal caso fai thiss.extends.map( l => l.id).indexof(superclass.id)
        if (thiss.extends.map(sc=>sc.id).indexOf(dsuperclass.id) >= 0) { output.reason = 'Target class is already directly extended.'; return false; }
        output.allTargetSuperClasses = superclass.superclasses;
        if (thiss.superclasses.map(sc=> sc.id).indexOf(dsuperclass.id) >= 0) { output.reason = 'Target class is already indirectly extended.'; return false; }
        if (output.allTargetSuperClasses.map(sc=>sc.id).indexOf(thiss.id) >= 0) { output.reason = 'Cannot set this extend, it would cause a inheritance loop.'; return false; }
        if (thiss.interface && !superclass.interface) { output.reason = 'An interface cannot extend a class.'; return false; }
        // ora verifico se causa delle violazioni di override (attibuti omonimi string e boolean non possono overridarsi)
        let i: number;
        let j: number;
        let children: LOperation[] =  thiss.operations; //[...thiss.getBasicOperations()];
        let superchildren: LOperation[] = superclass.operations; //[...superclass.getBasicOperations()];
        for (i = 0; i < children.length; i++) {
            let op: LOperation = children[i];
            for (j = 0; j < superchildren.length; j++){
                let superchild: LOperation = superchildren[j];
                if (op.name !== superchild.name) continue;
                if (op._canOverride(superchild) || op._canPolymorph(superchild)) continue;
                output.reason = 'Marked homonymous operations cannot override nor polymorph each others.';
                setTimeout( () => {
                    op._mark(true, superchild, 'override'); //  mark op && superchildren
                    setTimeout( () => { op._mark(false, superchild, 'override'); }, 3000); // unmark
                }, 1);
                return false;
            }
        }
        return true; }

    private _isExtending(context: Context, superclass: LClass, orEqual: boolean = true): boolean {
        if (!superclass) return false;
        return this.get_superclasses(context, orEqual).includes(superclass); }


    // adapt m1 instances after updating the extends in m2.
    private _fixExtendInstances(c: Context, neww: Pointer<DClass>[]): void{
        for (let thiss of this.get_allSubClasses(c, true)) {
            let ptrs = neww;
            //put everything below in the loop, and replace this.get_something(c) with subclass.something
            let c2 = new LogicContext(thiss, thiss.__raw) as Context;
            let idmap: Dictionary<Pointer, LClass> = {};
            let newDeepExtends: Pointer<DClass>[] = this.get_superclasses(c2, true, ptrs).map(e=> {let id = e.id; idmap[id] = e; return id; });
            let oldDeepExtends: Pointer<DClass>[] = this.get_superclasses(c2, true).map(e=> {let id = e.id; if(!idmap[id]) idmap[id] = e; return id; });
            let deepDiff = U.arrayDifference(oldDeepExtends, newDeepExtends);
            let deepAdded = deepDiff.added.filter(e=>!!e);
            let deepRemoved = deepDiff.removed.filter(e=>!!e);
            let deepFeatureAdded = deepAdded.map(ptr=>[idmap[ptr].attributes, idmap[ptr].references]).flat(2);
            let deepFeatureRemoved = deepRemoved.map(ptr=>[idmap[ptr].attributes, idmap[ptr].references]).flat(2);
            let deepFeatureAddedID = deepFeatureAdded.map(l=>l.id);
            let deepFeatureRemovedID = deepFeatureRemoved.map(l=>l.id);

            for (let o of c2.proxyObject.instances) {
                if (!o) continue;
                let allChildren: (LValue | LAnnotation)[] = o.allChildren;
                let allChildTypesId: (Pointer<DAttribute> | Pointer<DReference> | undefined)[] = allChildren.map(c=>((c as LValue)?.instanceof?.id));
                for (let added of deepFeatureAddedID) {
                    if (allChildTypesId.includes(added)) continue;
                    o.addValue(undefined, added, [], true);
                }
                for (let removed of deepFeatureRemovedID) {
                    let i = allChildTypesId.indexOf(removed);
                    if (i === -1) continue;
                    let lval: LValue = allChildren[i] as LValue;
                    if (!lval.isMirage) continue;
                    lval.delete();
                }
            }
        }
    }
    addExtend(val: Pack<this["extends"]>): void { this.cannotCall('addExtend'); }
    get_addExtend(context: Context): this['addExtend'] {
        return ((val: Pack<this["extends"]>)=>this.impl_addExtend(context, val as any));
    }

    impl_addExtend(c: Context, val: PackArr<this["extends"]>): void {
        if (!val) val = [];
        else if (!Array.isArray(val)) val = [val];
        if (!val.length) return;
        const list = Pointers.fromArr(val, true);
        let ptrs: Pointer<DClass>[] = list.filter(e=>!!e && !c.data.extends.includes(e)) as Pointer<DClass>[];

        // console.log('addExtend', {n:this.get_name(c), ptrs, val});
        let out0 = {reason: '', allTargetSuperClasses: []};
        let outArr: {reason: string, allTargetSuperClasses: LClass[]}[] = ptrs.map(p=>({...out0}));


        ptrs = ptrs.filter((ptr, i) => this._canExtend(c, ptr, outArr[i]));
        for (let i = 0; i < outArr.length; i++) {
            let out = outArr[i];
            Log.w(!!out.reason, "cannot add extend " + this.get_name(c) + " -> " + (L.fromPointer(ptrs[i]) as LClass)?.name + ".\n reason: " + out.reason);
        }

        if (!ptrs.length) {
            return;
        }
        // ptrs = [...c.data.extends, ...ptrs];
        // todo: extendedby? or make it derived from pointedby

        TRANSACTION(this.get_name(c)+'.extends+=', ()=>{
            // adapt instances
            this._fixExtendInstances(c, ptrs);
            // finalize
            for (let ptr of ptrs) SetFieldAction.new(c.data, 'extends', ptr, '+=', true);
        }, undefined, ptrs.length)
    }

    removeExtends(superclass: LClass): void { return this.cannotCall('removeExtends'); }
    unsetExtends(superclass: LClass): void { return this.cannotCall('unsetExtends'); }
    get_removeExtend(c: Context): (superclass: LClass)=>void { return this.get_unsetExtends(c); }
    get_unsetExtends(c: Context): (superclass: LClass)=>void {
        return (superclass: LClass)=>{
            superclass = LPointerTargetable.wrap(superclass) as any;
            if (!superclass) return;
            // console.log('UnsetExtend:', c, superclass);
            // todo: when Object is loaded in m3, set him there for easy access.
            //  if (superclass.id === LClass.genericObjectid) { Log.w(true, 'Cannot un-extend "Object"'); return; }
            const thiss: LClass = c.proxyObject;
            let superclassid = superclass.id;
            let extendsarr = c.data.extends;
            let index: number = extendsarr.indexOf(superclassid);
            if (index < 0) return;
            // let extendedby = superclass.__raw.extendedBy;
            TRANSACTION(this.get_name(c)+'.extends-=', ()=>{
                // @ts-ignore
                SetFieldAction.new(thiss, 'extends', superclass.id, '-=', true);
                // @ts-ignore
                // SetFieldAction.new(superclass, 'extendedBy', thiss.id, '-=', true);
            }, undefined, superclass.fullname)
            // todo: update instances for (i = 0; i < thiss.instances.length; i++) { thiss.instances[i].unsetExtends(superclass); }
            // todo: check violations
            // const extendedby: LClass[] = [thiss, ...thiss.allSubClasses];
            // for (i = 0; i < extendedby.length; i++) { extendedby[i].checkViolations(true); }
        }
    }

    protected remove_extends(val: Pack1<this["extends"]>, c: Context): void {
        let list = Pointers.fromArr(val, true);
        const finalVal = Uarr.arraySubtract(c.data.extends, list, false);
        if (finalVal.length === c.data.extends.length) return;
        TRANSACTION(this.get_name(c)+'.extends-=', ()=>{
            SetFieldAction.new(c.data, 'extends', finalVal, '', true);
        }, undefined, c.data.extends.length - finalVal.length)
    }

    protected get_extendedBy(c: Context): this["extendedBy"] {
        let ret: LClass[] = [];
        // to find triangles:
        // let e0 = this;
        // let e1Map = Dictionary.from(e0.extends)
        // for each(let e1 of newextends) for each (let e2 of e1.extends) if (e1Map[e2.id]) e0, e1, e2 are forming a loop, e2 can be removed
        for (let pby of c.data.pointedBy){
            if (!U.endsWith(pby.source, "extends")) continue;
            let arr = pby.source.split('.');
            if (arr.length === 3 && arr[0] === 'idlookup') {
                let l = L.from(arr[1]) as LClass;
                if (l) ret.push(l);
            }
        }
        return ret;

        /*return c.data.extendedBy.map((pointer) => {
            return LPointerTargetable.from(pointer)
        });*/
    }
    protected set_extendedBy(val: PackArr<this["extendedBy"]>, c: Context): boolean {
        return this.cannotSet('extendedBy');
        /*
        if (!val) val = [];
        else if (!Array.isArray(val)) val = [val];
        const list = Pointers.fromArr(val, true);
        TRANSACTION(this.get_name(c)+'.extendedBy', ()=>{
            SetFieldAction.new(c.data, 'extendedBy', ptrs, "", true);
        })
        return true;*/
    }

    protected get_implements(context: Context): this["implements"] { return context.data.implements; }
    protected set_implements(val: this["implements"], c: Context): boolean {
        TRANSACTION(this.get_name(c)+'.implements', ()=>{
            SetFieldAction.new(c.data, 'implements', val, "", true);
        })
        return true;
    }

    protected get_implementedBy(context: Context): this["implementedBy"] { return context.data.implementedBy; }
    protected set_implementedBy(val: this["implementedBy"], c: Context): boolean {
        TRANSACTION(this.get_name(c)+'.implementedBy', ()=>{
            SetFieldAction.new(c.data, 'implementedBy', val, "", true);
        })
        return true;
    }


    public canExtend(superclass: LClass | DClass | Pointer<DClass>, output: {reason: string, allTargetSuperClasses: LClass[]} = {reason: '', allTargetSuperClasses: []}): boolean {
        this.cannotCall("canExtend"); return false;
    }

    private get_canExtend(context: Context): (superclass: LClass | DClass | Pointer<DClass>, output: {reason: string, allTargetSuperClasses: LClass[]}) => boolean {
        return (superclass: LClass | DClass | Pointer<DClass>, output: {reason: string, allTargetSuperClasses: LClass[]} =
            {reason: '', allTargetSuperClasses: []}) => this._canExtend(context, superclass, output);
    }

    public isExtending(superclass: Pack1<LClass>, directly: boolean = false): boolean { return this.cannotCall("isExtending"); }
    public isSubclassOf(superclass: Pack1<LClass>, directly: boolean = false): boolean { return this.cannotCall("isSubclassOf"); }
    __info_of__isSubclassOf: Info = {type: "(superclass: Pointer | LClass, directly: boolean = false) => boolean", txt: "Alias for isExtending"};
    __info_of__isExtending: Info = {type: "(superclass: Pointer | LClass, directly: boolean = false) => boolean",
        txt:<div>Tells if "this" is a subclass of the "superclass" parameter.
            <br/>- If "directly" is set to true, it will only include direct subclassing as in "class A extends C" not considering chains.
            <br/>    If "directly" is set to true: "class A extends B" & "Class B extends C". In that case A.isExtending(C, true) will return false.</div>};

    private get_isSubclassOf(c: Context, plusThis: boolean = true): this["isExtending"] { return this.get_isExtending(c, plusThis); }
    private get_isExtending(c: Context, plusThis: boolean = true): this["isExtending"] {
        return (superclass: Pack1<LClass>, directly: boolean = false): boolean => {
            let ptr = Pointers.from(superclass);
            if (directly) return c.data.extends.includes(ptr);
            return this.get_superclasses(c, plusThis).map(classe=>classe.id).includes(ptr);
        }
    }

    private get_allSubClasses(c: Context, plusThis: boolean = false): LClass[] {return this.get_subclasses(c, true); }
    private get_allSuperClasses(c: Context, plusThis: boolean = false, initialExtends?: Pointer<DClass>[]): LClass[] {return this.get_superclasses(c, true, initialExtends); }
    private get_allSubclasses(c: Context, plusThis: boolean = false): LClass[] {return this.get_subclasses(c, true); }
    private get_allSuperclasses(c: Context, plusThis: boolean = false, initialExtends?: Pointer<DClass>[]): LClass[] {return this.get_superclasses(c, true, initialExtends); }
    __info_of__allSubclasses: Info = {type: 'Class[]', txt:'Same as this.subclasses, plus the current class.'}
    __info_of__allSuperclasses: Info = {type: 'Class[]', txt:'Same as this.superclasses, plus the current class.'}

    private get_subclasses(c: Context, plusThis: boolean = false): LClass[] {
        const visited: Dictionary<Pointer, LClass> = {};
        let queue: LClass[] = this.get_extendedBy(c);
        if (plusThis) queue.push(c.proxyObject);
        const ret: LClass[] = [];
        for (let i = 0; i < queue.length; i++) {
            let elem: LClass = queue[i];
            if (visited[elem.id]) continue;
            visited[elem.id] = elem;
            ret.push(elem);
            queue.push(...elem.extendedBy);
        }
        return ret;
    }
    private get_superclasses(c: Context, plusThis: boolean = false, initialExtends?: Pointer<DClass>[]): LClass[] {
        const visited: Dictionary<Pointer, LClass> = {};
        // Defensive filter 2026-05-13 (Bug G Opzione B): rimuove entry undefined dalla queue iniziale
        // per simmetria con il filtering già applicato a initialExtends sopra. Difende da regressioni
        // future che potrebbero rigenerare extends=[''] (cf. data.ts:758 Opzione A che risolve la
        // root cause attuale). Riferimento:
        // docs/discovery/2026-05-13_microdiscovery_bug_g_childrennames.md.
        let queue: LClass[] = (initialExtends ? (L.fromArr(initialExtends) as LClass[]).filter((e)=>!!e) : this.get_extends(c).filter((e)=>!!e));
        if (plusThis) queue.push(c.proxyObject);

        const ret: LClass[] = [];
        for (let i = 0; i < queue.length; i++) {
            let elem: LClass = queue[i];
            if (visited[elem.id]) continue;
            visited[elem.id] = elem;
            ret.push(elem);
            queue.push(...elem.extends);
        }
        return ret;
    }

    allExtends!: this['extendsChain'];
    get_allExtends(c:Context): this['extendsChain']{ return this.get_superclasses(c); }
    private get_extendsChain(c: Context): this['extendsChain'] { return this.get_superclasses(c); }

    public instance(): DObject { return this.cannotCall('instance'); }
    /*private get_instance_old(context: Context): () => DObject {
        return () => {
            const dClass: DClass = context.data;
            const lClass: LClass = LClass.from(dClass);
            const dObject = DObject.new(lClass.name.toLowerCase());
            CreateElementAction.new(dObject);
            BEGIN()
            SetFieldAction.new(dObject, 'instanceof', dClass.id, '', true);
            SetFieldAction.new(dClass, 'instances', dObject.id, '+=', true);

            let father: LClass|undefined = lClass;
            while(father) {
                for(let dFeature of [...father.attributes, ...father.references]) {
                    const dValue = DValue.new(dFeature.name); dValue.value = [U.initializeValue(dFeature.type)];
                    CreateElementAction.new(dValue);

                    SetFieldAction.new(dValue, 'father', dObject.id, '', true);
                    SetFieldAction.new(dValue, 'instanceof', dFeature.id, '', true);
                    SetFieldAction.new(dFeature, 'instances', dValue.id, '+=', true);
                    SetFieldAction.new(dObject, 'features', dValue.id, '+=', true);

                }
                father = (father.extends.length > 0) ? father.extends[0] : undefined;
            }
            END()
            return dObject;
        };
    }*/

}
RuntimeAccessibleClass.set_extend(DClassifier, DClass);
RuntimeAccessibleClass.set_extend(LClassifier, LClass);
@RuntimeAccessible('DDataType')
export class DDataType extends DModelElement { // extends DClassifier
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    // static singleton: LDataType;
    // static logic: typeof LDataType;
    // static structure: typeof DDataType;

    // inherit redefine
    // instanceClass: EJavaClass // ?
    // isInstance(object: EJavaObject): boolean; ?
    // getClassifierID(): number;
    id!: Pointer<DDataType, 1, 1, LDataType>;
    instanceClassName!: string;
    parent: Pointer<DPackage, 0, 'N', LPackage> = [];
    father!: Pointer<DPackage, 1, 1, LPackage>;
    annotations: Pointer<DAnnotation, 0, 'N', LAnnotation> = [];
    name!: string;
    defaultValue!: Pointer<DObject, 1, 1, LObject>[] | string[];
    // personal
    serializable: boolean = true;
    // usedBy: Pointer<DAttribute, 0, 'N', LAttribute> = [];


    public static new(name?: DNamedElement["name"], father?: Pointer, persist: boolean = true): DDataType {
        if (!name) name = this.defaultname("datatype_", father);
        return new Constructors(new DDataType('dwc'), father, persist, undefined).DPointerTargetable().DModelElement().DNamedElement(name).DClassifier().DDataType().end();
    }
}

@Abstract
@RuntimeAccessible('LDataType')
export class LDataType<Context extends LogicContext<DDataType> = any, C extends Context = Context> extends LClassifier { // extends DClassifier
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    public __raw!: DDataType;
    id!: Pointer<DDataType, 1, 1, LDataType>;
    // static singleton: LDataType;
    // static logic: typeof LDataType;
    // static structure: typeof DDataType;

    // inherit redefine
    // instanceClass: EJavaClass // ?
    // isInstance(object: EJavaObject): boolean; ?
    // getClassifierID(): number;
    instanceClassName!: string;
    parent!: LPackage[];
    father!: LPackage;
    annotations!: LAnnotation[];
    name!: string;
    namespace!: string;
    defaultValue!: LObject[] | string[];
    isPrimitive!: false;
    isClass!: false;
    isEnum!: true;
    // personal
    serializable!: boolean;


    protected get_serializable(context: Context): this["serializable"] { return context.data.serializable; }
    protected set_serializable(val: this["serializable"], c: Context): boolean {
        val = U.fromBoolString(val);
        if (val === c.data.serializable) return true;
        TRANSACTION(this.get_name(c)+'.serializable', ()=>{
            SetFieldAction.new(c.data, 'serializable', val);
        }, c.data.serializable, val)
        return true;
    }

    // Enum step B (R-EDGE-2): a data type has no supertypes. Without this setter the proxy fell to
    // `_defaultSetter` and wrote any `extends` raw (the S5b shape). A write that adds a pointer is refused; one that
    // only removes passes, through the same pointer-flagged SetFieldAction `_defaultSetter` issued, so the
    // back-links move with it: `Dummy.dclass` and the canvas unlink repair a saved S5b this way
    // (docs/discovery/discovery_2026-09-27_enum_step_b.md §3.6). Inherited by LEnumerator.
    protected set_extends(val: any, c: Context): boolean {
        let next: Pointer[] = Pointers.fromArr(val, true);
        let prev: Pointer[] = (c.data as GObject).extends || [];
        if (!isDataTypeExtendsWriteAllowed(prev, next)) {
            Log.ww('Cannot add a supertype to '+this.get_name(c)+': only a class can extend a class.', {prev, next});
            return true;
        }
        if (next.length === prev.length && next.every((p, i) => p === prev[i])) return true;
        TRANSACTION(this.get_name(c)+'.extends', ()=>{
            SetFieldAction.new(c.data as any, 'extends' as any, next, '', true);
        }, undefined, '-'+(prev.length - next.length));
        return true;
    }

}

RuntimeAccessibleClass.set_extend(DClassifier, DDataType);
RuntimeAccessibleClass.set_extend(LClassifier, LDataType);


@Instantiable // DValue
@Leaf
@RuntimeAccessible('DReference')
export class DReference extends DModelElement { // DStructuralFeature
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    // static singleton: LReference;
    // static logic: typeof LReference;
    // static structure: typeof DReference;


    // inherit redefine
    id!: Pointer<DReference, 1, 1, LReference>;
    annotations: Pointer<DAnnotation, 0, 'N', LAnnotation> = [];
    name!: string;
    type!: Pointer<DClass, 1, 1, LClass>;
    ordered: boolean = true;
    unique: boolean = true;
    lowerBound: number = 0;
    upperBound: number = 1;
    many!: boolean;
    required!: boolean;
    changeable: boolean = true;
    volatile: boolean = false;
    transient: boolean = false;
    unsettable: boolean = false;
    defaultValueLiteral: string = '';
    parent: Pointer<DClass, 0, 'N', LClass> = [];
    father!: Pointer<DClass, 1, 1, LClass>;
    instances: Pointer<DValue, 0, 'N', LValue> = [];
    defaultValue!: Pointer<DObject, 1, 1, LObject>[];
    allowCrossReference!:boolean;
    public derived: boolean = false;
    /*protected */derived_read?: string;
    /*protected */derived_write?: string;

    // personal
    rootable?:boolean;
    composition: boolean = false;
    aggregation: boolean = false; // exist in uml but not in ecore
    // #225: M2 editor presentation flag — when true the reference is not drawn as an arrow but as a
    // ghost-target chip inside the source class. Absent/false = the classic arrow.
    hideRelation?: boolean;
    container: boolean = false;
    opposite?: Pointer<DReference>;
    target: Pointer<DClass, 0, 'N', LClass> = [];
    edges: Pointer<DEdge, 0, 'N', LEdge> = [];

    public static new(name?: DReference["name"], type?: DReference["type"], father?: DReference["father"], persist: boolean = true): DReference {
        if (!type) type = father // default type is self-reference
        if (!name) name = this.defaultname("ref_", father);
        return new Constructors(new DReference('dwc'), father, persist, undefined).DPointerTargetable().DModelElement()
            .DNamedElement(name).DTypedElement(type).DStructuralFeature().DReference().end();
    }

    static new2(setter: Partial<ObjectWithoutPointers<DReference>>, father: DReference["father"], type?: DReference["type"], name?: DReference["name"]): DReference {
        if (!name) name = this.defaultname((name || "ref_"), father);
        return new Constructors(new DReference('dwc'), father, true, undefined).DPointerTargetable().DModelElement()
            .DNamedElement(name).DTypedElement(type).DStructuralFeature().DReference()
            .end((d) => { Object.assign(d, setter); });
    }

    static new3(a: Partial<ReferencePointers>, callback: undefined | ((d: DReference, c: Constructors) => void), persist: boolean = true): DReference {
        if (!a.name) a.name = this.defaultname("ref_", a.father);
        return new Constructors(new DReference('dwc'), a.father, persist, undefined, a.id).DPointerTargetable().DModelElement()
            .DPointerTargetable().DModelElement().DNamedElement(a.name)
            .DTypedElement(a.type).DStructuralFeature().DReference()
            .end(callback);
    }

}

@Instantiable // LValue
@Leaf
@RuntimeAccessible('LReference')
export class LReference<Context extends LogicContext<DReference> = any, C extends Context = Context, D extends DReference = DReference>  extends LStructuralFeature {
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    public __raw!: DReference;
    id!: Pointer<DReference, 1, 1, LReference>;
    // static singleton: LReference;
    // static logic: typeof LReference;
    // static structure: typeof DReference;

    // inherit redefine
    annotations!: LAnnotation[];
    name!: string;
    namespace!: string;
    type!: LClass;
    __info_of__type: Info = {type: "boolean", txt: "The type which the values must conform tp."}
    ordered!: boolean;
    __info_of__ordered: Info = {type: "boolean", txt: "Defines if the values are kept in a sorted fashion."}
    unique!: boolean;
    __info_of__unique: Info = {type: "boolean", txt: "The type which the values allow duplicates."}
    lowerBound!: number;
    __info_of__lowerBound: Info = {type: "boolean", txt: "The minimum number of values expected to have."}
    upperBound!: number;
    __info_of__upperBound: Info = {type: "boolean", txt: "The maximum number of values expected to have."}
    many!: boolean;
    __info_of__many: Info = {type: "boolean", txt: "A derived attribute, equivalent to data.upperBound !== 0."}
    required!: boolean;
    __info_of__required: Info = {type: "boolean", txt: "A derived attribute, equivalent to data.lowerBound > 0."}
    changeable!: boolean;
    __info_of__changeable: Info = {type: "boolean", txt: "If after the initial setup, the value is allowed to change. similar to \"const\" in many languages. The behaviour is not yet supported by jjodel, consider \"readonly\" instead."}
    volatile!: boolean;
    __info_of__volatile: Info = {type: "boolean", txt: "This feature is meant to be not stored in memory. It be missing in code generations and runtime executions, but will produce a getter and setter. Similar to a \"derived\", but it is not able to cache the value in memory."}

    __info_of__treadVolatileTodo: Info = {type: "boolean", txt: "Indicates the value can be modified in a multi-threading scenario, and the compiler needs to avoid some optimizations to ensure different threads don't have unsynchronized cached copies."}
    transient!: boolean;
    __info_of__transient: Info = {type: "boolean", txt: "A transient feature is not persistently stored. His value can be lost between sessions."}
    unsettable!: boolean;
    __info_of__unsettable: Info = {type: "boolean", txt: "Not supported yet by jjodel, it is kept for compatibility with ecore. This is ecore's description."+
            "An unsettable feature explicitly models the state of being set verses being unset and so provides a direct implementation for the reflective eIsSet." +
            " It is only applicable single-valued features. One effect of this setting is that, in addition to generating the methods getXyz and setXyz (if the feature is changeable), a reflective generator will generate the methods isSetXyz and unsetXyz."}

    allowCrossReference!:boolean;
    public derived!: boolean;
    __info_of__derived: Info = {type: "boolean", txt: "A derived feature has is value computed by an expression on other values. This is not yet supported by jjodel."}

    /*protected */derived_read?: string;
    /*protected */derived_write?: string;

    get_many(c: Context): boolean{ return this.get_upperBound(c) !== 0; }
    get_required(c: Context): boolean{ return this.get_lowerBound(c) > 0; }


    protected get_isContainment(c: Context): LReference["containment"] { return this.get_containment(c); }
    protected get_isComposition(c: Context): LReference["composition"] { return this.get_composition(c); }
    protected get_isAggregation(c: Context): boolean { return this.get_aggregation(c); }

    protected set_isContainment(v: boolean, c: Context): boolean { return this.set_containment(v, c); }
    protected set_isComposition(v: boolean, c: Context): boolean { return this.set_composition(v, c); }
    protected set_isAggregation(v: boolean, c: Context): boolean { return this.set_aggregation(v, c); }



    defaultValueLiteral!: string;
    parent!: LClass[];
    father!: LClass;
    instances!: LValue[];
    defaultValue!: LObject[];

    // personal
    composition!: boolean; // aggregation || containment
    __info_of__composition: Info = {type: "boolean", txt: "A composed value is either an aggregation or a containment.\n In jjodel when a feature is a composition, the contained objects have their parents mapped to the containing features."}
    aggregation!: boolean;
    hideRelation!: boolean;
    __info_of__hideRelation: Info = {type: "boolean", txt: "When true the reference is not drawn as an arrow in the metamodel editor: it is shown inside the source class like a cross-reference."}
    containment!: boolean;
    container!: boolean;
    __info_of__container: Info = {type: 'boolean', txt: "A reference is a container if it has an opposite that is a containment."};

    rootable?:boolean;
    __info_of__rootable: Info = {type:"boolean | undefined",
        txt: "if missing, only classes not contained, not abstract and not interface can be a model root." +
            "\nWhen read it tells you if the object is rootable by those criteria. If set, the criteria are overriden by your choice."};
    __info_of__containment: Info = {type:"boolean",
        txt: "Defines a \"part of\" relationship where the target cannot exist without the source. Building -> Room \"A Room cannot exist without a Building\"." +
            "Containment implies composition.\n"};
    __info_of__aggregation: Info = {type:"boolean",
        txt: "Defines a \"part of\" relationship where the target can exist without the source. Building -> Student \"A Student can exist outside a Building\"." +
            "Aggregation implies composition. "};
    opposite?: LReference;
    __info_of__opposite: Info = {type:"boolean",
        txt: "This reference is a back-link of another reference stored by the values. It means the values are bidirectionally linked to the object containing this feature." +
            "Aggregation implies composition. Not implemented in jjodel."};
    // target!: LClass[]; replaced by type
    edges!: LEdge[];
    __info_of__edges: Info = {type:"boolean", txt: "The list of edges from the layouting model which are originating from this modelling element."};



    protected generateEcoreJson_impl(c: Context, loopDetectionObj: Dictionary<Pointer, DModelElement> = {}, deep: boolean = true, crossRef: boolean = true): Json {
        if (loopDetectionObj[c.data.id]) return Log.exx('Cannot serialize in ecore, found loop', {loopDetectionObj, c});
        loopDetectionObj[c.data.id] = c.data;
        const model: GObject = {};
        const d = c.data;
        const l = c.proxyObject;
        model[ECoreReference.xsitype] = 'ecore:EReference';
        model[ECoreReference.eType] = l.type.typeEcoreString;
        model[ECoreReference.namee] = d.name;
        if (d.lowerBound != null && !isNaN(+d.lowerBound)) { model[ECoreReference.lowerbound] = +d.lowerBound; }
        if (d.upperBound != null && !isNaN(+d.upperBound)) { model[ECoreReference.upperbound] = +d.upperBound; }
        let cont = d.aggregation || d.composition;
        if (cont != null) { model[ECoreReference.containment] = cont; }
        if (d.container != null) { model[ECoreReference.container] = d.container; }
        return model; }

    public duplicate(deep: boolean = true): this {
        return this.cannotCall( ((this.constructor as typeof RuntimeAccessibleClass).cname || this.constructor.name) + "duplicate()"); }
    protected get_duplicate(context: Context): ((deep?: boolean) => LReference) {
        return (deep: boolean = false) => {
            let ret: LReference = undefined as any;
            TRANSACTION('duplicate ' + this.get_name(context), ()=>{
                let le: LReference = context.proxyObject.father.addReference(context.data.name, context.data.type);
                let de: D = le.__raw as D;
                de.many = context.data.many;
                de.lowerBound = context.data.lowerBound;
                de.upperBound = context.data.upperBound;
                de.ordered = context.data.ordered;
                de.required = context.data.required;
                de.unique = context.data.unique;
                de.changeable = context.data.changeable;
                de.container = context.data.container;
                de.composition = context.data.composition;
                de.aggregation = context.data.aggregation;
                de.defaultValueLiteral = context.data.defaultValueLiteral;
                de.derived = context.data.derived;
                de.transient = context.data.transient;
                de.unsettable = context.data.unsettable;
                de.volatile = context.data.volatile;
                let we: WReference = le as any;
                we.opposite = context.data.opposite || undefined;
                we.defaultValue = context.data.defaultValue;
                we.type = context.data.type;
                we.annotations = deep ? context.proxyObject.annotations.map(lchild => lchild.duplicate(deep).id) : context.data.annotations;
                // we.target = deep ? context.proxyObject.target.map(lchild => lchild.duplicate(deep).id) : context.data.target;
                ret = le;
            })
            return ret; }
    }

    protected set_type(val: Pack1<this["type"]>, context: Context): boolean { return super.set_type(val, context); }

    public addClass(name?: DClass["name"], isInterface?: DClass["interface"], isAbstract?: DClass["abstract"], isPrimitive?: DClass["isPrimitive"],
                    isPartial?: DClass["partial"], partialDefaultName?: DClass["partialdefaultname"]): LClass {
        return this.cannotCall("LReference.addClass"); }
    protected get_addClass(c: Context): this["addClass"] {
        return (name?: DClass["name"], isInterface?: DClass["interface"], isAbstract?: DClass["abstract"], isPrimitive?: DClass["isPrimitive"],
                isPartial?: DClass["partial"], partialDefaultName?: DClass["partialdefaultname"]) => {
            // BEFORE the TRANSACTION, never inside it: the gate adds no creator (§3.3).
            // The prospective father is the PACKAGE this reference lives in.
            if (m2CreateRefused(c.proxyObject.package as unknown as LModelElement, 'classifier', name, 'LReference.addClass()')) return undefined as any;
            let dclass: DClass = null as any
            TRANSACTION(this.get_name(c)+'.addClass()', ()=>{
                dclass = DClass.new(name, isInterface, isAbstract, isPrimitive, isPartial, partialDefaultName, c.proxyObject.package!.id, true);
                // SetFieldAction.new(context.data.id, "type", dclass.id);
                this.set_type(dclass.id as any, c);
            }, undefined, name)
            return LPointerTargetable.fromD(dclass);
        } }


    get_containment(context: Context): this["containment"] { return context.data.composition || context.data.aggregation; }
    set_containment(val: this["containment"], c: Context, mainkey:'composition'|'aggregation' = 'composition', altkey:'composition'|'aggregation' = 'aggregation'): boolean {
        // return this.cannotSet('containment', 'set aggregation or composition instead');
        val = U.fromBoolString(val);
        if (val && mainkey === 'composition' && c.data.father === c.data.type) {
            // todo: discovere non-trivial loops
            Log.ww('setting ' + this.get_fullname(c) + ' as composition is generating a composition loop, the class has become not instantiable.\nConsider switching to aggregation.');
            // The write is REFUSED here (a self-composition is legitimately blocked), so the
            // return says so. It used to be `true`, and the caller had no way to tell an
            // accepted write from a refused one: measured on `substates` (State -> State) in
            // `docs/discovery/discovery_2026-08-31_10g_outline_doppi.md` §3, where the shape
            // reported `composition: false` while the assignment had reported success.
            // Nobody reads this verdict today — the proxy set trap discards it
            // (`joiner/proxy.ts:475-479` calls the setter and returns a hard-coded `true`),
            // and the only other callers are the three delegating wrappers below. So this is
            // the truth of the return, not a change of behaviour for any caller.
            return false;
        }

        if (!!c.data[mainkey] === val) return true;
        TRANSACTION(this.get_name(c)+'.'+mainkey, ()=>{
            // set composition and unset aggregation or viceversa
            SetFieldAction.new(c.data, mainkey, val);
            if (val && c.data[altkey]) SetFieldAction.new(c.data, altkey, !val);
            let containedObjects: Dictionary<Pointer, LObject> = {};
            let removedValues: Pointer[] = [];
            let parentChanges: LObject[] = [];
            // console.log('containment set', {instances: this.get_instances(c)});
            for (let lval of this.get_instances(c) as LValue[]) {
                // todo: in set_values crop the arr to max upperbound
                let dval = lval.__raw
                let values = dval.values;
                let lmodel = lval.model;
                let dmodel = lmodel.__raw;
                // console.log('containment set vals', {lval, values});
                for (let ptr of values) {
                    if (!Pointers.isPointer(ptr)) continue;
                    if (val && containedObjects[ptr]) { // check if element is found twice in the same collection --> one needs to be removed
                        // Log.ee('Cannot activate ' + mainkey+ ' on this reference because some objects are referenced twice in the model')
                        // todo: ask for confirmation if want to abort or delete those values.
                        SetFieldAction.new(dval, 'values', ptr as any, '-=', true); // if is containment=true prevent the targets from being contained twice}
                        removedValues.push(ptr);
                        continue;
                    }
                    // update parent
                    let pointedobj = containedObjects[ptr] = LPointerTargetable.fromPointer(ptr);
                    let newid = (val ? dval.id : dmodel.id) as any;
                    let oldparent = pointedobj.father;
                    // console.log('containment set val update', {ptr, oldparent:oldparent.id, newid, modelid:dmodel.id, valid: dval.id, pointedobj});
                    if (oldparent?.id === newid) continue;
                    pointedobj.father = newid;
                    parentChanges.push(pointedobj);
                }
            }
            if (removedValues.length || parentChanges.length){
                Log.ww([
                    removedValues.length ? removedValues.length+' values were removed':undefined,
                    parentChanges.length ? parentChanges.length+' parents were changed':undefined
                ].filter(e=>!!e).join(' and ') + ' as result.',//\n If you want to check chem, write "containmentSideEffects[\''+c.data.id+'\']" in console.',
                {removedValues, parentChanges}
                );
            }
            //if (!windoww.containmentSideEffects) windoww.containmentSideEffects = {};
            //windoww.containmentSideEffects[c.data.id] = {removedValues, parentChanges};
        }, c.data[mainkey], val);
        return true;
    }

    protected get_aggregation(context: Context): this["aggregation"] { return context.data.aggregation; }
    protected get_composition(context: Context): this["composition"] { return context.data.composition; }
    /*
    protected get_container(context: Context): this["container"] { return context.data.container; }
    protected set_container(val: this["container"], context: Context): boolean { return SetFieldAction.new(context.data, 'container', val); }*/

    protected set_aggregation(val: this["aggregation"], c: Context): boolean { return this.set_containment(val, c, 'aggregation', 'composition'); }
    protected set_composition(val: this["composition"], c: Context): boolean { return this.set_containment(val, c, 'composition', 'aggregation'); }

    protected get_hideRelation(context: Context): this["hideRelation"] { return !!context.data.hideRelation; }
    protected set_hideRelation(val: this["hideRelation"], c: Context): boolean {
        val = !!U.fromBoolString(val);
        if (!!c.data.hideRelation === val) return true;
        TRANSACTION(this.get_name(c)+'.hideRelation', ()=>{
            SetFieldAction.new(c.data, 'hideRelation', val);
        }, c.data.hideRelation, val)
        return true;
    }

    protected get_isOpposite(c: Context): boolean { return !!this.get_opposite(c); }
    protected set_isOpposite(v: boolean, c: Context): boolean { return this.cannotSet('isOpposite'); }
    protected get_opposite(context: Context): this["opposite"] { return context.data.opposite && LPointerTargetable.from(context.data.opposite); }
    protected set_opposite(val: Pack<LReference | undefined>, c: Context): boolean {
        let ptr = Pointers.from(val) as any as LAnnotation["id"];
        if (ptr === c.data.opposite) return true;
        TRANSACTION(this.get_name(c)+'.opposite', ()=>{
            SetFieldAction.new(c.data, 'opposite', ptr, "", true);
        }, LPointerTargetable.wrap(c.data.opposite)?.fullname, LPointerTargetable.wrap(ptr)?.fullname)
        return true;
    }
    /*
        /// todo: why this exist?  why not type?
        protected get_target(context: Context): this["target"] { return context.data.target.map(pointer => LPointerTargetable.from(pointer)); }
        protected set_target(val: PackArr<this["target"]>, context: Context): boolean {
            const list = Pointers.fromArr(val, true);
            SetFieldAction.new(context.data, 'target', list, "", true);
            return true;
        }*/

    protected get_defaultValue(context: Context): this["defaultValue"] { return LPointerTargetable.fromPointer(context.data.defaultValue); }
    protected set_defaultValue(val: PackArr<this["defaultValue"]>, c: Context): boolean {
        // @ts-ignore
        // if (!val) (val) = []; else if (!Array.isArray(val)) val = [val];
        let list = Pointers.fromArr(val, true); // list.filter(e=>!!e).map(e => { let ptr = Pointers.from(e); return ptr || e;}) as any;
        // let list = list.filter(e=>!!e).map(e => { let ptr = Pointers.from(e); return ptr || e;}) as any;
        if (Uarr.shallowEqual(list, c.data.defaultValue as any)) return true;
        TRANSACTION(this.get_name(c)+'.defaultValue', ()=>{
            SetFieldAction.new(c.data, 'defaultValue', list as any, '', false);
        })
        return true; }

    protected get_edges(context: Context): this["edges"] {
        return context.data.edges.map((pointer) => {
            return LPointerTargetable.from(pointer)
        });
    }
    protected set_edges(val: PackArr<this["edges"]>, c: Context): boolean {
        const list = Pointers.fromArr(val, true);
        const diff = Uarr.arrayDifference(list, c.data.edges);
        if (diff.added.length + diff.removed.length === 0) return true;
        TRANSACTION(this.get_name(c)+'.edges', ()=>{
            SetFieldAction.new(c.data, 'edges', list, "", true);
        })
        return true;
    }
}
RuntimeAccessibleClass.set_extend(DStructuralFeature, DReference);
RuntimeAccessibleClass.set_extend(LStructuralFeature, LReference);
function has_opposite(oppositename: string, ...comments: string[]): any {
    // return (c:Constructor, key:string, ):any =>{}
}
function obsolete_attribute(...comments: string[]) {
    return undefined as any; // function(c:Constructor, key:string,): any {}
}

@Leaf
@RuntimeAccessible('DAttribute')
export class DAttribute extends DModelElement { // DStructuralFeature
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    // static singleton: LAttribute;
    // static logic: typeof LAttribute;
    // static structure: typeof DAttribute;

    // inherit redefine
    id!: Pointer<DAttribute, 1, 1, LAttribute>;
    // @has_opposite("father")
    annotations: Pointer<DAnnotation, 0, 'N', LAnnotation> = [];
    name!: string;
    type!: Pointer<DClassifier, 1, 1, LClassifier>;
    ordered: boolean = true;
    unique: boolean = true;
    lowerBound: number = 0;
    upperBound: number = 1;
    many!: boolean;
    required!: boolean;
    changeable: boolean = true;
    volatile: boolean = false;
    transient: boolean = false;
    unsettable: boolean = false;
    defaultValueLiteral: string = '';
    allowCrossReference!:boolean;
    public derived: boolean = false;
    /*protected */derived_read?: string;
    /*protected */derived_write?: string;

    //@obsolete_attribute()
    parent: Pointer<DClass, 0, 'N', LClass> = [];

    //@has_opposite("attributes")
    father!: Pointer<DClass, 1, 1, LClass>;

    //@has_opposite("instanceof")
    instances: Pointer<DValue, 0, 'N', LValue> = [];
    defaultValue!: PrimitiveType[];

    // personal
    isID: boolean = false; // ? exist in ecore as "iD" ?
    isIoT: boolean = false;
    // #235: when true, new instances get defaultValueLiteral in this slot. Absent = false.
    useDefaultValue?: boolean;

    public static new(name?: DAttribute["name"], type?: DAttribute["type"], father?: DAttribute["father"], persist: boolean = true): DAttribute {
        if (!name) name = this.defaultname("attr_", father);
        if (!type) type = LPointerTargetable.from(Selectors.getPrimitiveType(ShortAttribETypes.EString)).id; // default type as string
        return new Constructors(new DAttribute('dwc'), father, persist, undefined).DPointerTargetable().DModelElement()
            .DNamedElement(name).DTypedElement(type).DStructuralFeature().DAttribute().end();
    }
    static new2(setter: Partial<ObjectWithoutPointers<DReference>>, father: DAttribute["father"], type?: DAttribute["type"], name?: DAttribute["name"]): DAttribute {
        if (!name) name = this.defaultname((name || "ref_"), father);
        return new Constructors(new DAttribute('dwc'), father, true, undefined).DPointerTargetable().DModelElement()
            .DNamedElement(name).DTypedElement(type).DStructuralFeature().DAttribute()
            .end((d) => { Object.assign(d, setter); });
    }
    static new3(a: Partial<AttributePointers>, callback: undefined | ((d: DAttribute, c: Constructors) => void), persist: boolean = true): DAttribute {
        if (!a.name) a.name = this.defaultname("attr_", a.father);
        return new Constructors(new DAttribute('dwc'), a.father, persist, undefined, a.id)
            .DPointerTargetable().DModelElement().DNamedElement(a.name)
            .DTypedElement(a.type).DStructuralFeature().DAttribute()
            .end(callback);
    }
}


@Leaf
@Instantiable // (LValue)
@RuntimeAccessible('LAttribute')
export class LAttribute <Context extends LogicContext<DAttribute> = any, C extends Context = Context, D extends DAttribute = DAttribute> extends LStructuralFeature { // DStructuralFeature
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    public __raw!: DAttribute;
    id!: Pointer<DAttribute, 1, 1, LAttribute>;
    // static singleton: LAttribute;
    // static logic: typeof LAttribute;
    // static structure: typeof DAttribute;

    // inherit redefine
    annotations!: LAnnotation[];
    name!: string;
    namespace!: string;
    type!: LClassifier;
    ordered!: boolean;
    unique!: boolean;
    lowerBound!: number;
    upperBound!: number;
    many!: boolean;
    required!: boolean;
    changeable!: boolean;
    volatile!: boolean;
    transient!: boolean;
    unsettable!: boolean;
    // defaultValueLiteral!: string;
    defaultValue!: PrimitiveType[];
    parent!: LClass[];
    father!: LClass;
    instances!: LValue[];

    // personal
    isID: boolean = false; // ? exist in ecore as "iD" ?
    isIoT: boolean = false;
    // #235: when true, new instances get defaultValueLiteral in this slot. Absent = false.
    useDefaultValue?: boolean;
    allowCrossReference!:boolean;

    // Name-based type inference (Phase 2). When an attribute still on the untouched
    // EString default is renamed to a rule-matching name, fill in the inferred primitive
    // type (e.g. attr_0 → isActive ⇒ EBoolean). It is only a default and never overrides
    // a type the user or an import set explicitly.
    //
    // The decision uses SYNCHRONOUS pre-state only: super.set_name commits asynchronously
    // (TRANSACTION is async — classes.ts:2153 / action.ts:217), so re-reading the committed
    // name here is unreliable. wasDefaultString + isRealChange are both known before the
    // commit. super.set_name and set_type each run their own TRANSACTION — never wrapped in
    // a new outer one (CLAUDE.md §3.3); mirrors the LClass.set_name super-then-extra pattern.
    //
    // Accepted caveat: on a sibling-name collision super.set_name rejects the rename (the
    // name stays) but the inferred type is still applied. Rare and harmless; the common
    // collision names (name/id/code) match no rule anyway.
    protected set_name(val: this["name"], context: Context): boolean {
        const wasDefaultString = context.data.type === Pointers.ESTRING;
        const isRealChange = context.data.name !== val;
        const ret = super.set_name(val, context);
        if (wasDefaultString && isRealChange) {
            const inferred = inferAttributeType(val);
            if (inferred && inferred !== ShortAttribETypes.EString) {
                const dtype = Selectors.getPrimitiveType(inferred);
                if (dtype) this.set_type(LPointerTargetable.from(dtype).id as any, context);
            }
        }
        return ret;
    }

    /** Required boolean attributes carry `false`, never an empty slot: a mandatory feature has
     *  no "unset" state, so a three-state boolean (true / false / absent) is not in the domain.
     *  Returns the initial slot values for a feature, or an empty array for every other case
     *  (optional, non-boolean, reference) — callers pass the result straight to addValue.
     *
     *  The value is a STRING, not a boolean: U.initializeValue is the existing canon for slot
     *  initialisation (U.tsx:798, already the source for Info.tsx's "+" button on a value), and
     *  readers normalise it via U.fromBoolString (get_values ~:7337 maps 'false' -> false).
     *  Deriving it from U.initializeValue rather than hardcoding keeps the rule following that
     *  table if it ever changes. The type guard is by NAME, matching Info.tsx:609-619 and
     *  ObjectNode.tsx:179; the className guard is what keeps LReference out, since the caller's
     *  idmap holds both allAttributes and allReferences (L-proxies report the D-layer className,
     *  CLAUDE.md §3.13). */
    public static requiredBooleanInitialValues(feature: LAttribute | LReference | undefined): PrimitiveType[] {
        if (!feature || feature.className !== DAttribute.cname) return [];
        const raw = (feature as LAttribute).__raw;
        if (!raw || raw.lowerBound < 1) return [];
        if (feature.type?.name !== ShortAttribETypes.EBoolean) return [];
        return [U.initializeValue(raw.type)];
    }

    // requiredBooleanInitialValues covers slots at birth, but _forceConformity skips features
    // that are already instantiated, so it never reaches a slot created before the attribute
    // became a required boolean. That is the normal history of one: an attribute is born
    // EString [0..1] (DAttribute.new / lowerBound = 0), turns boolean by an explicit type change
    // or by name inference, and turns required only when someone raises lowerBound. The two
    // overrides below catch those two transitions and heal the slots left behind.
    //
    // Both use the super-then-extra shape of set_name above, with the same reason: TRANSACTION
    // commits asynchronously (END() runs after the await in action.ts, and the dispatch itself is
    // deferred by a setTimeout), so after super returns c.data STILL HOLDS THE PRE-STATE. The
    // condition must be decided from the pre-state plus the incoming value, never by re-reading
    // c.data afterwards. super runs its own TRANSACTION and is never wrapped in an outer one
    // (CLAUDE.md §3.3).

    protected set_lowerBound(val: this["lowerBound"], c: Context): boolean {
        // The type does not change here, so the pre-state type is also the final one.
        const becomesRequired = Math.max(0, +val || 0) >= 1 && c.data.lowerBound < 1;
        const isBoolean = this.get_type(c)?.name === ShortAttribETypes.EBoolean;
        const ret = super.set_lowerBound(val, c);
        if (becomesRequired && isBoolean) this.fillEmptyBooleanSlots(c, c.data.type);
        return ret;
    }

    // Known limit, deliberately not solved here: this only fires when the caller passes a
    // pointer. set_type also accepts plain type NAMES ('boolean', 'ebool', ...) and resolves
    // them through its own alias table, which runs inside super — out of reach from here. The
    // main UI flow passes a pointer (canvasToJjom.ts uses `pointerId || value`), so the common
    // path is covered; a name-based caller leaves the slot empty until the multiplicity is
    // touched, which set_lowerBound then heals. Duplicating the alias table to close the gap
    // would put the same mapping in two places, which costs more than the gap.
    protected set_type(val: Pack1<this["type"]>, c: Context): boolean {
        // lowerBound does not change here, so the pre-state bound is also the final one.
        const Defaults: typeof TDefaults = windoww.Defaults;
        const isRequired = c.data.lowerBound >= 1;
        const newType = Pointers.from(val as any);
        const targetsBoolean = newType === Defaults.Pointer_EBOOLEAN;
        const ret = super.set_type(val, c);
        // newType is passed explicitly: c.data.type still holds the OLD type here, so deriving
        // the initial value from it would write the previous type's initial value (an empty
        // string, on the usual EString -> EBoolean change) instead of 'false'.
        if (isRequired && targetsBoolean) this.fillEmptyBooleanSlots(c, newType);
        return ret;
    }

    /** Writes the initial value into every instance slot of this attribute that is still empty.
     *  Slots already holding a value are left untouched: this initialises, it does not overwrite,
     *  so a boolean the user has already set to true survives a multiplicity change.
     *  `type` is a parameter and not read from c.data because a caller may have just changed it
     *  and the write has not committed yet. The TRANSACTION is a SIBLING of super's, never nested
     *  inside it, and holds only SetFieldActions — the shape CLAUDE.md §3.3 marks safe. */
    private fillEmptyBooleanSlots(c: Context, type: DAttribute["type"]): void {
        const initial = U.initializeValue(type);
        const empty = (this.get_instances(c) as LValue[]).filter(lval => lval?.__raw?.values?.length === 0);
        if (!empty.length) return;
        TRANSACTION(this.get_name(c) + '.initialiseRequiredBooleanSlots', () => {
            for (const lval of empty) SetFieldAction.new(lval.__raw, 'values', [initial], '', false);
        });
    }

    protected generateEcoreJson_impl(c: Context, loopDetectionObj: Dictionary<Pointer, DModelElement> = {}, deep: boolean = true, crossRef: boolean = true): Json {
        if (loopDetectionObj[c.data.id]) return Log.exx('Cannot serialize in ecore, found loop', {loopDetectionObj, c});
        loopDetectionObj[c.data.id] = c.data;
        const model = {};
        const d = c.data;
        const l = c.proxyObject;
        EcoreParser.write(model, ECoreAttribute.xsitype, 'ecore:EAttribute');
        EcoreParser.write(model, ECoreAttribute.eType, l.type.typeEcoreString);
        EcoreParser.write(model, ECoreAttribute.namee, d.name);
        EcoreParser.write(model, ECoreAttribute.lowerbound, '' + d.lowerBound);
        EcoreParser.write(model, ECoreAttribute.upperbound, '' + d.upperBound);
        return model; }


    public duplicate(deep: boolean = true): this {
        return this.cannotCall( ((this.constructor as typeof RuntimeAccessibleClass).cname || this.constructor.name) + "duplicate()"); }
    protected get_duplicate(context: Context): ((deep?: boolean) => LAttribute) {
        return (deep: boolean = false) => {
            let ret: LAttribute = null as any;
            TRANSACTION('duplicate ' + this.get_name(context), ()=>{
                let le: LAttribute = context.proxyObject.father.addAttribute(context.data.name, context.data.type);
                let de: D = le.__raw as D;
                de.many = context.data.many;
                de.lowerBound = context.data.lowerBound;
                de.upperBound = context.data.upperBound;
                de.ordered = context.data.ordered;
                de.required = context.data.required;
                de.unique = context.data.unique;
                de.changeable = context.data.changeable;
                de.defaultValue = context.data.defaultValue;
                de.defaultValueLiteral = context.data.defaultValueLiteral;
                de.derived = context.data.derived;
                de.transient = context.data.transient;
                de.unsettable = context.data.unsettable;
                de.volatile = context.data.volatile;
                de.isID = context.data.isID;
                de.isIoT = context.data.isIoT;
                de.useDefaultValue = context.data.useDefaultValue;
                let we: WAttribute = le as any;
                we.type = context.data.type;
                we.annotations = deep ? context.proxyObject.annotations.map(lchild => lchild.duplicate(deep).id) : context.data.annotations;
                ret = le;
            })
            return ret; }
    }

    public addEnum(...p:Parameters<this["addEnumerator"]>): LEnumerator { return this.addEnumerator(...p); }
    protected get_addEnum(context: Context): this["addEnumerator"] { return this.get_addEnumerator(context); }
    public addEnumerator(name?: DEnumerator["name"], father?: DEnumerator["father"]): LEnumerator { return this.cannotCall("Attribute.addEnumerator"); }
    protected get_addEnumerator(context: Context): this["addEnumerator"] {
        return (name?: DEnumerator["name"], father?: DEnumerator["father"]) => {
            // The prospective father is the PACKAGE, not this attribute.
            if (m2CreateRefused(context.proxyObject.package as unknown as LModelElement, 'classifier', name, 'LAttribute.addEnumerator()')) return undefined as any;
            return LPointerTargetable.fromD(DEnumerator.new(name, context.proxyObject.package?.id, true));
        }; }

    protected get_isID(context: Context): this["isID"] { return context.data.isID; }
    protected set_isID(val: this["isID"], c: Context): boolean {
        val = U.fromBoolString(val);
        if (!!c.data.isID === val) return true;
        TRANSACTION(this.get_name(c)+'.isID', ()=>{
            SetFieldAction.new(c.data, 'isID', val);
        }, c.data.isID, val)
        return true;
    }
    protected get_useDefaultValue(context: Context): boolean { return !!context.data.useDefaultValue; }
    protected set_useDefaultValue(val: boolean, c: Context): boolean {
        val = U.fromBoolString(val);
        if (!!c.data.useDefaultValue === val) return true;
        TRANSACTION(this.get_name(c)+'.useDefaultValue', ()=>{
            SetFieldAction.new(c.data, 'useDefaultValue' as any, val);
        }, c.data.useDefaultValue, val)
        return true;
    }
    protected get_isIoT(context: Context): this["isIoT"] { return context.data.isIoT; }
    protected set_isIoT(val: this["isIoT"], c: Context): boolean {
        val = U.fromBoolString(val);
        if (!!c.data.isIoT === val) return true;
        TRANSACTION(this.get_name(c)+'.isIoT', () => {
            for (const value of c.proxyObject.instances) {
                SetFieldAction.new(value, 'topic', '', '', false);
            }
            SetFieldAction.new(c.data, 'isIoT', val);
        }, c.data.isIoT, val)
        return true;
    }
    protected get_defaultValue(context: Context): this["defaultValue"] { return context.data.defaultValue; }
    protected set_defaultValue(val: unArr<this["defaultValue"]>, c: Context): boolean {
        // @ts-ignore
        if (!val) (val) = []; else if (!Array.isArray(val)) val = [val];
        TRANSACTION(this.get_name(c)+'.defaultValue', ()=>{
            SetFieldAction.new(c.data, 'defaultValue', val, '', false);
        })
        return true; }

}
RuntimeAccessibleClass.set_extend(DStructuralFeature, DAttribute);
RuntimeAccessibleClass.set_extend(LStructuralFeature, LAttribute);

@Leaf
@RuntimeAccessible('DEnumLiteral')
export class DEnumLiteral extends DModelElement { // DNamedElement
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    // static singleton: LAttribute;
    // static logic: typeof LAttribute;
    // static structure: typeof DAttribute;

    // inherit redefine
    id!: Pointer<DEnumLiteral, 1, 1, LEnumLiteral>;
    parent: Pointer<DEnumerator, 0, 'N', LEnumerator> = [];
    father!: Pointer<DEnumerator, 1, 1, LEnumerator>;
    annotations: Pointer<DAnnotation, 0, 'N', LAnnotation> = [];
    name!: string;
    // personal
    value!: number;
    // ordinal: number=1; replaced by value
    literal!: string;

    public static new(name?: DNamedElement["name"], value?: DEnumLiteral["value"], father?: Pointer, persist: boolean = true): DEnumLiteral { //vv4
        if (!name) name = this.defaultname("literal_", father);
        return new Constructors(new DEnumLiteral('dwc'), father, persist, undefined).DPointerTargetable().DModelElement()
            .DNamedElement(name).DEnumLiteral(value).end();
    }
    static new2(setter: Partial<ObjectWithoutPointers<DEnumLiteral>>, father: DEnumLiteral["father"], name?: DEnumLiteral["name"]): DEnumLiteral {
        if (!name) name = this.defaultname("literal_", father);
        return new Constructors(new DEnumLiteral('dwc'), father, true, undefined).DPointerTargetable().DModelElement()
            .DNamedElement(name).DEnumLiteral()
            .end((d) => { Object.assign(d, setter); });
    }
    static new3(a: Partial<LiteralPointers>, callback: undefined | ((d: DEnumLiteral, c: Constructors) => void), persist: boolean = true): DEnumLiteral {
        if (!a.name) a.name = this.defaultname("literal_", a.father);
        return new Constructors(new DEnumLiteral('dwc'), a.father, persist, undefined, a.id)
            .DPointerTargetable().DModelElement().DNamedElement(a.name)
            .DEnumLiteral()
            .end(callback);
    }
}

@Leaf
@RuntimeAccessible('LEnumLiteral')
export class LEnumLiteral<Context extends LogicContext<DEnumLiteral> = any, C extends Context = Context, D extends DEnumLiteral = DEnumLiteral>  extends LNamedElement { // DNamedElement
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    public __raw!: DEnumLiteral;
    id!: Pointer<DEnumLiteral, 1, 1, LEnumLiteral>;
    // static singleton: LAttribute;
    // static logic: typeof LAttribute;
    // static structure: typeof DAttribute;

    // inherit redefine
    parent!: LEnumerator[];
    father!: LEnumerator;
    annotations!: LAnnotation[];
    name!: string;
    namespace!: string;
    // personal
    value!: number;
    ordinal!: this["value"];
    literal!: string;

    protected generateEcoreJson_impl(c: Context, loopDetectionObj: Dictionary<Pointer, DModelElement> = {}, deep: boolean = true, crossRef: boolean = true): Json {
        if (loopDetectionObj[c.data.id]) return Log.exx('Cannot serialize in ecore, found loop', {loopDetectionObj, c});
        loopDetectionObj[c.data.id] = c.data;
        const json: Json = {};
        const d = c.data;
        json[ECoreLiteral.value] = d.value;
        json[ECoreLiteral.literal] = d.literal;
        json[ECoreLiteral.namee] = d.name;
        return json; }

    public generateEcoreJsonM1(): this["ordinal"] { return this.cannotCall("GenerateEcoreJsonM1"); }
    protected get_generateEcoreJsonM1(context: Context): () => this["ordinal"] { return this.impl_generateEcoreJsonM1(context); }
    protected impl_generateEcoreJsonM1(context: Context): () => this["ordinal"] {
        // loopDetectionObj[context.data.id] = context.data; no loop detection here, the same literal can be exported multiple times in m1
        // return context.data.literal;
        // return context.data.name;
        return () => context.data.value; }


    public duplicate(deep: boolean = true): this {
        return this.cannotCall( ((this.constructor as typeof RuntimeAccessibleClass).cname || this.constructor.name) + "duplicate()"); }
    protected get_duplicate(c: Context): ((deep?: boolean) => LEnumLiteral) {
        return (deep: boolean = false) => {
            let ret: LEnumLiteral = null as any;
            TRANSACTION(this.get_name(c)+'.duplicate()', ()=>{
                let le: LEnumLiteral = c.proxyObject.father.addLiteral(c.data.name, c.data.value);
                let de: D = le.__raw as D;
                de.literal = c.data.literal;
                de.value = c.data.value;
                let we: WEnumLiteral = le as any;
                we.annotations = deep ? c.proxyObject.annotations.map(lchild => lchild.duplicate(deep).id) : c.data.annotations;
                ret = le;
            })
            return ret; }
    }


    protected get_ordinal(context: Context): this["ordinal"] { return this.get_value(context); }
    protected set_ordinal(val: this["ordinal"], context: Context): boolean { return this.set_value(val, context); }

    protected get_value(context: Context): this["value"] {
        let ordinalAssumedByPosition = true; // per ottimizzazione forse è disattivabile
        if (!ordinalAssumedByPosition) return context.data.value || 0;
        return context.proxyObject.father.ordinals.map( o => o?.id).indexOf(context.data.id);
    }
    protected set_value(val: this["value"], c: Context): boolean {
        if (val === c.data.value) return true;
        let ordinals = (this.get_father(c) as LEnumerator).ordinals;
        if (ordinals[val]) {
            Log.e(true, "that ordinal place is already taken by " + ordinals[val].name, {sameOrdinalLit:ordinals[val], ordinals, thiss:c.data});
            return true;
        }
        // @ts-ignore
        if (val === 'undefined' || val === 'null' || val === '' || val === null) val = undefined;
        if (val === c.data.value) return true;

        TRANSACTION(this.get_name(c)+'.value', ()=>{
            SetFieldAction.new(c.data, 'value', val);
        }, c.data.value, val)
        return true;
    }

    protected get_literal(c: Context): this["literal"] { return c.data.literal || (c.data.name||'').split('_').join(' '); }
    protected set_literal(val: this["literal"], c: Context): boolean {
        let defaultVal = (c.data.name||'').split('_').join(' ');
        if (val === c.data.literal) return true;
        if (val === defaultVal) {
            if (!c.data.literal) return true;
            else val = undefined as any;
        }
        if (val as any === null || val === '') val = undefined as any;

        TRANSACTION(this.get_name(c)+'.literal', ()=> {
            return SetFieldAction.new(c.data, 'literal', val, '', false);
        }, c.data.literal, val)
        return true;
    }


}
RuntimeAccessibleClass.set_extend(DNamedElement, DEnumLiteral);
RuntimeAccessibleClass.set_extend(LNamedElement, LEnumLiteral);

@Leaf
@RuntimeAccessible('DEnumerator')
export class DEnumerator extends DModelElement { // DDataType
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    // static singleton: LEnumerator;
    // static logic: typeof LEnumerator;
    // static structure: typeof DEnumerator;

    // inherit redefine
    // instanceClass: EJavaClass // ?
    // isInstance(object: EJavaObject): boolean; ?
    // getClassifierID(): number;
    id!: Pointer<DEnumerator, 1, 1, LEnumerator>;
    instanceClassName!: string;
    parent: Pointer<DPackage, 0, 'N', LPackage> = [];
    father!: Pointer<DPackage, 1, 1, LPackage>;
    annotations: Pointer<DAnnotation, 0, 'N', LAnnotation> = [];
    name!: string;
    defaultValue!: string[];
    serializable: boolean = true;
    // usedBy: Pointer<DAttribute, 0, 'N', LAttribute> = []; obsolete?
    // personal
    literals: Pointer<DEnumLiteral, 0, 'N', LEnumLiteral> = [];

    public static new(name?: DNamedElement["name"], father?: DEnumerator["father"], persist: boolean = true): DEnumerator {
        if (!name) name = this.defaultname("enum_", father);
        return new Constructors(new DEnumerator('dwc'), father, persist, undefined).DPointerTargetable().DModelElement()
            .DNamedElement(name).DEnumerator().end();
    }
    static new2(setter: Partial<ObjectWithoutPointers<DEnumerator>>, father: DEnumerator["father"], name?: DEnumerator["name"]): DEnumerator {
        if (!name) name = this.defaultname("enum_", father);
        return new Constructors(new DEnumerator('dwc'), father, true, undefined).DPointerTargetable().DModelElement()
            .DNamedElement(name).DEnumerator().end((d) => { Object.assign(d, setter); });
    }

    static new3(a: Partial<EnumPointers>, callback: undefined | ((d: DEnumerator, c: Constructors) => void), persist: boolean = true): DEnumerator {
        if (!a.name) a.name = this.defaultname("enum_", a.father);
        return new Constructors(new DEnumerator('dwc'), a.father, persist, undefined, a.id)
            .DPointerTargetable().DModelElement().DNamedElement(a.name)
            .DEnumerator()
            .end(callback);
    }
}

@Leaf
@RuntimeAccessible('LEnumerator')
export class LEnumerator<Context extends LogicContext<DEnumerator> = any, C extends Context = Context, D extends DEnumerator = DEnumerator> extends LDataType { // DDataType
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    public __raw!: DEnumerator;
    id!: Pointer<DEnumerator, 1, 1, LEnumerator>;
    // static singleton: LEnumerator;
    // static logic: typeof LEnumerator;
    // static structure: typeof DEnumerator;

    // inherit redefine
    // instanceClass: EJavaClass // ?
    // isInstance(object: EJavaObject): boolean; ?
    // getClassifierID(): number;
    instanceClassName!: string;
    parent!: LPackage [];
    father!: LPackage;
    annotations!: LAnnotation[];
    name!: string;
    namespace!: string;
    defaultValue!:string[];
    serializable!: boolean;
    // usedBy!: LAttribute[];
    isPrimitive!: false;
    isClass!: false;
    isEnum!: true;
    // personal
    literals!: LEnumLiteral[];
    ordinals!: LEnumLiteral[]; // literal array ordered by ordinal number

    protected generateEcoreJson_impl(c: Context, loopDetectionObj: Dictionary<Pointer, DModelElement> = {}, deep: boolean = true, crossRef: boolean = true): Json {
        if (loopDetectionObj[c.data.id]) return Log.exx('Cannot serialize in ecore, found loop', {loopDetectionObj, c});
        loopDetectionObj[c.data.id] = c.data;
        const json: Json = {};
        let d = c.data;
        const literals = deep ? c.proxyObject.literals.map(l => l.generateEcoreJson(loopDetectionObj, deep, crossRef)) : [];
        json[ECoreEnum.xsitype] = 'ecore:EEnum';
        json[ECoreEnum.namee] = d.name;
        if (d.instanceClassName) json[ECoreEnum.instanceTypeName] = d.instanceClassName;
        json[ECoreEnum.serializable] = d.serializable ? "true" : "false";
        // keep sub-elements last
        if (literals.length) json[ECoreEnum.eLiterals] = literals;
        return json; }

    public duplicate(deep: boolean = true): this {
        return this.cannotCall( ((this.constructor as typeof RuntimeAccessibleClass).cname || this.constructor.name) + "duplicate()"); }
    protected get_duplicate(c: Context): ((deep?: boolean) => LEnumerator) {
        return (deep: boolean = false) => {
            let ret: LEnumerator = null as any;
            TRANSACTION(this.get_name(c)+'.duplicate()', ()=>{
                let le: LEnumerator = c.proxyObject.father.addEnumerator(c.data.name);
                let de: D = le.__raw as D;
                de.defaultValue = c.data.defaultValue;
                de.serializable = c.data.serializable;
                let we: WEnumerator = le as any;
                we.annotations = deep ? c.proxyObject.annotations.map(lchild => lchild.duplicate(deep).id) : c.data.annotations;
                we.literals = deep ? c.proxyObject.literals.map(lchild => lchild.duplicate(deep).id) : c.data.literals;
                ret = le;
            })
            return ret; }
    }


    protected get_children_idlist(c: Context): Pointer<DAnnotation | DEnumLiteral, 1, 'N'> {
        return [...super.get_children_idlist(c) as Pointer<DAnnotation | DEnumLiteral, 1, 'N'>, ...c.data.literals]; }

    public addLiteral(name?: DEnumLiteral["name"], value?: DEnumLiteral["value"]): LEnumLiteral { return this.cannotCall("addLiteral"); }
    protected get_addLiteral(c: Context): this["addLiteral"] {
        return (name?: DEnumLiteral["name"], value?: DEnumLiteral["value"]) => {
            if (m2CreateRefused(c.proxyObject as LModelElement, 'literal', name, 'LEnumerator.addLiteral()')) return undefined as any;
            return LPointerTargetable.fromD(DEnumLiteral.new(name, value, c.data.id, true));
        }; }

    protected get_literals(context: Context): this["literals"] {
        return context.data.literals.map((pointer) => {
            return LPointerTargetable.from(pointer)
        }).filter(e=>!!e) as any; }

    protected set_literals(val: PackArr<this["literals"]>, context: Context): boolean {
        const list = Pointers.fromArr(val, true);
        const oldList = context.data.literals;
        const diff = U.arrayDifference(oldList, list);
        if (diff.added.length + diff.removed.length === 0) return true;
        TRANSACTION(this.get_name(context)+'.literals', ()=>{
            SetFieldAction.new(context.data, 'literals', list, "", true);
            for (let id of diff.added) {
                if (!id) continue;
                SetFieldAction.new(id, 'father', context.data.id, '', true);
                SetFieldAction.new(id, 'parent', context.data.id, '+=', true);
            }
            for (let id of diff.removed as Pointer<DModelElement>[]) {
                if (!id) continue;
                SetFieldAction.new(id, 'father', undefined, '', true);
                const parent = DPointerTargetable.from(id).parent;
                U.arrayRemoveAll(parent, context.data.id);
                SetFieldAction.new(id, 'parent', parent, '', true);
            }
        })
        return true; }

    protected get_ordinals(context: Context): this["ordinals"]{
        let ret: LEnumLiteral[] = [];
        let literals: LEnumLiteral[] = context.proxyObject.literals;
        let dliterals: DEnumLiteral[] = literals.map(d => d.__raw);
        /*
        if it happens like:   second=2, third, fourth=4, fifth=3, sixth.(six would be 4 but 4 already exist)
        there are 2 problems:
        1) [3] is already occupied by third, but fith is correctly being the only one explicitly declaring his ordinal 3.
           fixed by first assigning all known ordinals, then starting with the assumed ordinals.
        2) sixth would get in position fourth, but that is already occupied
         */

        // adressing 1)
        for (let i = 0; i < dliterals.length; i++) {
            let v = dliterals[i].value;
            if (v) { ret[v] = literals[i]; }
        }

        // setting assumed literals
        let currentOrdinal = 0;
        for (let i = 0; i < dliterals.length; i++) {
            let v = dliterals[i].value;
            if (v) { currentOrdinal = v; continue; }
            while (ret[currentOrdinal]) currentOrdinal++; // adressing 2)
            ret[currentOrdinal] = literals[i];
        }
        return ret;
    }
}
RuntimeAccessibleClass.set_extend(DDataType, DEnumerator);
RuntimeAccessibleClass.set_extend(LDataType, LEnumerator);
@RuntimeAccessible('DModelM1')
export class DModelM1 extends DNamedElement{
    name!: string;
    roots!: Pointer<DObject, 1, 'N', LObject> // no package ma LObjects[] (solo quelli isRoot)
    children!: DModelM1["roots"];
}

@RuntimeAccessible('LModelM1')
export class LModelM1 extends LNamedElement{
    name!: string;
    roots!: LObject[];
    children!: LModelM1["roots"];

}
RuntimeAccessibleClass.set_extend(DModelM1, DNamedElement);
RuntimeAccessibleClass.set_extend(LModelM1, LNamedElement);
type DPrimitiveType = DClass;
type LPrimitiveType = LClass;


// problema: o costringo l'utente a fare sempre .value per ricevere il valore invece dei metadati
// oppure ritorno il valore da subito ma dal valore non posso accedere ai metadati (upperbound...) a meno che non trovi un altor sistema.

// possibile fix: LValue.toString() che ritorna il .value





@RuntimeAccessible('DModel')
export class DModel extends DNamedElement { // DNamedElement
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    // static singleton: LModel;
    // static logic: typeof LModel;
    // static structure: typeof DModel;

    // inherit redefine
    id!: Pointer<DModel, 1, 1, LModel>;
    parent: Pointer<DModelElement, 0, 'N', LModelElement> = [];
    father!: Pointer<DModelElement, 1, 1, LModelElement>;
    annotations: Pointer<DAnnotation, 0, 'N', LAnnotation> = [];
    name!: string;
    // personal
    packages: Pointer<DPackage, 0, 'N', LPackage> = [];
    isMetamodel: boolean = true;
    objects: Pointer<DObject, 0, 'N', LObject> = [];
    models: Pointer<DModel, 0, 'N', LModel> = [];
    instanceof?: Pointer<DModel>;
    instances!: Pointer<DModelElement>[];
    dependencies!: Pointer<DModel>[];
    // Optional side-table populated by importers for round-trip preservation.
    // Currently used by XMI M1 importer (B.3) to record `xmi:id` originals keyed by DObject.id.
    metadata?: { xmiIdMap?: Record<string, string> };

    public static new(name?: DNamedElement["name"], instanceoff?: DModel["instanceof"], isMetamodel?: DModel["isMetamodel"], persist: boolean = true): DModel {
        let dmodels: DModel[] = Selectors.getAll(DModel, undefined, undefined, true, false);
        let dmodelnames: string[] = dmodels.map((d: DModel) => d.name);
        if (!name) name = this.defaultname("model_", ((name: string) => dmodelnames.includes(name)));
        // A name the caller CHOSE was written through unchecked, so importing the same file
        // twice produced two metamodels called the same thing and nothing said so, while
        // `LModel.set_name` had been refusing exactly that collision since forever. The pool
        // is the one `set_name` already compares against -- every DModel, metamodels and M1
        // models together -- so the two halves cannot disagree.
        // See docs/discovery/discovery_2026-09-11_name_resolution_scope.md §2.1 (R4).
        else name = uniqueModelName(name, dmodelnames);
        return new Constructors(new DModel('dwc'), undefined, persist, undefined).DPointerTargetable().DModelElement()
            .DNamedElement(name).DModel(instanceoff, isMetamodel).end();
    }
    static new2(setter: Partial<ObjectWithoutPointers<DModel>>, name?: DModel["name"], instanceoff?: DModel["instanceof"]): DModel {
        let dmodels: DModel[] = Selectors.getAll(DModel, undefined, undefined, true, false);
        let dmodelnames: string[] = dmodels.map((d: DModel) => d.name);
        if (!name) name = this.defaultname("model_", ((name: string) => dmodelnames.includes(name)));
        // Same rule as `new`, same pool: the three entry points cannot disagree about what a
        // model may be called. `new2` has no call site in the tree today (measured 2026-09-12),
        // and the guard is here so it cannot become the way around the rule.
        else name = uniqueModelName(name, dmodelnames);
        return new Constructors(new DModel('dwc'), undefined, true, undefined).DPointerTargetable().DModelElement()
            .DNamedElement(name).DModel(instanceoff).end((d) => { Object.assign(d, setter); });
    }

    static new3(a: Partial<ModelPointers>, callback: undefined | ((d: DModel, c: Constructors) => void), persist: boolean = true): DModel {
        let dmodels: DModel[] = Selectors.getAll(DModel, undefined, undefined, true, false);
        let dmodelnames: string[] = dmodels.map((d: DModel) => d.name);
        if (!a.name) a.name = this.defaultname("model_", ((name: string) => dmodelnames.includes(name)));
        // Same rule as `new`. Writing back into `a.name` rather than a local is deliberate:
        // the auto-name branch above already does it, and `.DNamedElement(a.name)` below reads
        // it — a local would have to be threaded through both branches to change nothing.
        // The one live caller (`jjodie-integration/JjodieAPIImpl.ts:95`) passes an object
        // literal and returns only the new id, so the write is not observable there.
        else a.name = uniqueModelName(a.name, dmodelnames);
        return new Constructors(new DModel('dwc'), a.father, persist, undefined, a.id)
            .DPointerTargetable().DModelElement().DNamedElement(a.name)
            .DModel(a.instanceof, !a.instanceof)
            .end(callback);
    }
}

@RuntimeAccessible('EdgeStarter')
export class EdgeStarter<T1=any, T2=any>{ // <T1 extends LPointerTargetable = LPointerTargetable, T2 extends LPointerTargetable = LPointerTargetable>{
    id: string; // suggested id & key for the element.
    start: LModelElement;
    end: LModelElement;
    startNode: LGraphElement;
    endNode: LGraphElement;
    startVertex: LVoidVertex;
    endVertex: LVoidVertex;
    startGraph: LGraph;
    endGraph: LGraph;
    startSize: GraphSize;
    endSize: GraphSize;
    startVertexSize: GraphSize;
    endVertexSize: GraphSize;
    otherEnds: LGraphElement[];
    extendTargets: LGraphElement[];
    sameGraph: boolean;
    isSameGraph: boolean;
    overlaps: boolean;
    vertexOverlaps: boolean;/*
    firstRenderedStartNode: LGraphElement;
    firstRenderedEndNode: LGraphElement;*/
    // todo: if you want to get the first visible parent node (like for pkg dependencies), use edgestarter.startNode.firstRenderedNode
    constructor(start: LModelElement, end: LModelElement, sn: LGraphElement, en: LGraphElement,
                otherPossibleEnds: LGraphElement[], m1refindex: number, type:string) {
        this.start = start;
        this.end = end;
        this.startNode = sn;
        this.endNode = en;
        this.otherEnds = this.extendTargets = otherPossibleEnds;// || end.nodes;
        //console.log('edgestarter ss', {end, start, sn, en});

        this.startSize = sn.outerSize;
        this.endSize = en.outerSize;
        this.startVertex = sn.vertex as any;
        this.endVertex = en.vertex as any;
        this.startGraph = this.startVertex?.root;
        this.endGraph = this.endVertex?.root;
        this.sameGraph = this.isSameGraph = this.endGraph?.id === this.startGraph?.id;
        //this.firstRenderedStartNode = this.startNode.firstRenderedNode;
        //this.firstRenderedEndNode = this.startNode.firstRenderedNode;
        // this.firstVisibleStart = this.startNode.firstRenderedNode;
        //console.log('edgestarter evs', {end, start, sn, en});
        this.startVertexSize = this.startVertex === sn ? this.startSize : this.startVertex.outerSize;
        this.endVertexSize = this.endVertex === en ? this.endSize : this.endVertex.outerSize;
        this.overlaps = this.startSize?.isOverlapping(this.endSize);
        this.vertexOverlaps = this.startVertexSize?.isOverlapping(this.endVertexSize);
        //console.log('edgestarter end', {end, start, sn, en});
        // how to pick edgeid:
        // using nodeid is useless, as a ref might be hidden and take the node of a class or upper, it must be resolved at conceptual model-level
        // mid = model id
        // NB: mid -> mid is safe for extends, why:
        // if a->b1->c && a->b2->c and both b1,b2 are hidden, extend edges might become both a->c, but in that case is fine to have it only once (filter it in suggestions)
        // mid -> mid                   is safe for package-dependencies for the same reason as class inheritance.
        // mid -> mid                   is not safe for dvalues which might have duplicate references. (DValue.a -> [Object.b, Object.b])
        // mid + (valueindex) -> mid    is safe for everything i think.
        // !!!! REMEMBER, DOTS AND ~ ARE NOT ALLOWED IN ID (css selector char) !!!
        this.id = start.id + ('_' + m1refindex) + '-' + end.id + type;
    }
    /*
    static oneToMany<T1 extends LModelElement = LModelElement, T2 extends LModelElement = LModelElement>(start: T1, ends:T2[]): EdgeStarter<T1, T2>[] {
        let sn = start.node;
        if (!sn) return [];
        let rett: (EdgeStarter | undefined)[] = ends.map( (e) => {
            if(!e) return undefined;
            let en = e.node;
            return en ? new EdgeStarter(start, e, sn as LGraphElement, en) : undefined;
        });
        let ret: (EdgeStarter)[] = rett.filter<EdgeStarter>(function(e: EdgeStarter|undefined): e is EdgeStarter { return !!e });
        // let ret: (EdgeStarter)[] = rett.filter<EdgeStarter>((e): (e is EdgeStarter) => { return !!e });
        return ret;
    }*/
}

@RuntimeAccessible('LModel')
export class LModel<Context extends LogicContext<DModel> = any, C extends Context = Context, D extends DModel = DModel> extends LNamedElement {
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    public __raw!: DModel;
    id!: Pointer<DModel, 1, 1, LModel>;
    // static singleton: LModel;
    // static logic: typeof LModel;
    // static structure: typeof DModel;

    // inherit redefine
    parent!: LModel[];
    father!: LModel;
    annotations!: LAnnotation[];
    name!: string;
    namespace!: string;
    // personal
    isMetamodel!: boolean;

    // Metamodel
    packages!: LPackage[];
    models!: LModel[];
    instances!: LModel[];
    dependencies!: LModel[]; // points to other models of the same level
    allDependencies!: LModel[];
    __info_of__dependencies: Info = {type: 'LModel[]',
        txt:'Include other models as prerequisite for this model, it is as if this model is "extending" other models.'};
    __info_of__allDependencies: Info = {type: 'LModel[]', txt:'Same as dependencies, but it solves recursively the dependencies of his dependencies.'};

    // Model
    instanceof?: LModel;
    objects!: LObject[];
    crossObjects!: LObject[];
    roots!: LObject[];

    // utilities to go down in the tree (plural names)
    enums!: LEnumerator[] & Dictionary<DocString<"$name">, LEnumerator>; // alias for enumerators
    enumerators!: LEnumerator[] & Dictionary<DocString<"$name">, LEnumerator>;
    crossEnumerators!: LEnumerator[] & Dictionary<DocString<"$name">, LEnumerator>;
    classes!: LClass[] & Dictionary<DocString<"$name">, LClass>;
    crossClasses!: LClass[] & Dictionary<DocString<"$name">, LClass>;
    operations!: LOperation[];
    parameters!: LParameter[];
    exceptions!: LClassifier[];
    attributes!: LAttribute[];
    references!: LReference[];
    literals!: LEnumLiteral[];
    values!: LValue[];
    allSubAnnotations!: LAnnotation[];
    allCrossSubAnnotations!: LAnnotation[];
    allSubPackages!: LPackage[];
    allCrossSubPackages!: LPackage[];
    allSubObjects!: LObject[];
    allCrossSubObjects!: LObject[];
    allSubValues!: LValue[];
    allCrossSubValues!: LValue[];
    suggestedEdges!: {extend: EdgeStarter[], reference:EdgeStarter[], packageDependencies: EdgeStarter[]}; //, model: EdgeStarter[], package:EdgeStarter[], class:EdgeStarter[]};
    __info_of__suggestedEdges: Info = {type: 'Dictionary<"extend" | "reference" | "packageDependencies" | DmodelName, EdgeStarter[]>', txt: "A map to access all possible kind of edges based on model data." +
            "<br/>extend and reference are the most commonly used for horizontal references (outside the containment tree schema)." +
            "<br/>packageDependencies links packages using classes from other packages." +
            // "<br/>other keys are the names of container data types (mode, package, class, object...) from them to their childrens rendered as Nodes (vertical tree schema)." +
            // todo: implement the commented part as LGrahElement.vertexs.map(v=>{start:v.parentnode.isVertex ? v.parentnode.id : undefined, end:v.id}).filter(e=>e.start) instead. it's a thing of graph more than model.
            "<br/> EdgeStarter is a collection of data useful to start a &lt;Edge /&gt; in JSX."}


    protected generateEcoreJson_impl(c: Context, loopDetectionObj: Dictionary<Pointer, DModelElement> = {}, deep: boolean = true, crossRef: boolean = true): Json {
        if (loopDetectionObj[c.data.id]) return Log.exx('Cannot serialize in ecore, found loop', {loopDetectionObj, c});
        loopDetectionObj[c.data.id] = c.data;
        const json: GObject = {};

        let packages: Json[] = [];
        let isM2 = c.data.isMetamodel;
        if (deep && isM2) {
             packages = (crossRef ? this.get_crossPackages(c) : this.get_packages(c))
                .map(p => p.generateEcoreJson(loopDetectionObj, deep, crossRef));
            // return (context.proxyObject.packages[0])?.generateEcoreJson(loopDetectionObj);
        }

        // keep sub-elements last
        if (packages.length) json[ECoreRoot.ecoreEPackage] = packages;
        if (deep && !isM2) for (let obj of c.proxyObject.roots) { if (!obj.isRoot) continue; json[obj.ecoreRootName] = obj.generateEcoreJson(loopDetectionObj, deep, crossRef); }
        return json; }

    public addPackage(name?: DPackage["name"], uri?: DPackage["uri"], prefix?: DPackage["prefix"]): LPackage { return this.cannotCall("addPackage"); }
    public get_addPackage(context: Context): ((name?: DPackage["name"], uri?: DPackage["uri"], prefix?: DPackage["prefix"]) => LPackage) {
        // console.log("Model.addPackage()", {context, thiss: this});
        return (name?: DPackage["name"], uri?: DPackage["uri"], prefix?: DPackage["prefix"]) => {
            if (m2CreateRefused(context.proxyObject as unknown as LModelElement, 'package', name, 'LModel.addPackage()')) return undefined as any;
            return LPointerTargetable.fromD(DPackage.new(name, uri, prefix, context.data.id, true, DModel));
        }
    }

    package!: LPackage;
    public get_package(c: Context): LPackage { return this.get_packages(c)[0]; }
    public set_package(c: Context): LPackage { return this.cannotSet('package, set packages instead.'); }
    public get_addClass(c: Context): LPackage['addClass'] { return this.get_package(c).addClass; }
    public get_addEnum(c: Context): LPackage['addEnum'] { return this.get_package(c).addEnum; }

    public get_dependencies(c: Context): this['dependencies']{
        return LPointerTargetable.fromPointer(c.data.dependencies);
    }
    public get_allDependencies(c: Context): this['allDependencies']{
        let targets: LModel[] = L.fromArr(c.data.dependencies);
        return U.iterateChildProperties(targets, (e)=>e.dependencies);
        /*let alreadyParsed: Dictionary<Pointer, LModel> = {};
        while (targets.length) {
            let nextTargets = [];
            for (let target of targets){
                if (alreadyParsed[target.id]) continue;
                alreadyParsed[target.id] = target;
                U.arrayMergeInPlace(nextTargets, target.dependencies);
            }
            targets = nextTargets;
        }
        return Object.values(alreadyParsed);*/
    }
    /*public set_dependencies(c: Context): this['dependencies']{
        default setter is fine, should automatically do the difference of pointers and trigger -= or +=
    }*/

    public static namesORDObjectsToID<T extends DPointerTargetable = DPointerTargetable>(a: T): Pointer<T>[];
    public static namesORDObjectsToID<T extends DPointerTargetable = DPointerTargetable>(a: T[]): Pointer<T>[];
    public static namesORDObjectsToID<L extends LPointerTargetable = LPointerTargetable>(a: L): Pointer<LtoD<L>>[];
    public static namesORDObjectsToID<L extends LPointerTargetable = LPointerTargetable>(a: L[]): Pointer<LtoD<L>>[];
    public static namesORDObjectsToID<T extends DPointerTargetable = DPointerTargetable>(a: Pointer<T>): Pointer<T>[];
    public static namesORDObjectsToID<T extends DPointerTargetable = DPointerTargetable>(a: Pointer<T>[]): Pointer<T>[];
    public static namesORDObjectsToID(a: string, namedCandidates: LModelElement[]): Pointer[];
    public static namesORDObjectsToID(a: string[], namedCandidates: LModelElement[]): Pointer[];
    public static namesORDObjectsToID(a: string | LClass | DClass | Pointer, namedCandidates: LModelElement[]): Pointer[];
    public static namesORDObjectsToID(a: (string | LClass | DClass | Pointer)[], namedCandidates: LModelElement[]): Pointer[];
    public static namesORDObjectsToID<T extends DPointerTargetable = DPointerTargetable>(a: orArr<(string | T | Pointer<T>)>): Pointer<T>[];
    // return the first array parameter converted in an array of pointers. The second parameter is the scope where names are allowed to match. if empty all class.names will fail mapping to id's.
    // second parameter is mandatory when the array contain names, to prevent looking into class names of different models.
    public static namesORDObjectsToID<T extends DPointerTargetable = DPointerTargetable>(targets: orArr<(string | T | Pointer<T>)>, namedCandidates?: LModelElement[]): Pointer<T>[] {
        // let targets = any[] = (!Array.isArray(targets0)) ? targets0 : [targets0];
        if (!targets) return [];
        let ret: Pointer<T>[] = [];
        let state: DState = store.getState();
        if (targets && !Array.isArray(targets)) targets = [targets];
        let dnamedcandidates: DNamedElement[] = namedCandidates ? DPointerTargetable.fromArr(namedCandidates as any) as DNamedElement[] : [];
        let dAllowedNamesMap: Dictionary<DocString<"name">, Pointer<T>> = (dnamedcandidates as any[]).reduce( (acc, val) => { acc[val.name] = val.id; return acc; }, {});
        //let dtargets: DNamedElement[] = targets ? DPointerTargetable.fromArr(targets) as DNamedElement[] : [];
        let tmp: Pointer<T> | undefined;
        for (let target of targets) {
            // try as name
            tmp = dAllowedNamesMap[target as string];
            if (tmp) { ret.push(tmp); continue; }
            // try as $name
            tmp = dAllowedNamesMap["$" + target as string];
            if (tmp) { ret.push(tmp); continue; }
            // try as id
            let d: DNamedElement = DPointerTargetable.from(target as Pointer, state);
            if (d && dAllowedNamesMap[d.name]) { ret.push(target as Pointer<T>); continue; }
            Log.ww("namesORDObjectsToID() could not resolve name:", {name: target, namedCandidates, targets});
        }
        return ret;
    }

    // The inherited LPointerTargetable.get_name reads proxyObject.$name first, which on a model is the
    // _defaultGetterM1 / _defaultGetterM2 scan of every sub-object's name, and then discards the result
    // (its className is never 'LValue', model CLAUDE.md §3.13). Same value, without the scan (P-2026-10-21-0030).
    protected get_name(c: Context): this['name'] {
        return c.data.name || c.data.className;
    }

    _defaultGetter(c: Context, key: string): any {
        //console.log("$getter 000", {key, ism1:!c.data.isMetamodel, ism:c.data.isMetamodel, data:c.data});
        if (!c.data.isMetamodel) return this._defaultGetterM1(c, key);
        return this._defaultGetterM2(c, key);
    }
    _defaultGetterM2(c: Context, key: string): any{
        if ((TargetableProxyHandler.childKeys[key[0]])){
            // look for m1 matches
            let k = key.substring(1).toLowerCase();
            let s = store.getState();

            for (let subelement of this.get_allSubPackages(c, s)){
                let n = subelement.__raw.name;
                if (n && n.toLowerCase() === k) return subelement;
            }
            for (let subelement of this.get_classes(c, s)){
                let n = subelement.__raw.name;
                if (n && n.toLowerCase() === k) return subelement;
            }
        }
        return this.__defaultGetter(c, key);
        // Log.ee("Could not find property " + key + " on MetaModel", {c, key});
    }
    _defaultGetterM1(c: Context, key: string): any{
        // if m1.$m1RootObjectName then --> return that root object
        // if m1.$m1ObjectName then --> return that sub object nested somewhere in the model.
        // if m1.$m2classname"s" then --> this.instancesOf("m2classname")
        // if m1.$m2classname then ---> m2.$m2classname (lower priority, if there are 2 metaclasses differing only by final s,
        // the one with 1 more final "s" if shadowed by the instances of the one with 1 less final "s",
        // in that case you can access the shadowed one through m1.instanceof.$classnames
        // priorities: 1) m1 name natch --> m1object. 2) m2 exact name match --> m2item, 3) m2 name+"s" match --> instances
        // to access m2 classes within a package, need to navigate it like model.$packagename.Ssubcpackagename.$classname,
        // path + "s" won't work in that case, and need to use this.getInstancesOf instead
        if (TargetableProxyHandler.childKeys[key[0]]){
            // look for m1 matches
            let deepmatch: LObject | undefined;
            const caseSensitive = true;
            let k = key.substring(1);
            if (!caseSensitive) k = k.toLowerCase();

            const directSubObjects: Dictionary<Pointer, boolean> = U.objectFromArrayValues(c.data.objects);
            for (let subobject of this.get_allSubObjects(c)){
                let n = subobject.name;
                if (!caseSensitive) n = n.toLowerCase();
                if (!n || n !== k) continue;
                // A0) perfect match with direct child object
                if (directSubObjects[subobject.id]) return subobject;
                else if (!deepmatch) deepmatch = subobject;
            }
            // A1) match with deep sub-object
            if (deepmatch) return deepmatch;

            // look for m2 matches
            let m2: LModel | undefined = this.get_instanceof(c);
            if (!m2) return Log.ee("Could not find m1 match for data.$name. And the metamodel is missing, so cannot get instances by type.", {c, key, m2});
            let m2item: LClass | LPackage;
            // check for a perfect m2 name match and return it
            m2item = (m2 as GObject)[key];
            if (m2item) return m2item; //this.instancesOf(key);
            if (!m2) Log.ee("Could not find property " + key + " on M1 Model", {c, key, m2});
            // if not a perfect name match, i try name+s match for instances
            if (key[key.length - 1] === "s") {
                let key1 = key.substring(0, key.length - 1);
                m2item = (m2 as GObject)[key1];
                if (m2item) {
                    // return this.get_instancesOf(c)(m2item as LClass);
                    if (m2item.className === "DClass") return (m2item as LClass).instances.filter(o=>o.model.id === c.data.id);
                    else return Log.ee("Could not get instances of " + key1 + ".", {c, key, m2, className:m2item.className});
                }
            }
            if (!m2) return Log.ee("Could not find any sub-element with name " + key + " on M1 or M2 Models", {c, key, m1: c.data, m2});
        }

        return this.__defaultGetter(c, key);
    }
    private static otherObjectsTemp: Dictionary<DocString<"className">, LObject[]> = undefined as any;
    private static otherObectsAccessedKeys: DocString<"className">[] = [];
    // public otherObjectsSetup(){ LModel.otherObjectsTemp = undefined; LModel.otherObectsAccessedKeys = []; }
    otherObjects!: (excludeInstances: orArr<(string | LClass | Pointer)>, excludeSubclasses?: boolean)=>LObject[];
    otherInstances!: (excludeInstances: orArr<(string | LClass | Pointer)>, excludeSubclasses?: boolean)=>LObject[];
    __info_of__otherObjects: Info = {type:"(...excludeInstances: (string|LClass|Pointer)[], excludeSubclasses: boolean = false)=>LObject[]", txt:<div>Alias for this.otherInstances.</div>};
    __info_of__otherInstances: Info = {type:"(...excludeInstances: (string|LClass|Pointer)[], excludeSubclasses: boolean = false)=>LObject[]", txt:<div>Read this.instancesOf documentation first.
            <br/>Retrieves all the objects not obtained between previous calls of this.instancesOf and the last call of this method.
            <br/>Meaning calling it twice without any instancesOf in between, it will return all objects.</div>};

    public get_otherObjects(c: Context): (excludeInstances: orArr<(string | LClass | Pointer)>, excludeSubclasses?: boolean)=>LObject[]{
        return this.get_otherInstances(c); }
    public get_otherInstances(c: Context): (excludeInstances: orArr<(string | LClass | Pointer)>, excludeSubclasses?: boolean)=>LObject[]{
        // todo:
        return (excludeInstances: orArr<(string | LClass | Pointer)>, includeSubclasses: boolean = false)=>{
            let ret: LObject[];
            this.get_instancesOf(c)(excludeInstances, includeSubclasses) // and drop the result
            if (!LModel.otherObjectsTemp) { ret = this.get_allSubObjects(c); }
            else {
                let dict = {...LModel.otherObjectsTemp};
                for (let key of LModel.otherObectsAccessedKeys) delete dict[key];
                delete (LModel as any).otherObjectsTemp;
                delete (LModel as any).otherObectsAccessedKeys;
                ret = Object.values(dict).flat();
            }
            return ret;
        }
    }
    // not meant to be called directly.
    private _populateOtherObjects(c:Context, classes?: LClass[]): void {
        // from names, DClass and ptrs, make them only ptrs. all classes of this model are valid name targets.
        // nb: cannot optimize getting only instantiated classes from this.get_allSubObjects because if a class have 0 instances should have an empty array instead of undefined (risk jsx crash)
        let state: DState = store.getState();
        let dinstancetypes: DClass[] = (classes || this.get_classes(c, state)).map(c => c.__raw);
        let namemap: Dictionary<DocString<"className">, DClass> = {};
        namemap = dinstancetypes.reduce( (acc, current) => { namemap[current.name] = current; return namemap; }, namemap);
        let idtoname: Dictionary<Pointer, string> = {};
        for (let n in namemap) {idtoname[namemap[n].id] = n; }
        // make it more general, first make a dictionary holding all selected types as keys, including "_other"
        // then a SEPARATE (split this) function to return only the selected keys, merging the subarrays in the global naming instance map.
        LModel.otherObjectsTemp = {};
        LModel.otherObectsAccessedKeys = [];
        // part 1: i add empty arrays for all instances, but not include shapeless objects.
        for (let name in namemap) { LModel.otherObjectsTemp[name] = []; } //LPointerTargetable.fromPointer(namemap[name].instances); }
        // part 2: for shapeless objs too
        LModel.otherObjectsTemp[undefined as any] = [];
        let allObjects: LObject[] = this.get_allSubObjects(c, state);
        // part 3: now i populate the Model.otherObjectsTemp dictionary arrays
        for (let o of allObjects) {
            // if (o.__instanceof) continue;
            let name: string = idtoname[o.__raw.instanceof || ''];
            if (!LModel.otherObjectsTemp[name]) {
                LModel.otherObjectsTemp[name] = [o];
                Log.eDevv("model._populateOtherObjects() this case should never happen", {name, o, allObjects, namemap, idtoname});
            }
            else LModel.otherObjectsTemp[name].push(o);
        }
    }

    public instancesOf(instancetypes0: orArr<(string | LClass | Pointer)>, includeSubclasses: boolean = false): LObject[]{ return this.cannotCall("instancesOf"); }
    public __info_of__instancesOf: Info = {type: "(instancetypes: orArr<(string | LClass | Pointer)>, includeSubclasses: boolean = false) => LObject[]",
        txt:<div>Retrieves all objects instancing a target class.
            <br/>The first parameter is the targeted class, which can be his name, pointer or object.
            <br/>The second parameter tells if instances of his subclasses needs to be retreieved as well.</div>
    }
    // M1
    /// DANGER: after each usage need to call .otherInstances() or the data is cached and not updated.
    public get_instancesOf(c:Context): (this["instancesOf"]){
        if (c.data.isMetamodel) { return (...a:any) => { Log.ww("cannot call instancesOf() on a metamodel"); return []; } }
        return (instancetypes0: orArr<(string | LClass | Pointer)>, includeSubclasses: boolean = false): LObject[] => {
            let state: DState = store.getState();
            let classes = this.get_classes(c, state);
            if (!LModel.otherObjectsTemp) this._populateOtherObjects(c, classes);
            if (!Array.isArray(instancetypes0)) instancetypes0 = [instancetypes0];
            // from names, DClass and ptrs, make them only ptrs. all classes of this model are valid name targets.
            let instancetypes: Pointer<DClass>[] = LModel.namesORDObjectsToID(instancetypes0, classes) as any;
            let dinstancetypes: DClass[] = DClass.fromPointer(instancetypes, state);
            if (includeSubclasses) {
                let arr: LClass[] = dinstancetypes.map(d => LPointerTargetable.fromD(d));
                for (let c of arr) dinstancetypes.push(...(c.allSubClasses.map(l => l.__raw) || []));
                dinstancetypes = [...new Set(dinstancetypes)];
            }
            let ret: LObject[] = [];
            for (let c of dinstancetypes) {
                let arr: LObject[] = LModel.otherObjectsTemp[c.name]; // ?.r; // force update.
                // update with .r is pointless because the array itself would need updating. elements might be removed/inserted if a call to .otherObjects() was skipped
                if (!arr || !arr.length) continue;
                ret.push(...arr);
                LModel.otherObectsAccessedKeys.push(c.name);
            }
            return ret;
        }
    }
/*
* instanceof === some class -> instantiate object and forces to conform to that class
instanceof === null  --> shapeless object
instanceof === undefined or missing  --> auto-detect and assign the type
 */
    addObject(json: GObject, instanceoff: Pack1<LClass> | DocString<"ClassName"> | undefined | null = undefined, forceCreation: boolean = false): ReturnType<LValue["addObject"]>{ return this.cannotCall("LValue.addObject"); }
    __info_of__addObject: Info = {type: "(json: object, instanceof?: LClass) => LObject",
        txt: "Appends an object instancing \"instanceof\" to the model.\n<br>Setting his own properties, and DValues according to the content of the parameter object."}
    get_addObject(c: Context): ReturnType<LValue["get_addObject"]> { return (LValue.singleton as LValue).get_addObject.call(this, c); }

    instantiableClasses(o?: GObject, loose: boolean = false, eligibleClasses?: LClass[], favoriteMatch?: LClass, allowNotInstantiables: boolean = true):LClass[] { return this.cannotCall("instantiableClasses"); }
    __info_of__instantiableClasses: Info = {type: "(o?: object, loose?: boolean) => LClass[]",
        txt: "List of all classes which can be used to instantiate an object." +
            "\n<br>Abstract and Interface classes are excluded." +
            "\n<br>If the parameter \"o\" is specified, it will filter only the instances conforming to the object schema." +
            "\n<br>Results are sorted from tightest fit to loosest fit." +
            "\n<br>loose parameter set to true makes return instead a list of matching scores of all subclasses.", hidden: true}
    // M1

    get_instantiableClasses(c: Context): this["instantiableClasses"] {
        if (c.data.isMetamodel) { return (...a:any)=> { Log.ww("cannot call instantiableClasses() on a metamodel"); return []; } }
        return (o?: GObject, loose: boolean = false, eligibleClasses?: LClass[], favoriteMatch?: LClass, allowNotInstantiables: boolean = true) =>
            LValue.getInstantiableClasses(this, c, o, loose, eligibleClasses, favoriteMatch, allowNotInstantiables); }


    public get_suggestedEdges(context: Context): this["suggestedEdges"]{
        let ret: this["suggestedEdges"];
        if (context.data.isMetamodel) ret = this.impl_get_suggestedEdgesM2(context);
        else ret = this.impl_get_suggestedEdgesM1(context);

        return ret;
    }

    private impl_get_suggestedEdgesM1(context: Context, state?: DState): this["suggestedEdges"]{
        let ret: this["suggestedEdges"] = {extend: [], reference: [], packageDependencies: []};
        if (context.data.isMetamodel) { Log.ww("cannot call suggestedEdgesM1() on a metamodel"); return ret; }
        if (Debug.lightMode) { return ret; }
        let s: DState = store.getState();
        let values: LValue[] = this.get_allSubValues(context, s);
        let map: Dictionary<DocString<"starting dvalue id">, EdgeStarter[]> = {};
        if (!state) state = store.getState();
        outer:
            for (let lval of values) {
                if (!lval) continue;
                let dval = lval.__raw;
                let values: any[] = dval.values || [];
                // NB: ELiterals can be pointers in L, but string or ordinal numbers in D, but they won't make edges, so i use .__raw
                inner:
                    for (let valindex = 0; valindex < values.length; valindex++) {
                        let v: any = values[valindex];
                        if (!Pointers.isPointer(v, state)) continue inner;
                        let snode = lval.notEdge;
                        if (!snode || !snode.html) continue outer;
                        if (v === dval.id) continue inner; // pointing to itself
                        let ltarget: undefined | LEnumLiteral | LObject = LPointerTargetable.fromPointer(v, state);
                        if (!ltarget) continue;
                        if (ltarget.className !== DObject.cname) continue inner;
                        let enode = ltarget.notEdge;
                        if (!enode || !enode.html) continue inner;
                        if (!map[dval.id]) map[dval.id] = [];
                        map[dval.id].push(new EdgeStarter(lval, ltarget, snode, enode, [], valindex, 'values'));
                    }
            }
        ret.reference = Object.values(map).flat();
        return ret;
    }
    private impl_get_suggestedEdgesM2(context: Context): this["suggestedEdges"]{
        let ret: this["suggestedEdges"] = {extend: [], reference: [], packageDependencies: []};
        if (!context.data.isMetamodel) { Log.ww("cannot call suggestedEdgesM2() on a model"); return ret; }
        let s: DState = store.getState();
        let classes: LClass[] = this.get_classes(context, s);
        let references: LReference[] = Debug.lightMode ? [] : classes.flatMap(c=>c.references);
        ret.reference = references.map( (r) => {
            let sn = r?.notEdge;
            if (!sn) { console.warn('[EdgeDebug] ref', r?.name, 'skipped: no notEdge node'); return undefined; }
            if (!sn.html) { console.warn('[EdgeDebug] ref', r?.name, 'skipped: sn.html is undefined (not rendered yet)'); return undefined; }
            let end = r.type;
            // if (end.id === r.id) return undefined;
            let en = end?.notEdge;
            if (!en) { console.warn('[EdgeDebug] ref', r?.name, 'skipped: end notEdge is undefined'); return undefined; }
            if (!en.html) { console.warn('[EdgeDebug] ref', r?.name, 'skipped: en.html is undefined (target not rendered yet)'); return undefined; }
            //console.log('pre edgestarter', {r, end, sn, en});
            return new EdgeStarter(r, end, sn, en, [], 0, 'association');
        }).filter<EdgeStarter>(function(e):e is EdgeStarter{ return !!e });
        // ret.extend = classes.flatMap( c => EdgeStarter.oneToMany(c, c.extends));

        let alreadyAdded: Dictionary<Pointer, LClass> = {};
        // if A extends B1, B2;    B1 extends C1, C2;    and node B1 is hidden. instead of edge from A to B, i display edge from A~C1, A~C2, A~B2
        function SkipExtendNodeHidden(start: LClass): ({start: LClass, end: LClass, sn: LGraphElement, en: LGraphElement, oth:LGraphElement[]})[] {
            return SkipExtendNodeHidden_recstep(start);
        }
        function SkipExtendNodeHidden_recstep(start: LClass, sn?: LGraphElement, end?: LClass[], startgraphid: Pointer|null = null): ({start: LClass, end: LClass, sn: LGraphElement, en: LGraphElement, oth:LGraphElement[]})[] {
            let ret: {start: LClass, end: LClass, sn: LGraphElement, en: LGraphElement, oth:LGraphElement[]}[] = [] as any;
            // ret.start = start;
            let isRootcall = !startgraphid;
            if (isRootcall) {
                // end classes can get added twice if from a different starting subclass path:
                // in classes.flatMap -> do not initialize the dict, it must be shared and initialized here locally
                alreadyAdded = {[start.id]: start};
                sn = start.nodes.find(node=>filternode(node, null)); // start.notEdge;
                if (!sn || !sn.html) return [];
                startgraphid = sn.graph?.id;
                if (!startgraphid) return [];
                if (!end) end = start.extends;
            }
            if (!end) return [];
            for (let e of end) {
                if (!e) continue;
                let eid = e.id;
                if (alreadyAdded[eid]) continue; // without this there might be duplicates if A extends B1, B2;  and both B1 & B2 extends C
                alreadyAdded[eid] = e;
                let nodes = e.nodes.filter(o=>filternode(o, startgraphid));// let en = e.notEdge; if (en && en.html) { ret.push({start, end:e, sn, en}); continue; }
                if (nodes.length) {
                    ret.push({start, sn:sn as LGraphElement, end:e, en:nodes[0], oth:nodes});
                    continue;
                }
                let secondTierExtends = e.extends;
                ret.push(...SkipExtendNodeHidden_recstep(start, sn, secondTierExtends, startgraphid));
            }
            return ret;
        }
        windoww.SkipExtendNodeHidden = SkipExtendNodeHidden;

        function filternode(c: LGraphElement, startgraphid: Pointer | null): boolean {
            if (!c || !c.rendered) return false;
            let qualify = U.categorizeNode(c);
            if (qualify.edge || qualify.edgepoint || qualify.puregraph) return false;
            if (startgraphid && startgraphid !== c.root?.id) return false;
            return true;
        }
        ret.extend = classes.flatMap( (c) => SkipExtendNodeHidden(c).map(es=>{
            return new EdgeStarter(es.start, es.end, es.sn, es.en, es.oth, 0, 'extend');
        }));

        if (false) ret.extend = classes.flatMap(c => SkipExtendNodeHidden(c)).map( (es) => {
            let otherEdgeEnds = es;/*.start.extendsChain.flatMap(c=>(c?.nodes||[])).filter(c=> {
                if (!c || !c.rendered) return false;
                let qualify = U.categorizeNode(c);
                if (qualify.edge || qualify.edgepoint || qualify.puregraph) return false;
                if (es.sn?.root?.id !== c.root?.id) return false;
                return true;
            }) as LGraphElement[];
*/
            return new EdgeStarter(es.start, es.end, es.sn, es.en, [], 0, 'extend');
        });

        let dependencies: {src:LModelElement, ends: LModelElement[]}[] =
            Debug.lightMode ? [] : [
                ...(classes.map(c=>{ return {src:c, ends:c.superclasses}})),
                ...(references.map(r=> { return {src:r, ends:[r.type]}}))
            ]
        let pkgdependencies: {src: LPackage, sn: LGraphElement, ends: Dictionary<Pointer, {end:LPackage, en:LGraphElement}>}[] = []; // transform form in dictionary to prevent duplicates
        //dependencies.map( d=> { let end = d.end.package; return {src:d.src.package, end, endid:end.id}})

        for (let d of dependencies) {
            let src: LPackage | null = d.src.package;
            if (!src) continue;
            let srcnode: LGraphElement | undefined = src.notEdge;
            if (!srcnode || !srcnode.html) continue;
            let ends: Dictionary<Pointer, {end:LPackage, en:LGraphElement}> = {};
            for (let end of d.ends) {
                let ep: LPackage|null = end.package;
                if (!ep) continue;
                let epnode: LGraphElement | undefined = ep.notEdge;
                if (!epnode || !epnode.html) continue;
                ends[ep.id] = {end:ep, en:epnode};
            }
            pkgdependencies.push( {src, sn:srcnode, ends});
        }
        // todo: check
        ret.packageDependencies = pkgdependencies.flatMap(
            (pd) => ( Object.values(pd.ends).map((end) => new EdgeStarter(pd.src, end.end, pd.sn, end.en, [], 0, 'pkg_dep')))
        );
        return ret;
    }


    protected get_models(context: Context): LModel[] { // todo: should this not be data.instances instead?
        return LModel.fromPointer(context.data.models);
    }
    protected set_models(val: PackArr<this['models']>, context: Context): boolean {
        const list = Pointers.fromArr(val, true);
        const oldList = context.data.models;
        const diff = U.arrayDifference(oldList, list);
        if (diff.added.length + diff.removed.length === 0) return true;
        TRANSACTION(this.get_name(context)+'.models', ()=>{
            SetFieldAction.new(context.data, 'models', list, '', true);
            for (let id of diff.added) {
                if (!id) continue;
                SetFieldAction.new(id, 'father', context.data.id, '', true);
                SetFieldAction.new(id, 'parent', context.data.id, '+=', true);
            }
            for (let id of diff.removed as Pointer<DModelElement>[]) {
                if (!id) continue;
                SetFieldAction.new(id, 'father', undefined, '', true);
                const parent = DPointerTargetable.from(id).parent;
                U.arrayRemoveAll(parent, context.data.id);
                SetFieldAction.new(id, 'parent', parent, '', true);
            }
        })
        return true;
    }

    public duplicate(deep: boolean = true): this { throw new Error("Model.duplicate(): use export/import ecore instead."); }

    set_instanceof(val: Pack1<this["instanceof"]>, c: Context): boolean {
        let ptr = Pointers.from<DNamedElement>(val as any);// as (undefined | Pointer<DNamedElement>);
        if (c.data.instanceof === ptr) return true;
        TRANSACTION(this.get_name(c)+'.instanceof', ()=>{
            SetFieldAction.new(c.data.id, "instanceof", ptr, undefined, true);
            // update father's collections (pointedby's here are set automatically)
            const old = c.data.instanceof;
            ptr && SetFieldAction.new(ptr as any, "instances", c.data.id, '+=', true);
            old && SetFieldAction.new(old as any, "instances", c.data.id, '-=', true);
        }, this.get_instanceof(c)?.fullname, LPointerTargetable.wrap(ptr)?.fullname)
        return true; }
    protected get_instanceof(c: Context): this["instanceof"] {
        return c.data.instanceof ? LPointerTargetable.fromPointer(c.data.instanceof) : undefined;
    }

    protected set_name(val: this['name'], c: Context): boolean {
        if (c.data.name === val) return true;
        const models: LModel[] = LModel.fromPointer(store.getState()['models']);
        if (models.filter((model) => { return model.name === val }).length > 0) {
            toast.error(`Model name "${val}" is already taken`, {
                title: 'Validation failed',
                action: { label: 'View errors →', onClick: () => { /* TODO: wire to errors panel when available */ } },
            });
        } else {
            TRANSACTION(this.get_name(c)+'.name', ()=>{
                SetFieldAction.new(c.data, 'name', val, '', false);
            }, undefined, val)
            // Update tab title text content - using textContent preserves CSS pseudo-elements (::before icon)
            let tab = document.querySelector('#rc-tabs-2-tab-'+c.data.id+' > .drag-initiator > .active-on-mouseenter');
            if (tab) tab.textContent = val;
        }
        return true;
    }
    protected get_children_idlist(context: Context): Pointer<DAnnotation | (DPackage|DObject), 1, 'N'> {
        let children: Pointer<(DPackage|DObject), 0, 'N', (LPackage|LObject)>;
        if(context.data.isMetamodel) children = context.data.packages;
        else children = context.proxyObject.allSubObjects.map(o => o.id);
        return [...super.get_children_idlist(context) as Pointer<DAnnotation | (DPackage|DObject), 1, 'N'>,
            ...children];
    }

    protected get_isMetamodel(context: Context): this['isMetamodel'] {
        return !!context.data.isMetamodel;
    }
    protected set_isMetamodel(val: this['isMetamodel'], c: Context): boolean {
        val = U.fromBoolString(val);
        if (!!c.data.isMetamodel === val) return true;
        TRANSACTION(this.get_name(c)+'.isMetamodel', ()=>{
            SetFieldAction.new(c.data, 'isMetamodel', val, '', false);
        }, c.data.isMetamodel, val)
        return true;
    }

    protected get_crossObjects(context: Context): this["objects"] { return this.get_objects(context, true); }
    protected get_objects(context: Context, includeCrossReferences: boolean = false): this['objects'] {
        let ret: LObject[] = context.data.objects.map((pointer) => LPointerTargetable.from(pointer));
        if (includeCrossReferences) U.arrayMergeInPlace(ret, context.proxyObject.allDependencies.flatMap(dep=>dep.objects));
        return ret;
    }
    protected get_crossPackages(context: Context): this["packages"] { return this.get_packages(context, true); }

    protected get_packages(context: Context, includeCrossReferences: boolean = false): this["packages"] {
        if (!context.data.isMetamodel) { return context.data.instanceof ? (this.get_instanceof(context) as LModel).packages : []; }
        let ret: LPackage[] = context.data.packages.map((pointer) => LPointerTargetable.from(pointer));
        if (includeCrossReferences) U.arrayMergeInPlace(ret, context.proxyObject.allDependencies.flatMap(dep=>dep.packages));
        ret = U.arrayUnique(ret.filter(e=>!!e).map(e=>e.id))
            .map(e=>LPointerTargetable.fromPointer(e));
        return ret;
    }

    protected set_packages(val: PackArr<this["packages"]>, c: Context): boolean {
        const list = Pointers.fromArr(val, true);
        const oldList = c.data.packages;
        const diff = U.arrayDifference(oldList, list);
        if (diff.added.length + diff.removed.length === 0) return true;
        // console.log('setpackages', diff);
        TRANSACTION(this.get_name(c)+'.packages', ()=>{
            SetFieldAction.new(c.data, 'packages', list, "", true);
            for (let id of diff.added) {
                if (!id) continue;
                SetFieldAction.new(id, 'father', c.data.id, '', true);
                SetFieldAction.new(id, 'parent', c.data.id, '+=', true);
            }
            for (let id of diff.removed as Pointer<DModelElement>[]) {
                if (!id) continue;
                SetFieldAction.new(id, 'father', undefined, '', true);
                const parent = DPointerTargetable.from(id).parent;
                U.arrayRemoveAll(parent, c.data.id);
                SetFieldAction.new(id, 'parent', parent, '', true);
            }
        })
        return true;
    }

    protected get_crossRoots(context: Context): this["roots"] { return this.get_roots(context, true); }
    // `objects` lists every instance of the model, the nested ones too (R-NEST-1): a root is an
    // instance whose father is a model. Read through `father` and not `isRoot`, which throws on a
    // father that no longer resolves.
    protected get_roots(context: Context, includeCross: boolean = false): this["roots"] {
        return this.get_objects(context, includeCross).filter((o: LObject) => o?.father?.className === DModel.cname);
    }
    protected get_root(context: Context, includeCross: boolean = false): this["roots"][0] {
        return this.get_roots(context, includeCross)[0];
    }

    protected get_crossClasses(c: Context, s?: DState): this["classes"] { return this.get_classes(c, s, true); }
    protected get_classes(c: Context, s?: DState, includeCross: boolean = false): this["classes"] {
        let key = 'classes';
        let crossKey = 'crossClasses';
        let kind = DClass;
        if (!c.data.isMetamodel) {
            if (!c.data.instanceof) return [] as any;
            let meta = this.get_instanceof(c) as GObject<LModel>;
            if (includeCross && c.data.dependencies.length) return meta[crossKey];
            return meta[key];
        }
        return this._getallSub(c, s, kind, includeCross);
    }
    protected get_crossReferences(c: Context, s?: DState): this["references"] { return this.get_references(c, s, true); }
    protected get_references(c: Context, s?: DState, includeCross: boolean = false): this["references"] {
        let key = 'references';
        let crossKey = 'crossReferences';
        let kind = DReference;
        if (!c.data.isMetamodel) {
            if (!c.data.instanceof) return [] as any;
            let meta = this.get_instanceof(c) as GObject<LModel>;
            if (includeCross && c.data.dependencies.length) return meta[crossKey];
            return meta[key];
        }
        return this._getallSub(c, s, kind, includeCross);
    }

    protected get_crossEnums(context: Context): this["enums"] { return this.get_enumerators(context, undefined, true); }
    protected get_enums(context: Context): this["enums"] {
        if (!context.data.isMetamodel) { return context.data.instanceof ? (this.get_instanceof(context) as LModel).enumerators : [] as any; }
        return this.get_enumerators(context, undefined, false);
    }

    protected get_crossEnumerators(context: Context, s?: DState): this["enums"] { return this.get_enumerators(context, s, true); }
    protected get_enumerators(c: Context, s?: DState, includeCross:boolean = false): this["enums"] {
        let key = 'enumerators';
        let crossKey = 'crossEnumerators';
        let kind = DEnumerator;
        if (!c.data.isMetamodel) {
            if (!c.data.instanceof) return [] as any;
            let meta = this.get_instanceof(c) as GObject<LModel>;
            if (includeCross && c.data.dependencies.length) return meta[crossKey];
            return meta[key];
        }
        return this._getallSub(c, s, kind, includeCross);
    }
    protected get_allCrossSubPackages(c: Context, s?: DState): this["allCrossSubPackages"] { return this.get_allSubPackages(c, s, true); }

    protected get_allSubPackages(c: Context, s?: DState, includeCross: boolean = false): this["allSubPackages"] {
        let key = 'allSubPackages';
        let crossKey = 'allCrossSubPackages';
        let kind = DPackage;
        if (!c.data.isMetamodel) {
            if (!c.data.instanceof) return [] as any;
            let meta = this.get_instanceof(c) as GObject<LModel>;
            if (includeCross && c.data.dependencies.length) return meta[crossKey];
            return meta[key];
        }
        return this._getallSub(c, s, kind, includeCross);
        /*state = state || store.getState();
        let tocheck: Pointer<DPackage>[] = context.data.packages || [];
        let checked: Dictionary<Pointer, DPackage> = {};
        while (tocheck.length) {
            let newtocheck: Pointer<DPackage>[] = [];
            for (let ptr of tocheck) {
                if (checked[ptr]) throw new Error("loop in packages containing themselves");
                let dpackage: DPackage = DPointerTargetable.from(ptr, state);
                checked[ptr] = dpackage;
                U.arrayMergeInPlace(newtocheck, dpackage?.subpackages);
            }
            tocheck = newtocheck;
        }
        let darr: DPackage[] = Object.values(checked);
        let larr: LPackage[] & Dictionary<DocString<"$name">, LPackage> = LPointerTargetable.fromArr(darr, state);
        U.toNamedArray(larr, darr);
        return larr;*/
    }

    protected get_allCrossSubValues(c: Context, s?: DState): this["allCrossSubValues"] { return this.get_allSubValues(c, s, true); }
    protected get_allSubValues(c: Context, s?: DState, includeCross?:boolean): this["allSubValues"] { return this._getallSub(c, s, DValue, includeCross); }
    // allCrossSubAnnotations!: LAnnotation[];     allCrossSubPackages!: LPackage[];     allCrossObjects!: LObject[];     allCrossSubValues!: LValue[];
    protected get_allCrossSubObjects(c: Context, s?: DState): this["allCrossSubObjects"] { return this.get_allSubObjects(c, s, true); }

    protected get_allSubObjects(c: Context, s?: DState, includeCross?:boolean): this["allSubObjects"] {
        return this._getallSub(c, s, DObject, includeCross);
    }
    protected _getallSub(context: Context, state: DState|undefined, kind: Any<typeof DModelElement>, includeCross?:boolean): any[]&Dictionary<any, any> {
        state = state || store.getState();
        let darr = Selectors.getAll(kind, undefined, state, true, false) as DModelElement[];

        //console.log('get_allSubPackages', {includeCross, kind});
        // console.log("gao", {darr:[...darr]});
        let larr = [];
        // let validModels = includeCross ? [c.data.id, ...c.data.dependencies] : [c.data.id];
        let allDeps = includeCross ? this.get_allDependencies(context) : [];
        let allDepPtrs = allDeps.map(m=>m.id);
        for (let i = 0; i < darr.length; i++){
            let l = LPointerTargetable.fromD(darr[i]);
            if (!l) continue;
            let lmodel = l.model;
            // Log.exDev(!lmodel, "missing model in model element", {l, context}); normal for primitive types in "m3"
            if (!lmodel) continue;
            let lmodelid = l.model.id;
            if (lmodelid === context.data.id || includeCross && allDepPtrs.includes(lmodelid)) {
                larr.push(l);
            }
            darr[i] = undefined as any;
            continue;
        }
        // console.log("gao", {darr:[...darr], larr});
        darr = darr.filter(d=>!!d);
        // console.log("gao", {darr, larr});
        U.toNamedArray(larr, darr);
        return larr;
    }

    public getPackageByUri(uri: string): LPackage | undefined { return this.cannotCall("getPackageByUri"); }
    protected get_getPackageByUri(context: Context): this["getPackageByUri"] {
        return (uri: string)=>context.proxyObject.allSubPackages.filter((p)=>p.uri === uri)[0]; }


    /* See src/api/persistance/save.ts */

    protected get_attributes(context: Context): this['attributes'] {
        if (!context.data.isMetamodel) { return context.data.instanceof ? (this.get_instanceof(context) as LModel).attributes : []; }
        return context.proxyObject.classes.flatMap(c => c.attributes);
    }

    protected get_literals(context: Context): this['literals'] {
        if (!context.data.isMetamodel) { return context.data.instanceof ? (this.get_instanceof(context) as LModel).literals : []; }
        return context.proxyObject.enumerators.flatMap(e => e.literals);
    }

    protected get_values(context: Context): this['values'] {
        return context.proxyObject.objects.flatMap(o => o.features);
    }

    public getClassByNameSpace(namespacedclass: string): LClass | undefined { return this.cannotCall("getClassByNameSpace"); }
    protected get_getClassByNameSpace(context: Context): this["getClassByNameSpace"] {
        if (!context.data.isMetamodel) { return context.data.instanceof ? (this.get_instanceof(context) as LModel).getClassByNameSpace : undefined as any; }
        return (namespacedclass: string): LClass | undefined => {
            let pos = namespacedclass.lastIndexOf(":");
            let pkguri = namespacedclass.substring(0, pos);
            let classname = namespacedclass.substring(pos+1);
            let pkg: LPackage | undefined = this.get_getPackageByUri(context)(pkguri);
            if (!pkg) return undefined;
            // return pkg["@" + classname];
            return pkg.classes.filter((c) => c.name === classname)[0];
        };
    }

    getClassByName(name: string): LClass | null { return this.cannotCall('getClassByName'); }
    getEnumByName(name: string): LEnumerator | null { return this.cannotCall('getEnumByName'); }
    get_getEnumByName(c: Context): (name: string) => LEnumerator | null {
        return (name: string) => { return this._impl_getByName(this.get_enumerators(c), name) as LEnumerator; }
    }
    get_getClassByName(c: Context): (name: string) => LClass | null {
        return (name: string) => { return this._impl_getByName(this.get_classes(c), name) as LClass; }
    }
    _impl_getByName(collection: Dictionary<string, LModelElement> & any[], name: string, caseSensitive: boolean = false): LModelElement | null {
        // The named-array convention is "$" + name, in all three places that build one:
        // `U.toNamedArray` (common/U.tsx), `LPackage.get_classes` and
        // `LPackage.get_enumerators`. Looking up the bare key could never hit (R-M2-2,
        // docs/discovery/discovery_2026-08-30_uniqueness_m2.md §4.1).
        //
        // The lookup itself lives in `model/nameLookup.ts` since A4: this file is not
        // importable under the test bench, so while the body was here it could only be
        // asserted on as source text — and a regex over a body does not notice a tie-break
        // being inverted or a write creeping back in. Exact-first, case-insensitive
        // fallback, last-match-wins and the read-only guarantee are all unchanged.
        return lookupNamedEntry<LModelElement>(collection, name, caseSensitive);
    }

}
RuntimeAccessibleClass.set_extend(DNamedElement, DModel);
RuntimeAccessibleClass.set_extend(LNamedElement, LModel);


@RuntimeAccessible('DFactory_useless_')
export abstract class DFactory_useless_ extends DModelElement { // DModelElement
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    // static singleton: LFactory_useless_;
    // static logic: typeof LFactory_useless_;
    // static structure: typeof DFactory_useless_;

    // inherit redefine
    id!: Pointer<DFactory_useless_, 1, 1, LFactory_useless_>;
    parent: Pointer<DModelElement, 0, 'N', LModelElement> = [];
    father!: Pointer<DModelElement, 1, 1, LModelElement>;
    annotations: Pointer<DAnnotation, 0, 'N', LAnnotation> = [];
    // personal
    ePackage: Pointer<DPackage, 1, 1, LPackage> = '';
    abstract create(DClass: DClass): DObject;
    abstract createFromString(eDataType: DDataType, literalValue: string): EJavaObject;
    abstract convertFromString(eDataType: DDataType, instanceValue: EJavaObject): string;
    // ********************** my additions inherited ********************* //
    // ********************** my additions personal ********************** //
}
@RuntimeAccessible('LFactory_useless_')
export abstract class LFactory_useless_<Context extends LogicContext<DFactory_useless_> = any, C extends Context = Context>  extends LModelElement {
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    public __raw!: DFactory_useless_;
    id!: Pointer<DFactory_useless_, 1, 1, LFactory_useless_>;
    // static singleton: LFactory_useless_;
    // static logic: typeof LFactory_useless_;
    // static structure: typeof DFactory_useless_;

    // inherit redefine
    parent!: LModelElement[];
    father!: LModelElement;
    annotations!: LAnnotation[];
    // personal
    ePackage!: LPackage;
    abstract create(DClass: DClass): DObject;
    abstract createFromString(eDataType: DDataType, literalValue: string): EJavaObject;
    abstract convertFromString(eDataType: DDataType, instanceValue: EJavaObject): string;
    // ********************** my additions inherited ********************* //
    // ********************** my additions personal ********************** //
}

// DModelElement.subclasses.push('DFactory_useless_'); // because it's abstract and cannot be used as a value, it's pure type definition
// DModelElement.subclasses.push('LFactory_useless_'); // because it's abstract and cannot be used as a value, it's pure type definition
// RuntimeAccessibleClass.set_extend(DModelElement, DFactory_useless_);
// RuntimeAccessibleClass.set_extend(LModelElement, LFactory_useless_);

@RuntimeAccessible('EJavaObject')
export class EJavaObject{

}// ??? EDataType instance?


@RuntimeAccessible('DMap')
export class DMap extends RuntimeAccessibleClass { // DPointerTargetable
    // static logic: typeof LModelElement;
    // static structure: typeof DModelElement;
    // static singleton: LModelElement;
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    __isDMap!: true;
    constructor() {
        super();
    }

    // id!: Pointer<DModelElement, 1, 1, LModelElement>;
}

@RuntimeAccessible('LMap')
export class LMap<Context extends LogicContext<DMap> = any, C extends Context = Context>  extends LPointerTargetable {
    // static logic: typeof LModelElement;
    // static structure: typeof DModelElement;
    // static singleton: LModelElement;
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    __isLMap!: true;
    // id!: Pointer<DModelElement, 1, 1, LModelElement>;

    get_getByFullPath(c: Context): this['getByFullPath'] { return this.wrongAccessMessage('LMap.getByFullPath'); }
}
RuntimeAccessibleClass.set_extend(DPointerTargetable, DMap as any);
RuntimeAccessibleClass.set_extend(LPointerTargetable, LMap);


@Leaf
@RuntimeAccessible('DObject')
export class DObject extends DModelElement { // extends DNamedElement, m1 class instance
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];

    // inherit redefine
    annotations!: never[];
    id!: Pointer<DObject, 1, 1, LObject>;
    parent: Pointer<DModel | DValue, 0, 'N', LModel | LValue> = [];
    father!: Pointer<DModel, 1, 1, LModel> |  Pointer<DValue, 1, 1, LValue>;
    // annotations: Pointer<DAnnotation, 0, 'N', LAnnotation> = [];
    name!: string;
    initialName!: string;  // auto-generated at creation, immutable through normal API. Used as fallback display name when identity slot is empty.

    // personal
    instanceof?: Pointer<DClass>; // actually nullable now, but takes too much type refactoring. be careful to check if it's present
    features: Pointer<DValue>[] = [];

    partial!: boolean | undefined;

    /** The auto-name, resolved in the namespace the M1 rule actually uses.
     *
     *  `DPointerTargetable.defaultname` (joiner/classes.ts:1455) builds the taken-name set from
     *  `lfather.childNames`, which for a CONTAINMENT slot is EMPTY: `LValue` does not override
     *  `get_children_idlist`, so the base `get_childNames` finds nothing and
     *  `U.increaseEndingNumber` never leaves `_0`. Every nested instance of a slot was therefore
     *  born `<Metaclass>_0`, and two `Add` without a rename produced two objects genuinely
     *  carrying the same name. Roots are immune because a `DModel` father does populate that
     *  namespace. Measured in `docs/discovery/discovery_2026-09-01_unq1_duplicate_name.md`
     *  §1(c), §5 and §6.
     *
     *  `getNamespaceOf` (nameUniqueness.ts:168) is the single place the M1 scope is decided, and
     *  it already descends a `DValue` father through the slot's `values` — pending creates of the
     *  current tick included. So the slot case is routed through it and handed to the predicate
     *  form of `defaultname`. `get_children_idlist` is NOT widened: what "child" means for
     *  `LValue` is unchanged for every other reader (that was candidate C1 of the report's §7,
     *  and it is not taken here). Since #174 (R-NEST-5) `LValue.get_children_idlist` does list
     *  the values a slot owns, for the delete cascade; the slot case here still reads
     *  `getNamespaceOf`, so the auto-name is unchanged.
     *
     *  A model father keeps the existing path, byte for byte.
     */
    private static autoName(father?: DObject["father"], instanceoff?: DObject["instanceof"]): string {
        const prefixOf = (meta: LNamedElement) => (meta?.name || "obj") + "_";
        // Mirrors the guard `defaultname` applies before wrapping: Pointer or D-object only.
        const wrappable = !!father && (typeof father === "string" || !!(father as GObject).className);
        const lfather: GObject | null = wrappable ? (LPointerTargetable.wrap(father as any) as any) : null;
        // The L-proxy reports the D-layer className, never the L-name (CLAUDE.md §3.13).
        if (lfather && lfather.className === DValue.cname) {
            const meta = instanceoff ? LPointerTargetable.from(instanceoff as Pointer) : null;
            const taken = new Set<string>();
            for (const sibling of getNamespaceOf(lfather as any)) {
                const n = sibling && (sibling as GObject).name;
                if (n) taken.add(n as string);
            }
            return U.increaseEndingNumber(prefixOf(meta as any) + '0', false, false, (candidate: string) => taken.has(candidate));
        }
        return this.defaultname(prefixOf, father, instanceoff);
    }

    public static new(instanceoff?: DObject["instanceof"], father?: DObject["father"], fatherType?: typeof DModel | typeof DValue, name?: DNamedElement["name"], persist: boolean = true): DObject {
        // Compute the default name (auto-generated, per-father unique within sibling scope)
        const computedDefaultName = this.autoName(father, instanceoff);
        if (!name) name = computedDefaultName;
        let ret = new Constructors(new DObject('dwc'), father, persist, fatherType).DPointerTargetable().DModelElement()
            .DNamedElement(name).DObject(instanceoff).end((d) => DObject.listInModel(d, fatherType));
        // initialName: always the auto-generated default, regardless of the explicit `name` parameter.
        // This is the immutable "auto-name" that acts as fallback when the identity slot is empty.
        ret.initialName = computedDefaultName;
        return ret;
    }

    public static new3(ptrs:Partial<ObjectPointers>, then:(d:DObject, c: Constructors)=>void, fatherType?: typeof DModel | typeof DValue, persist: boolean = true): DObject{
        const computedDefaultName = this.autoName(ptrs.father, ptrs.instanceof);
        if (!ptrs.name) ptrs.name = computedDefaultName;
        let ret = new Constructors(new DObject('dwc'), ptrs.father, persist, fatherType, ptrs.id)
            .DPointerTargetable().DModelElement()
            .DNamedElement(ptrs.name).DObject(ptrs.instanceof).end((d, c) => { DObject.listInModel(d, fatherType); then?.(d, c); });
        ret.initialName = computedDefaultName;
        return ret;
    }

    /** A DObject born in a slot is listed by its model too (R-NEST-1); the constructor registers it in the
     *  slot's `values` only (joiner/classes.ts:786-792). Queued as a persist callback, like the constructor's
     *  own `objects '+='` for a root, so it lands after the create and the reducer writes the `pointedBy`
     *  entry (a SetFieldAction issued after `new3` returns was measured landing without it).
     *  Skipped when the slot's model is not in the store yet: a creator that builds a whole new model (the
     *  XMI import, XMIService.ts:1074) writes that list itself, and a second '+=' would duplicate it. */
    private static listInModel(d: DObject, fatherType?: typeof DModel | typeof DValue): void {
        if (fatherType?.cname !== DValue.cname || !d.father) return;
        const idlookup = store.getState().idlookup as GObject;
        let e: GObject | undefined = idlookup[d.father];
        for (let i = 0; i < 64 && e && e.className !== DModel.cname; i++) e = idlookup[e.father];
        if (!e || e.className !== DModel.cname || (e.objects ?? []).includes(d.id)) return;
        d._persistCallbacks.push(SetFieldAction.create(e.id, 'objects', d.id, '+=', true));
    }


}

/** Ids of the singleton instances LClass._removeSingletonInstances is removing right now.
 *  LObject.get_delete consumes an entry to let the canonical cascade through.
 *  Why a token and not an ordering: the actions of a TRANSACTION queue up until FINAL_END
 *  (action.ts, `t.hasBegun` → pendingActions), so writing the flag before the delete does
 *  NOT make the guard see it off — the guard reads the committed state, where it is still
 *  on. Entries are per-object and consumed on read, so the bypass can never stay armed. */
const singletonInstancesBeingRemoved = new Set<Pointer<DObject>>();

@RuntimeAccessible('LObject')
export class LObject<Context extends LogicContext<DObject> = any, C extends Context = Context, D extends DObject = DObject> extends LNamedElement { // extends DNamedElement, m1 class instance
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    public __raw!: DObject;
    id!: Pointer<DObject, 1, 1, LObject>;

    // inherit redefine
    annotations!: never[];
    children!: LValue[];
    allChildren!: LValue[]; // including hidden values
    truechildren!: LValue[]; // real shape without "mirage" values
    parent!: (LModel | LValue)[];
    father!: LModel | LValue;
    model!: LModel;
    // annotations!: LAnnotation[];
    // from LClass

    name!: string;
    initialName!: string;
    ecoreRootName!: string;
    namespace!: string;
    defaultValue!: LClass["defaultValue"];
    // abstract!: boolean;
    // interface!: boolean;
    // references!: LReference[];
    // attributes!: LAttribute[];
    // operations!: LOperation[];

    // personal
    deepSubObjects!: LObject[]; // todo: itera features (lvalue[]) deep e vitando di inserire doppioni (salva una mappatura di di già aggiunti e skip se ricompaiono)
    subObjects!: LObject[];
    referenceFeatures!: LValue[]; // subset of features that are references.
    attributeFeatures!: LValue[]; // subset of features that are attributes.
    shapelessFeatures!: LValue[]; // subset of features that are not mapped and can have any kind of values.
    // + tutte le funzioni di comodità navigazionale del modello, trattarlo un pò come se fosse un modello (e quasi può esserlo)
    instanceof?: LClass;
    features!: LValue[];
    isRoot!: boolean;
    readonly partial!: boolean;
    __info_of__partial: Info = {type:'boolean | undefined', txt: 'whether the object is allowed to have extra features other than the ones specified by the metamodel.\n' +
            'shapeless objects are always partial.\n' +
            'undefined means the property is inherited by his metamodel class, a boolean value means it overrides it.'}


    protected get_name(context: Context): this['name'] {
        // The identity slot is seeded in deferred fashion (`addObject` seeds the json values on a
        // `setTimeout`, createAdapter.ts:42), so between the create and the seed its `values` are
        // `[]`. An EMPTY slot does not read back empty: `get_values` (:7647) substitutes the
        // owner's `initialName` — the auto-name. Preferring that over `context.data.name`, which
        // already carries the requested name from the first tick the object exists, is what made
        // two differently named siblings both read `<Metaclass>_0` for at least 425ms and register
        // a duplicate-name that was never true in the data. Measured in
        // `docs/discovery/discovery_2026-09-01_unq1_duplicate_name.md` §1-§3.
        //
        // So an empty slot yields to `data.name`, and the auto-name stays the fallback only for
        // the fully-empty case (slot AND `data.name` empty), which is the case the three readers
        // of `initialName` — instanceTable.ts:127, shapeDraw.ts:205, irReadCtx.ts:173 — already
        // spell `name ?? initialName` for. A POPULATED slot still wins: slot -> name is the
        // load-bearing direction of the identity binding (CLAUDE.md §3.12) and is untouched here.
        //
        // Raw read via `__raw.values`: the same idiom `set_name` uses at :6385 to bypass this very
        // read-fallback. Only the literal empty array counts as never written. A slot written with
        // '' (raw first value '') is nameless (R-TXT-45, R-TXT-46 D1, variant B): it yields to
        // `data.name` only, never to the auto-name or the metaclass name.
        const slot = (context.proxyObject as GObject)['$name'];
        const rawValues = (slot as GObject)?.__raw?.values;
        if (Array.isArray(rawValues) && rawValues.length === 0 && context.data.name) return context.data.name;
        if (Array.isArray(rawValues) && rawValues[0] === '') return context.data.name || '';
        return slot?.value || context.data.name || context.proxyObject.instanceof?.name;
    }

    protected get_initialName(context: Context): this['initialName'] {
        return context.data.initialName;
    }

    composed!:boolean;
    aggregated!:boolean;
    contained!:boolean;
    referencedBy!: LValue[];
    protected get_composed(c: Context): this['composed'] { return (LClass.singleton as LClass).get_composed(c as any); }
    protected get_aggregated(c: Context): this['aggregated'] { return (LClass.singleton as LClass).get_aggregated(c as any); }
    protected get_contained(c: Context): this['contained'] { return (LClass.singleton as LClass).get_contained(c as any); }
    /*
    protected get_referencedBy(c: Context): this["referencedBy"] { return (LClass.singleton as LClass).get_referencedBy(c as any) as any; }
    */
    get_referencedBy(context: Context): LObject["referencedBy"] {
        let state: DState = store.getState();
        let targeting: LValue[] = LPointerTargetable.fromArr(context.data.pointedBy.map( p => {
            let s: GObject = state;
            for (let key of PointedBy.getPathArr(p)) {
                s = s[key];
                if (!s) return null;
                if (s.className === DValue.cname) return s.id;
            }
        }));
        return targeting;
    }

    protected get_truechildren(context: Context): this["children"] {
        let childs: LValue[] = super.get_children(context);
        if (!context.data.instanceof) return childs;
        return childs.filter((c) => !c.isMirage);
    }


    __info_of__isKindOf: Info = {type:  '(Class | fullpath) => bool', txt: 'Checks whether the object\'s type is a subclass or equals the target class.' +
            '\nIf an array is provided, it checks if it\'s "kindOf" at least one of them.' +
            '\nShapeless objects, or invalid parameter always returns false'}
    isKindOf(c: LClass | DClass | Pointer<DClass> | DocString<"class.name or fullname">): boolean { return this.cannotCall('isKindOf'); }
    get_isKindOf(cc: Context): this["isKindOf"] { return (c: LClass | DClass | Pointer<DClass> | DocString<"class.name or fullname">): boolean => {
        let target: LClass | null = null as any;
        if (!c) return false;
        let type: LClass = this.get_instanceof(cc) as any as LClass;
        if (!type || type.className !== 'DClass') return false;
        if (Array.isArray(c)) return (c as any as LClass[]).every(cc => this.get_isKindOf(cc as any)(c));

        if ((c as any).__isProxy) target = c as any as LClass;
        if (typeof c === 'object') target = L.fromD(c);
        if (Pointers.isPointer(c)) target = L.fromPointer(c);
        else { // by name or fullname
            let name: string = typeof c === 'string' ? c : '';
            let fullnamepath: string[] = Array.isArray(c) ? c : (name.split('.') || []);
            if (fullnamepath.length > 1) target = this.getByFullPath(fullnamepath) as LClass;
            if (!target && name) {
                let model: GObject<LModel> = this.get_model(cc);
                target = model[name]; // try to get by name in current model
                if (!target && name[0] !== '$') target = model['$'+name]; // try to get by name in current model
                // in this case should always return false because if it's in crossReferences, it was returned above. if not it should not be instantiable
                // if (!target) target = Selectors.getAllClasses().find(...);
            }

        }
        if (!target || target.className !== 'DClass') return false;
        let sc = target.allSuperclasses;
        return sc.some(c => c.id === type.id);
    }}

    protected get_allChildren(context: Context): this["children"] { return super.get_children(context); }

    protected get_children(context: Context, sort: boolean = true): this["children"] {
        const pointers = [...(new Set(super.get_children(context).map(c => c.id)))];
        let childs: LValue[] = LValue.fromArr(pointers);
        let meta: LClass | undefined = context.proxyObject.instanceof;
        // if (!sort && (!meta || meta.partial)) return childs;
        let conformchildren: undefined | Pointer[] = meta && !meta.partial ? meta.allChildren.map(c => c.id) : undefined;
        if (!sort) {
            // console.log("return get features:", {context, meta, childs, conformchildren, ret:childs.filter((c) => (c.instanceof?.id) && conformchildren!.includes(c.instanceof?.id))});
            if (!conformchildren) return childs;
            return childs.filter((c) => (c.instanceof?.id) && conformchildren!.includes(c.instanceof?.id));
        }

        let bymetaparent: Dictionary<DocString<"metaparent pointer">, LValue[]> = {};
        for (let v of childs) {
            let vmeta = v.instanceof;
            // console.log("get features filtering:", {context, meta, vmeta, v, childs, conformchildren});

            if (conformchildren && (!vmeta || !conformchildren.includes(vmeta.id))) continue;
            let vmetaid: string = vmeta?.id as string; // undef as key is fine even if compiler complains, so i cast it
            if (!bymetaparent[vmetaid]) bymetaparent[vmetaid] = [v]; else bymetaparent[vmetaid as any].push(v);
        }
        // console.log("return get features:", {context, meta, childs, conformchildren, ret:Object.values(bymetaparent).flat()});
        return Object.values(bymetaparent).flat();
    }

    typeStr!:string; // derivate attribute, abstract
    typeString!:string; // derivate attribute, abstract
    __info_of__typeStr: Info = {type: ShortAttribETypes.EString, txt: <div>Alias of<i>this.typeString</i></div>}
    __info_of__typeString: Info = {type: ShortAttribETypes.EString, txt: <div>Stringified version of <i>this.type</i></div>}
    protected get_typeString(c: Context): string { return this.get_typeStr(c); }
    protected get_typeStr(c: Context): string {
        let thiss: GObject<this> = this as any;
        if (!thiss.get_instanceof) return 'shapeless';
        let meta: any = thiss.get_instanceof(c);
        return meta?.typeToShortString?.() || "shapeless";
    }

    __info_of__apply: Info = {type: 'Function(json) => this',
        txt: 'updates the current and subobjects according to the json content.' +
            '\nto update subelements use $[child-name] or their id as json key.'}
    __info_of__t2m: Info = this.__info_of__apply;

    public apply(json: GObject): this { this.cannotCall('LModelElement.apply'); return this; }
    public t2m(json: GObject): this { this.cannotCall('LObject.t2m'); return this; }

    public get_apply(c: Context): LObject['apply'] { return this.get_t2m(c); }
    // NB: only usable if this is LObject or LValue, make a fallback if this is model to create/recover a new root object
    public static maxDepth = 30;

    public get_t2m(c: Context): LObject['t2m'] {
        return (json: GObject, out_global_useless: {objectCreated: LObject[]} = {objectCreated: []}): this => {
            json = this._convertEcoreToJom_m1(c, json);
            // if (true as any) return Dummy.doT2M(c, this)(json) as this;
            if (!LObject.maxDepth--) return c.proxyObject as this;

            TRANSACTION(this.get_name(c) + '.t2m()', ()=> {
                let l = c.proxyObject;
                let s = store.getState();
                if (!json) { Log.eDevv('t2m deletion still unsupported'); return this; }
                let childNames = U.objectFromArrayValues(this.get_childNames(c), true);
                let isPartial: boolean = false;
                switch (c.data.className) {
                    default: Log.ee('L'+c.data.className.substring(1)+'.t2m() todo, still unsupported.'); return this;
                    case 'DObject': isPartial = (this as any as LObject).get_partial(c); break;
                }
                // console.log(c.data.className+'.t2m()  called.', {d: c.data, json});
                let fout : {featureCreated: LValue[], featureRemoved: Pointer<DValue>[]} = {featureCreated: [], featureRemoved: []};
                let newFeatures: Dictionary< Pointer | DocString<'feature.name'>, LValue> = {};
                // START: check if it's necessary to change type
                let parent = this.get_father(c);
                let meta = this.get_instanceof(c);
                let validMatches: SchemaMatchingScore[] = (parent as LValue|LModel).instantiableClasses(json, true, undefined, meta, false) as any;
                /*LValue.getInstantiableClasses(this, c maybe real problem here, json, true, undefined, undefined, false) as any;*/
                let bestmatch = validMatches[0];

                // console.log('L'+c.data.className.substring(1)+'.t2m() change type', {bestmatch, validMatches, d: c.data, json});
                if ((c.data as DObject | DValue).instanceof !== bestmatch?.id) {
                    if (bestmatch.instantiable) {
                        /* problema
                        ok, qui settare instanceof in lobject causa la creazione delle feature, ma solo al prossimo rerender.
                        adesso non ci sono, quindi verrebbero ricreate come shapeless nel PuntoB a doppio
                        invece dovrei crearle qui, tipizzate, e prevenire che vengano create quando setto set_instanceof?
                        maybe sta cosa va fatta non solo qui che setta object.instanceof ma dove dovrebbe settare value.instanceof
                        (che manca? dovrebbe almeno esistere perchè non viene settata in new)

                        post comment: forse ho risolto lasciandole creare a instanceof ma recuperandole per modificarle
                         */
                        (this).set_instanceof(bestmatch.id as Pointer<DClass>, c, fout);
                    } else {
                        // make a shapeless object
                        (this).set_instanceof(undefined, c);
                    }
                }
                //let lostFeatures: Dictionary< Pointer | DocString<'feature.name'>, LValue> = {}; should not be needed
                let newFeaturesIDNameMap: Dictionary<Pointer, string> = {};
                for (let lval of fout.featureCreated) {
                    let d = lval.__raw as DValue;
                    let name = lval.instanceof?.name;
                    newFeatures[d.id] = lval;
                    if (name) newFeatures[name] = lval;
                    newFeaturesIDNameMap[d.id] = name || 'untyped';
                }
                // END: check if it's necessary to change type

                // START: actually set the values
                let i = 0;
                const getOrCreateValue = (name: string, /* v.name has sideeffects */v: Any<"subobject or primitive">): LValue | null => {
                    let k = name;
                    let isPointer = Pointers.isPointer(k);
                    let child: LValue = newFeatures[k] || (isPointer && L.from(k)) || (l as any)['$' + k];
                    let mid = v?.id;
                    if (!child && mid) newFeatures[mid] || (isPointer && L.from(mid));
                    let vname = v?.name;
                    if (!child && vname) newFeatures[vname] ||  (l as any)['$' + vname];

                    if (!child && isPartial) {
                        let pointers: GObject = {father: c.data.id};
                        if (v.id) pointers.id = v.id;
                        child = (this as any as LObject).get_addValue(c, true)();//DValue.new3(pointers, ()=>{}, true);

                        // console.log(c.data.className+'.t2m() add child value', {k, v});
                        // todo: support to create with correct pointer if the specified key is a pointer.
                    }
                    if (!child) return null;
                    if (isPointer && (s.idlookup[k] as DValue)?.father !== c.data.id && s.idlookup[k].className === 'DValue') { // !!! NB: keep idloookup here, don't do D.from !!!
                        // if element was already existing and was identified by ptr, it might need to change parent.
                        // here child === L.from(s.idlookup[k]);
                        child.father = c.data.id as any; // SetFieldAction.new(k as Pointer, 'father', c.data.id, '', true);
                    }
                    // console.log(c.data.className+'.t2m() child_value.t2m()', {k, bestmatch, l, child, v});
                    if ((!v.name || !v.$name) && typeof v === 'object') {
                        v.name = isPointer ? newFeaturesIDNameMap[k] : k;
                        if (v.name === 'untyped') v.name += '_' + i;
                    }
                    return null;
                }

                for (let prefixed_k in json) {
                    if (!json.hasOwnProperty(prefixed_k)) { continue; }
                    i++;
                    let v = json[prefixed_k];
                    let isChildKey = !!(TargetableProxyHandler.childKeys[prefixed_k[0]] as unknown);
                    let k: string; // without $ or @ prefix
                    if (isChildKey) { k = prefixed_k.substring(1); }
                    else {
                        k = prefixed_k;
                        if (!(k in c.data) && k in childNames) isChildKey = true;
                        if (!(k in c.data) && k in newFeatures) isChildKey = true;
                    }
                    // console.log(c.data.className+'.t2m() subkey', {isChildKey, k, v, childNames, newFeatures, c});

                    if (!isChildKey) {
                        // console.log(c.data.className+'.t2m() set key', {k, k0: prefixed_k, isChildKey, json});
                        let oldV = (c.data as any)[k];
                        switch (k) {
                            case "features":
                                for (let v of json.features) {
                                    if (typeof v !== 'object') { Log.ww("invalid Object.t2m parameter. Object.features must contain named sub-objects.", {v, json, d:c.data}); continue; }
                                    let child = getOrCreateValue('', v);
                                    if (child) child.t2m(v);
                                    else Log.ww("Object.t2m() failed to find feature", {val:v, json, baseObj: c.data});
                                }
                                break;
                            default:
                                if (U.isShallowEqual(v, oldV)) break;
                                if (!Dummy.t2mIgnoreKeys.includes(k) && !EcoreXmiTags.includes(k)) {
                                    (l as any)[k] = v;
                                }
                                break;
                        }
                    } else { // is childkey
                        let child = getOrCreateValue(k, v);
                        if (child) child.t2m(v, out_global_useless);
                        else Log.ww("Object.t2m() failed to find feature", {name:k, val:v, json, baseObj: c.data});
                    }
                }
            })
            return c.proxyObject as this;
        }
    }



    // protected get_fromlclass<T extends keyof (LClass)>(meta: LClass, key: T): LClass[T] { return meta[key]; }
    protected get_model(context: Context): LModelElement["model"] {
        let l: LValue | LObject | LModel = context.proxyObject;
        while (l && l.className !== DModel.cname) l = l.father;
        return l as LModel; }

    protected set_name(val: this["name"], c: Context): boolean {
        const name = val;
        if (c.data.name === name) return true;

        const self = c.proxyObject as unknown as LObject;
        // The rename is a CONSUMER of the one verdict (R-S1-2), not a rule of its own:
        // the same `checkNameUniqueness` the create consults, and the same sentence.
        const verdict = checkNameUniqueness({
            father: self.father as unknown as LModelElement,
            name,
            excludeId: self.id,
        });
        if (!verdict.ok) {
            toast.error(verdict.reason as string, {
                title: 'Validation failed',
                action: { label: 'View errors →', onClick: () => { /* TODO: wire to errors panel when available */ } },
            });
            return true;
        }

        TRANSACTION(this.get_name(c) + '.name', () => {
            SetFieldAction.new(c.data, 'name', name, '', false);
        }, undefined, val);

        // Direction A (CLAUDE.md §3.12; docs/discovery/2026-06-19_slot_write_failure.md):
        // the name→slot write CANNOT run inside set_name's batch — it mutates a DValue + its
        // pointer graph against uncommitted state and rolls the whole transaction back. Defer
        // it to AFTER_UPDATE, which fires post-commit as a fresh top-level dispatch, i.e. the
        // same committed-state conditions under which Direction B's setValueAtPosition already
        // succeeds. Loop-safe: the slot→name echo (the direct SetFieldAction at :7493) never
        // routes through set_name, so it never schedules this callback. Handles both overwrite
        // (populated slot) and create (populate an empty EXISTING slot — never mint a DValue).
        const identityAttr = self.instanceof?.identityAttribute;
        if (identityAttr) {
            const dObjId = c.data.id;
            const identAttrName = identityAttr.name;
            const newName = name;
            AFTER_UPDATE(() => {
                // Re-resolve from committed state — do NOT capture proxies from set_name's scope (§9.2).
                const lobj = LPointerTargetable.fromPointer(dObjId) as any;
                if (!lobj) return;
                const slot = lobj['$' + identAttrName];
                const rawValues = slot?.__raw?.values;
                const cur = rawValues?.[0]; // raw current slot value (bypasses the read-fallback)
                const isValueSlot = !!slot && slot.className === 'DValue'; // L-proxy reports the D-layer className ('DValue'), never 'LValue' — see CLAUDE.md §3.13
                if (isValueSlot && cur !== undefined && cur !== null && cur !== '') {
                    // Populated slot → overwrite (equality-guarded on the pre-write value).
                    if (cur !== newName) slot.value = newName; // existing setValueAtPosition path — the write Direction B uses
                } else if (isValueSlot && Array.isArray(rawValues) && rawValues.length === 0
                           && newName !== undefined && newName !== null) {
                    // Empty existing slot → populate it post-commit, mirroring Direction B.
                    // '' included (R-TXT-46 D10): a clear writes [''], so the object reads nameless
                    // instead of falling back to the auto-name; null/undefined stay unset (D9).
                    //   1) append the real name via the proven '+=' path (NOT addValue / a new DValue);
                    //   2) clear isMirage so a placeholder slot's value persists (no-op if already false).
                    SetFieldAction.new(slot.id, 'values', newName, '+=', false);
                    SetFieldAction.new(slot.id, 'isMirage', false, '', false);
                }
                // else: no existing slot DValue, only an explicit empty-string value, or null/undefined newName → nothing to do.
            });
        }
        return true;
    }

    protected set_father(val: Pointer<any>, c: Context): boolean {
        if (!val || !Pointers.isPointer(val)) return false;
        if (c.data.father === val) return false;

        const self = c.proxyObject as unknown as LObject;
        const newFather = LPointerTargetable.from(val) as LModelElement;
        if (newFather) {
            // Same verdict, different sentence: a reparent names the destination scope.
            const result = checkNameUniqueness({ father: newFather, name: self.name, excludeId: self.id });
            if (!result.ok) {
                const collider = (result.collidingWith ?? [])[0];
                const ownerType = (collider?.className ?? 'Element').replace(/^[DLW]/, '');
                const ownerName = collider?.name ?? '?';
                toast.error(`Cannot reparent "${self.name}": name conflicts with ${ownerType} "${ownerName}" in the new scope`, {
                    title: 'Validation failed',
                    action: { label: 'View errors →', onClick: () => { /* TODO: wire to errors panel when available */ } },
                });
                return true;
            }
        }

        return super.set_father(val, c);
    }
    protected set_namespace(val: string, context: Context): boolean { return this.cannotSet("namespace"); }
    // protected get_namespace(context: Context): LClass["namespace"] { return context.proxyObject.instanceof.namespace; }
    protected set_fullname(val: string, context: Context): boolean { return this.cannotSet("fullname"); }
    // protected get_fullname(context: Context): LClass["fullname"] { return context.proxyObject.instanceof.fullname; }
    protected set_ecoreRootName(val: string, context: Context): boolean { return this.cannotSet("ecoreRootName"); }
    protected get_ecoreRootName(context: Context): LObject["ecoreRootName"] {
        let instanceoff: LClass | undefined = context.proxyObject.instanceof;
        if (!instanceoff) return "schemaless:Object";
        return this.get_uri(context) + ":" + instanceoff.name; // optimize later in instanceoff.namespace + ":" + instanceoff.name; and implement namespace all around
    }
    protected set_partialdefaultname(val: DClass["partialdefaultname"], context: Context): boolean { return this.cannotSet("DObject.partialdefaultname()"); }
    protected get_partialdefaultname(c: Context): DClass["partialdefaultname"] { return c.data.instanceof ? c.proxyObject.instanceof?.partialdefaultname || '' : "val_"; }
    protected set_partial(val: DObject["partial"], c: Context): boolean { SetFieldAction.new(c.data.id, 'partial', val, '', false); return true; }
    get_partial(c: Context): DClass["partial"] { // DClass["partial"] and not DObject because this one return is always bool, while dobject can be undef.
        if (!c.data.instanceof) return true;
        if (c.data.partial !== undefined) return c.data.partial;
        return c.proxyObject.instanceof?.partial || true;
    }

    /*    protected set_abstract(val: string, context: Context): boolean { return this.cannotSet("abstract"); }
        protected get_abstract(context: Context): LClass["abstract"] { return context.proxyObject.instanceof.abstract; }
        protected set_interface(val: string, context: Context): boolean { return this.cannotSet("interface"); }
        protected get_interface(context: Context): LClass["interface"] { return context.proxyObject.instanceof.interface; }*/
    protected set_defaultValue(val: string, context: Context): boolean { return this.cannotSet("defaultValue"); }
    protected get_defaultValue(context: Context): this["defaultValue"] { return context.proxyObject.instanceof?.defaultValue || []; }
    protected set_referencedBy(val: string, context: Context): boolean { return this.wrongAccessMessage("referencedBy cannot be set directly. It should be updated automatically as side effect"); }

    protected get_subObjects(context: Context): this["subObjects"] {
        let ref_features: LValue[] = this.get_referenceFeatures(context, false).filter( (f) => (f.instanceof as LReference)!.containment );
        let shapeless_features: LValue[] = this.get_shapelessFeatures(context);
        let vals: LObject[] = [
            ...ref_features.flatMap((f) => (f.values as LObject[])).filter((val)=>!!val),
            ...shapeless_features.flatMap((f) => (f.values as any))
                .filter((val)=>(!!val && val.className === DObject.cname)) as LObject[]
        ];
        return vals;
    }

    protected get_deepSubObjects(context: Context): this["deepSubObjects"] {
        let alreadyparsed: Dictionary<Pointer, LObject> = {};
        let arr: LObject[] = this.get_subObjects(context);
        while(arr.length) {
            let next: LObject[] = [];
            for (let obj of arr) {
                if (alreadyparsed[obj.id]) continue;
                alreadyparsed[obj.id] = obj;
                next.push(...obj.subObjects);
            }
            arr = next;
        }
        return Object.values(alreadyparsed) || [];
    }

    protected get_referenceFeatures(context: Context, includeshapeless: boolean = false): this["referenceFeatures"] {
        return context.proxyObject.features.filter((f) => (!f.instanceof ? includeshapeless : f.instanceof.className === DReference.cname));
    }
    protected get_attributeFeatures(context: Context, includeshapeless: boolean = false): this["attributeFeatures"] {
        return context.proxyObject.features.filter((f) => (!f.instanceof ? includeshapeless : f.instanceof.className === DAttribute.cname));
    }

    protected get_shapelessFeatures(context: Context): this["shapelessFeatures"] {
        return context.proxyObject.features.filter((f) => (!f.instanceof));
    }

    protected get_isRoot(context: Context): LObject["isRoot"] { return context.proxyObject.father.className === DModel.cname; }
    protected set_isRoot(val: never, context: Context): boolean { return this.wrongAccessMessage("isRoot cannot be set directly, change father element instead."); }

    public feature(name: string): (PrimitiveType|LObject)|(PrimitiveType|LObject)[] { this.cannotCall('feature'); return null; }
    private get_feature(context: Context): (name: string) => LValue["value"] | LValue["values"] {
        return (name: string) => {
            const lObject = context.proxyObject;
            const features = lObject.features.filter((value) => {
                return value.instanceof?.name === name
            });
            if(features.length > 0) {
                const matchedFeature = features[0];
                switch(matchedFeature.values.length) {
                    case 0: return '';
                    case 1: return matchedFeature.value;
                    default: return matchedFeature.values;
                }
            } return '';
        }
    }


    protected generateEcoreJson_impl(c: Context, loopDetectionObj: Dictionary<Pointer, DModelElement> = {}, deep: boolean = true, crossRef: boolean = true): Json {
        if (loopDetectionObj[c.data.id]) return Log.exx('Cannot serialize in ecore, found loop', {loopDetectionObj, c});
        loopDetectionObj[c.data.id] = c.data;
        let asEcoreRoot = (c.proxyObject.isRoot);
        const json: GObject = {};
        if (asEcoreRoot) {
            // console.log("generate object ecore", {c, asEcoreRoot, json});
            const lc = c.proxyObject.instanceof;
            json[ECorePackage.xmiversion] = '2.0';
            json[ECorePackage.xmlnsxmi] = 'http://www.omg.org/XMI';
            // json[ECorePackage.xmlnsxsi] = 'http://www.w3.org/2001/XMLSchema-instance';
            json["xmlns:" + ( lc ? (lc.father.uri + "." +lc.father.name) : "shapeless.model.uri")] = 'http://www.eclipse.org/emf/2002/Ecore';
        }

        let features = deep ? c.proxyObject.features : [];
        // console.log("features", {features});

        // keep sub-elements last
        for (let f of features) {
            if (!f) continue;
            let meta = f.instanceof;
            if (meta?.volatile) { continue; }
            (!json[f.name]) && (json[f.name] = f.generateEcoreJson(loopDetectionObj, deep, crossRef));
        }
        return json; }

    public addValue(name?: DValue["name"], instanceoff?: DValue["instanceof"], value?: DValue["values"], isMirage?: boolean): LValue { return this.cannotCall("addValue"); }
    public get_addValue(context: Context, isMirage: boolean = false): this["addValue"] {
        return (name?: DValue["name"], instanceoff?: DValue["instanceof"], value?: DValue["values"], isMirage?: boolean) => {
            return LPointerTargetable.fromD(DValue.new(name, instanceoff, value, context.data.id, true, isMirage));
        }
    }

    protected get_namespace(context: Context): string {
        return context.data.instanceof ? context.proxyObject.instanceof?.father.prefix || '' : "schemaless"; }
    protected get_uri(context: Context): string {
        if (!context.data.instanceof) return "schemaless";
        let pkg = context.proxyObject.instanceof!.father;
        return pkg.uri;// + "." + pkg.name;
    }
    // protected get_namespace(context: Context): string { if (!context.data.instanceof) return "schemaless"; return context.proxyObject.instanceof.namespace; }

    protected get_children_idlist(context: Context): Pointer<DAnnotation | DValue, 1, 'N'> {
        return [...super.get_children_idlist(context) as Pointer<DAnnotation | DValue, 1, 'N'>,
            ...context.data.features];
    }

    protected get_instanceof(context: Context): this["instanceof"] {
        const pointer = context.data.instanceof;
        return pointer && LPointerTargetable.from(pointer)
    }
    set_instanceof(val: LClass | DClass | Pointer<DClass> | undefined, c: Context, out?: {featureCreated: LValue[], featureRemoved: Pointer<DValue>[]}): boolean {
        if (Array.isArray(val)) return true;
        let metaptr: D["instanceof"] = Pointers.from(val as any) as Pointer<DClass>;
        if (!metaptr) { // attempt match by class name
            let model = this.get_model(c);
            metaptr = model.classes.filter(c=> c.name === val)[0]?.id;
            if (!metaptr) {
                metaptr = model.crossClasses.filter(c=> c.name === val)[0]?.id;
            }
            if (!metaptr) Log.ww("failed to find ");
        }
        if (metaptr === c.data.instanceof) return true;
        TRANSACTION(this.get_name(c)+'.instanceof', ()=> {
            this._removeConformity(c, out);
            SetFieldAction.new(c.data.id, "instanceof", metaptr, undefined, true);
            if (metaptr) {
                // update father's collections (pointedby's here are set automatically)
                SetFieldAction.new(metaptr as Pointer<DClass>, "instances", c.data.id, '+=', true);
                this._forceConformity(c, metaptr, out);
            }
        }, this.get_instanceof(c)?.fullname, LPointerTargetable.wrap(metaptr)?.fullname)
        return true;
    }

    private forceConformity(context: Context, meta: D["instanceof"]): void {
        let oldinstanceof = context.data.instanceof;
        // context.data.instanceof = meta;
        let ret = this._forceConformity(context, meta);
        // context.data.instanceof = oldinstanceof;
        return ret;
    }
    private _forceConformity(context: Context, meta: D["instanceof"], out?: {featureCreated: LValue[]}): void {
        let lmeta = meta && LPointerTargetable.wrap(meta) as this["instanceof"];
        if (!lmeta) return;
        let attrs = lmeta.allAttributes;
        let refs = lmeta.allReferences;
        let values: LValue[] = context.proxyObject.allChildren;
        let idmap: Dictionary<string, LAttribute | LReference> = {};
        for (let a of attrs) { idmap[a.id] = a; }
        for (let a of refs) { idmap[a.id] = a; }
        // console.log({idmap, values, data: context.data, l:context.proxyObject});
        // damiano: todo quando viene cancellato una feature il puntatore in features e values rimane. use pointedby's
        // then remove attributes and references that are already instantiated in the object
        for (let v of values) { if(v && v.__raw.instanceof) delete idmap[v.__raw.instanceof]; }
        // console.log("forceconformity", {attrs, refs, valuesPre: values.map(v => v && v.__raw.instanceof), toadd:idmap});
        // #243: the identity slot (name : EString, see LClass.identityAttribute) is born carrying
        // the instance's own name, so the default name given at creation (DObject.new auto-name,
        // or the name a JjScript `create` passed) is a real slot value for every reader, not only
        // for the ones that apply the initialName fallback. Seeded as a written value
        // (isMirage false), as set_name's Direction A does when it populates an empty slot.
        // This is name -> slot at birth; slot -> name is untouched (CLAUDE.md §3.12).
        const identityId: Pointer | undefined = lmeta.identityAttribute?.id;
        const ownName: string | undefined = context.data.name;
        for (let id in idmap) {
            // let l = idmap[id];
            if (ownName && id === identityId) {
                let v = context.proxyObject.addValue(undefined, id, [ownName], false);
                if (out) out.featureCreated.push(v);
                continue;
            }
            // A required boolean is born carrying `false`, never an empty slot: see
            // LAttribute.requiredBooleanInitialValues. Every other feature keeps the empty slot.
            let v = context.proxyObject.addValue(undefined, id, LAttribute.requiredBooleanInitialValues(idmap[id]), true);
            if (out) out.featureCreated.push(v);
        }
    }
    private _removeConformity(context: Context, out?: {featureRemoved: Pointer<DValue>[]}): void {
        let childs = context.proxyObject.features;
        for (let child of childs) if (child.isMirage) {
            if (out) out.featureRemoved.push(child.id);
            child.delete();
        }
    }


    protected get_delete(context: Context): () => void {
        return () => {
            // Lifecycle removal (R-SGL-2): the flag is being turned off in this very
            // TRANSACTION, so the guard below would still read it as on. Consume the token.
            if (singletonInstancesBeingRemoved.delete(context.data.id)) {
                super.get_delete(context)();
                return;
            }
            let c: LClass | undefined = this.get_instanceof(context);
            if(c && c.isSingleton) {
                Log.ww('Object is a singleton and cannot be removed, remove his singleton flag in m2 first.', context.data);
                return;
            }
            super.get_delete(context)();
        }
    }
    protected get_features(context: Context): this['features'] {
        return this.get_children(context);
        // return context.data.features.map((feature) => { return LPointerTargetable.from(feature) });
    }

    public ecorePointer(): string { return this.cannotCall("ecorePointer"); }
    protected get_ecorePointer(context: Context): () => string {
        let lastvisited: Pointer<DObject, 1, 1, LObject> = context.data.id;
        return () => "@//" + this.get_fatherList(context).map( (f: LModelElement | LObject | LValue) => {
            if (f.className === DObject.cname) { lastvisited = (f as LObject).id; return ''; }
            if (f.className === DModel.cname) { return ''; }
            // console.log("get_ecorepointer", f, f.__raw, lastvisited);
            return (f as LValue).name + "." + ((f as LValue).__raw.values.indexOf(lastvisited));
        }).filter(v=>!!v).join("@/");
    }

}
RuntimeAccessibleClass.set_extend(DNamedElement, DObject);
RuntimeAccessibleClass.set_extend(LNamedElement, LObject);

@Leaf
@RuntimeAccessible('DValue')
export class DValue extends DModelElement { // extends DModelElement, m1 value (attribute | reference)
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    // static singleton: LValue;
    // static logic: typeof LModelElement;
    // static structure: typeof DValue;

    // inherit redefine
    id!: Pointer<DValue, 1, 1, LValue>;
    parent: Pointer<DObject, 0, 'N', LObject> = [];
    father!: Pointer<DObject, 1, 1, LObject>;
    annotations: Pointer<DAnnotation, 0, 'N', LAnnotation> = [];
    //name!: string; // nome opzionale solo per modelli schema-less//, ma se manca restsituisce 'DValue'

    // personal
    // value: PrimitiveType | Pointer<DObject, 1, 1, LObject>; // vv4
    // values: PrimitiveType[] | Pointer<DObject, 1, 'N', LObject> | Pointer<DEnumLiteral, 1, 'N', LEnumLiteral> = []; // vv4
    values: PrimitiveType[] | Pointer<DObject|DEnumLiteral, 1, 'N', LObject|LEnumLiteral> = [];
    instanceof!: Pointer<DAttribute, 1, 1, LAttribute > | Pointer<DReference, 1, 1, LReference> | undefined; // todo: maybe min lowerbound 0 if you want to allow free shape objects chiedere prof
    edges!: Pointer<DEdge, 0, 'N', LEdge>;
    // conformsTo!: Pointer<DStructuralFeature, 0, 'N', LStructuralFeature>; // low priority to do: attributo fittizio controlla a quali elementi m2 è conforme quando viene richiesto
    isMirage!: boolean;
    allowCrossReference!: boolean;
    // IoT Section
    topic: string = '';

    public static new(name?: DNamedElement["name"], instanceoff?: DValue["instanceof"], val?: DValue["values"],
                      father?: DValue["father"] | DObject, persist: boolean = true, isMirage: boolean = false): DValue {
        let d_instanceof = D.wrap(instanceoff);
        if (!name) {
            if (d_instanceof) name = d_instanceof?.name || '';
            else if (!name) name = this.defaultname("property_", father);
        }
        return new Constructors(new DValue('dwc'), (typeof father === "string" ? father : (father as DObject)?.id), persist, undefined)
            .DPointerTargetable().DModelElement()
            .DNamedElement(name)
            .DValue(instanceoff, val, isMirage).end();
    }

    public static new3(a:Partial<ValuePointers>, then?:((d:DValue, c: Constructors)=>void), persist: boolean = true): DValue{
        let d_instanceof = D.wrap(a.instanceof);
        let name: string = a.name as any;
        if (!name) {
            if (d_instanceof) name = d_instanceof?.name || '';
            else if (!name) name = this.defaultname("property_", a.father);
        }

        return new Constructors(new DValue('dwc'), a.father, persist, undefined, a.id)
            .DPointerTargetable().DModelElement()
            .DNamedElement(name)
            .DValue(a.instanceof, a.values)
            .end(then);
    }
}
@RuntimeAccessible('LValue')
export class LValue<Context extends LogicContext<DValue> = any, C extends Context = Context, D extends DValue = DValue> extends LModelElement { // extends DModelElement, m1 value (attribute | reference)
    static subclasses: (typeof RuntimeAccessibleClass | string)[] = [];
    static _extends: (typeof RuntimeAccessibleClass | string)[] = [];
    public __raw!: DValue;
    id!: Pointer<DValue, 1, 1, LValue>;

    // inherit redefine
    parent!: (LObject | LModel)[];
    father!: LObject | LModel;
    model!: LModel;
    // from namedelement
    name!: string;
    namespace!: string;
    fullname!:string;
    type!: LClassifier; // Classifiers describing PrimitiveTypes or the classes that can be pointed.
    primitiveType!: LClass;
    classType!: LClass;
    enumType!: LEnumerator;
// from structuralfeature (ref + attr)
    ordered!: boolean;
    unique!: boolean;
    lowerBound!: number;
    upperBound!: number;
    many!: boolean;
    required!: boolean;
    allowCrossReference!: boolean;

    changeable!: boolean;
    volatile!: boolean;
    transient!: boolean;
    unsettable!: boolean;
    public derived!: boolean;
    defaultValue!: DStructuralFeature["defaultValue"];
    // defaultValueLiteral!: string;
    // target!: LClass[]; is value[]
    edges!: LEdge[];
    // IoT Section
    topic!: string;


    // personal
    value!: PrimitiveType | LObject | LEnumLiteral;
    isMirage!: boolean;
    // value!: PrimitiveType | LObject;
    values!: PrimitiveType[] | LObject[] | LEnumLiteral[];
    instanceof!: LAttribute | LReference | undefined;
    conformsTo!: (LAttribute | LReference)[]; // low priority to do: attributo fittizio controlla a quali elementi m2 è conforme quando viene richiesto


    length!: number;
    __info_of__length: Info = {type: 'number', txt: "shortcut for data.values.length."};
    get_length(c: Context): number{
        return this.get_values(c).length;
    }



    protected set___readonly(val: any, c: Context): boolean {
        val = U.fromBoolString(val);
        if (val === !!c.data.__readonly) return true;
        super.set___readonly(val, c);
        let lref: LReference = this.get_instanceof(c) as LReference;
        if (!lref) return true;
        let dref = lref.__raw;
        if (dref.composition || dref.aggregation) for(let v0 of this.get_values(c)) {
            if (!v0) continue;
            let v: GObject = v0 as any;
            if (v.__isproxy) v.__readonly = val;
        }
        return true;
    }
    protected get_toPrimitive(c: Context): ()=>(string | number){
        return ()=>this.get_value(c) as any;
    }


// from reference
    container!: boolean;
    opposite?: LValue; // if DRef have opposite DRef, when you set a value ref you also set a opposite value ref from target to this src. they are always mirroring.
    containment!:boolean;
    aggregation!:boolean;
    composition!:boolean;
    upperbound!:boolean;
    lowerbound!:boolean;
    protected _defaultGetter(c: Context, k: string | number): any {
        if (k in c.data || typeof k === "symbol") return this.__defaultGetter(c, k);

        // get from values
        if (typeof k === "number") return this.get_values(c)[k];
        if (TargetableProxyHandler.childKeys[k[0]]) {
            k = k.substring(1);
            let vals: any[] = this.get_values(c);
            for (let v of vals) {
                if (!v) continue;
                let ret = v[k];
                if (ret !== undefined) return ret;
            }
        }

        // get from meta
        let getk = 'get_'+k;
        if (k in LReference.singleton || getk in LReference.singleton) return this.get_instanceof(c)?.[k as any];
        if (k in LAttribute.singleton || getk in LAttribute.singleton) return this.get_instanceof(c)?.[k as any];

        return this.__defaultGetter(c, k);
    }

    protected _defaultSetter(v: any, c: Context, k: keyof Context["data"] & string): true { //
        if (super._setterFor$stuff_canReturnFalse(v, c, k as string)) return true; // try setter for data.$feature = value; shortcut for data.$feature.value = value;
        this.__defaultSetter(v, c, k);
        return true;
    }

    __info_of__apply: Info = {type: 'Function(json) => this',
        txt: 'updates the current and subobjects according to the json content.' +
            '\nto update subelements use $[child-name] or their id as json key.'}
    __info_of__t2m: Info = this.__info_of__apply;

    public apply(json: GObject): this { this.cannotCall('LModelElement.apply'); return this; }
    public t2m(json: GObject, out: {objectCreated: LObject[]} = {objectCreated: []}): this { this.cannotCall('LValue.t2m'); return this; }

    public get_apply(c: Context): LValue['apply'] { return this.get_t2m(c); }

    // NB: only usable if this is LObject or LValue, make a fallback if this is model to create/recover a new root object
    public get_t2m(c: Context): LValue['t2m'] {
        return (json: GObject, out: {objectCreated: LObject[]} = {objectCreated: []}): this => {
            json = this._convertEcoreToJom_m1(c, json);
            // console.log('L'+c.data.className.substring(1)+'.t2m() called.', {d:c.data, j:json});

            let json_4val!: GObject[];
            if (!json) { json = []; Log.eDevv('t2m deletion still unsupported'); return this; }
            // check if the root json is a dvalue object or an array of values or a single value (object pointed)
            let isValueRoot: boolean = false;
            switch (c.data.className) {
                default: Log.ee('L'+c.data.className.substring(1)+'.t2m() todo, still unsupported.'); return this;
                case 'DValue':
                    // NB: do not use "values" in json, because Object.values() is a native function of all objects in js and always present.
                    isValueRoot = typeof json === "object" && !Array.isArray(json) &&
                        (json.hasOwnProperty("values") || json.hasOwnProperty("value") || json.className && json.className.toLowerCase().includes("value"));
                    if (isValueRoot) {
                        json_4val = json.values || json.value || [];
                    }
                    else json_4val = json as any; break;
            }
            if (json_4val === null || json_4val === undefined) json_4val = [];
            else if (!Array.isArray(json_4val)) json_4val = [json_4val];

            // console.log('isvalueroot',  {isValueRoot, jcn:json.className, vin: "values" in json, json })
            // let childNames = this.get_childNames(c);

            let m1: LModel = null as any;
            let m2: LModel = null as any;

            // filter typings
            let uniformedValues: (Pointer|PrimitiveType)[] = [];
            let type: LClassifier = (this as LValue).get_type(c);
            let validSubTypes: LClassifier[];
            let validTargets: (LObject|LEnumLiteral)[];
            const includeEnum: boolean = false;
            if (type?.className === 'DEnumerator') {
                if (includeEnum) validSubTypes = [type];
                else validSubTypes = [];
                //validInstances = (type as LEnumerator).literals;
            } else {
                if (!m1) m1 = this.get_model(c);
                if (!m2) m2 = m1?.instanceof as LModel;
                let dependencies = m2?.dependencies || [];
                if (!type) {
                    validSubTypes = dependencies.flatMap(m=>m.classes).filter(c=>c.instantiable);
                    if (includeEnum) U.arrayMergeInPlace(validSubTypes, dependencies.flatMap(m=>m.enumerators));
                } else {
                    validSubTypes = [type, ...(type as LClass).allSubClasses].filter(c=>c.instantiable);
                    // let validSubTypesPointers = validSubTypes.map(t=>t.id);
                    // let validInstances = m1.allSubObjects.filter(o => validSubTypesPointers.includes(o.type?.id));
                    // let linkedModels: LModel[] = dependencies.flatMap(m2=> m2.instances);
                    // let linkedModels_ptrs: Pointer<DModel>[] = linkedModels.map(m2=>m2.id);
                    // validInstances = validSubTypes.flatMap(e=>e.instances).filter(o => linkedModels_ptrs.includes(o.model.id));
                }
            }
            const validSubTypesMap: Dictionary<Pointer, LClassifier> = {};
            for (let l of validSubTypes) validSubTypesMap[l.id] = l;

            // console.log('L'+c.data.className.substring(1)+'.t2m() types found.', {d:c.data, json, json_4val, validSubTypesMap, includeEnum, type});

            // START: actually set the values
            let i: number = -1;
            let oldValues: any[] = c.data.values; //this.get_values(c);
            TRANSACTION(this.get_name(c) + '.t2m()', ()=> {
                for (let v of json_4val) {
                    ++i;
                    let child2: LObject | undefined = undefined;
                    if (!v) { uniformedValues.push(v); continue; }
                    let isPointer = Pointers.isPointer(v);
                    if (isPointer) { uniformedValues.push(v as Pointer); continue; }
                    let isL: boolean = v.__isProxy;
                    let isD: boolean = !!(isL || (v.className && v.id));
                    if (isD) { uniformedValues.push(v.id); continue; }
                    // if (typeof v === 'string') { set by $name but cannot happen in array? }

                    // if child is not a pointer, check if object needs to be created.
                    if (typeof v === 'object' && !Array.isArray(v)) {
                        if (isL) child2 = v as any;
                        else if (v.id) {
                            child2 = L.fromPointer(v.id) || L.fromPointer(Pointers.prefix + v.id);
                        }
                        if (!child2 && v.name) {
                            child2 = (c.proxyObject as GObject<LValue>)['$'+v.name];
                        }
                        if (!child2) { // by index
                            if (Pointers.isPointer(oldValues[i])) {
                                child2 = L.fromPointer(oldValues[i]);
                            }
                        }

                        if (!child2) {
                            // create a subelement or update an existing one
                            let d = DObject.new3({id: v.id || undefined, father: c.data.id as Pointer<DValue>, 'instanceof': undefined}, ()=>{}, DValue);
                            // console.log('L'+c.data.className.substring(1)+'.t2m() sub-object NEW ' + d.name, {gn: json.name || json.title, json, d, v});
                            child2 = L.from(d); // (this as LValue).get_addObject(c)({});
                            if (!child2) continue;
                            out.objectCreated.push(child2);
                        }
                        uniformedValues.push(child2.id);
                        /*
                        let validMatches: SchemaMatchingScore[] = LValue.getInstantiableClasses(this,
                            c/*maybe problem here* /, v, true, undefined, undefined, false) as any;
                        validMatches = validMatches.filter(m => !!validSubTypesMap[m.id]);
                        let type: Pointer<DClass> | undefined = validMatches[0]?.instantiable ? validMatches[0].id as Pointer<DClass> : undefined;
                        if (type) child2.instanceof = type;
                        if (type) (LObject.singleton as LObject).set_instanceof(type, new LogicContext(d, child2) as any, fout);
                        */
                    }
                    else { uniformedValues.push(v as any as PrimitiveType); }
                    // console.log('L'+c.data.className.substring(1)+'.t2m() sub-object t2m', {child2, v});

                    if (child2) {
                        // done in setvalues if (this.get_isContainment(c) && child2.__raw.father !== c.data.id) child2.father = c.data.id as any;
                        child2.t2m(v);
                    }
                }
                if (this.get_instanceof(c)?.name === 'expression') console.error('set val', {uniformedValues, json, validSubTypesMap, out, oldValues})
                // console.log('t2m setvalues',  {uniformedValues, c, json, json_4val});
                this.set_values(uniformedValues, c);
                // set other properties

                if (isValueRoot) for (let k in json) {
                    switch (k) {
                        case "values": case "value": case "instanceof": continue;
                    }
                    let oldV = (c.data as any)[k];
                    let v = json[k];
                    if (!Dummy.t2mIgnoreKeys.includes(k) && !EcoreXmiTags.includes(k) && !U.isShallowEqual(v, oldV)) {
                        (c.proxyObject as any)[k] = v;
                    }
                }

            })
            return c.proxyObject as this;
        }
    }


    protected get_derived(c: Context): this["derived"] { return (this.get_instanceof(c) as LReference).derived; }/*
    protected get_derived_read(c: Context): this["derived_read"] { return (this.get_instanceof(c) as LReference).derived_read; }
    protected get_derived_write(c: Context): this["derived_write"] { return (this.get_instanceof(c) as LReference).derived_write; }*/
    protected set_derived(val: this["derived"], context: Context): boolean { return this.cannotSet('LValue.derived'); }/*
    protected set_derived_read(val: this["derived_read"], context: Context): boolean { return this.cannotSet('LValue.derived_read'); }
    protected set_derived_write(val: this["derived_write"], context: Context): boolean { return this.cannotSet('LValue.derived_write'); }*/

    add(...val: any[]): void { return this.cannotCall("LValue.add"); }
    __info_of__add: Info = {type: "(...val: any|any[]) => void", txt: "Adds a value in the current value collection"}
    get_add(c: Context): (...val: any[] | this["values"])=>void{
        return (...val: any[] | this["values"]) => { this.set_values([...c.data.values, ...val.map(v => v?.id || v)], c); }
    }

    // if an element is contained twice and removed once, only 1 is removed. [1, 2, 2, 2, 3] - [2, 2] = [1, 2, 3]
    remove(...val: any[]): void{ return this.cannotCall("LValue.remove"); }
    __info_of__remove: Info = {type: "(...val: any) => void", txt: "Deletes a value in the current value collection, or none if the element is not found."}
    get_remove(c: Context): (...val: this["values"])=>void {
        return (...val: any[] | this["values"]) => {
            val = val.map(v => v?.id || v);
            let indices = [];
            let values = c.data.values;
            for (let i = 0; i < values.length; i++) {
                if (val.includes(values[i])) indices.push(i);
            }
            this.get_removeByIndex(c)(...indices); }
    }
    removeByIndex(...val: number[]): void{ return this.cannotCall("LValue.removeByIndex"); }
    __info_of__removeByIndex: Info = {type: "(...indices: number) => removed[]", txt: "Deletes a value in the current value collection, or none if the element is not found."}
    get_removeByIndex(c: Context): (...indices: number[])=>void{ return (...indices: number[]) => {
        // reducer is ill-typed, so must force typings
        const indexMap: GObject = indices.reduce<GObject|number>(((accumulator: GObject, currentValue: number) => { accumulator[currentValue] = true; return accumulator;}) as any, {} as GObject) as any;
        this.set_values(c.data.values.filter((v,index) => !indexMap[index]), c);
        // this.set_values(c.data.values.filter((v,index) => indices.includes(index)));
    }
    }

    instantiableClasses(o?: GObject, loose: boolean = false, eligibleClasses?: LClass[], favoriteMatch?: LClass, allowNotInstantiables: boolean = true):LClass[] { return this.cannotCall("instantiableClasses"); }
    __info_of__instantiableClasses: Info = {type: "(o?: object, loose?: boolean) => LClass[]",
        txt: "List of all subclasses of the specified type, which can be used as reference values." +
            "\n<br>Abstract and Interface classes are excluded." +
            "\n<br>If the parameter \"o\" is specified, it will filter only the instances conforming to the object schema." +
            "\n<br>Results are sorted from tightest fit to loosest fit." +
            "\n<br>loose parameter set to true makes return instead a list of matching scores of all subclasses.", hidden: true}

    // warning: this can be called through model, c.data might be either a value or a model.
    get_instantiableClasses(c: Context): this["instantiableClasses"] {
        return (o?: GObject, loose: boolean = false, eligibleClasses?: LClass[], favoriteMatch?: LClass, allowNotInstantiables: boolean = true) =>
            LValue.getInstantiableClasses(this, c, o, loose, eligibleClasses, favoriteMatch, allowNotInstantiables); }


    // @eligibleClasses: search only between those targets.
    // @favoritematch: if this class is a valid match, it is given topmost priority regardless of tightness of excess features over the schema.
    // if a class name actually starts with $ character, it needs to be placed twice to get a match, as in class.$$name
    public static getInstantiableClasses(thiss: GObject<LValue|LModel>, c: LogicContext<DValue> | LogicContext<DModel>,
                                         schema?: GObject, loose: boolean = false, eligibleClasses?: LClass[], favoriteMatch?: LClass, allowNotInstantiables: boolean = true): LClass[] {
        // find eligible classes
        let isDValue: boolean =  c.data.className === "DValue";
        let isDModel: boolean =  c.data.className === "DModel";
        let allowCrossRef: boolean;
        let m1: LModel | undefined;
        let m2: LModel | undefined;
        let dval: DModel | DValue = c.data;
        /*if (isDValue) */allowCrossRef = (dval as DValue).allowCrossReference;
        /*else*/ if (isDModel) {
            if (!m1) m1 = (thiss as any).get_model(c);
            if (!m2) m2 = m1?.instanceof;
            allowCrossRef = (dval as DModel).dependencies?.length > 0;
        }
        let isShapeless = !c.data.instanceof;
        let type: LClass | undefined = isShapeless || !isDValue ? undefined : thiss.get_type(c) as LClass;
        let isReference = !!type && type.className === "DClass";
        if (isDValue && !isReference && !isShapeless) return []; // case DValue<Attribute>
        if (!eligibleClasses) {
            if (isReference && !isShapeless) { eligibleClasses = [type as LClass, ...(type as LClass).allSubClasses]; }
            // @ts-ignore
            else {
                if (!m1) m1 = (thiss as any).get_model(c);
                if (!m2) m2 = m1?.instanceof;
                if (allowCrossRef) eligibleClasses = m2?.crossClasses || [];
                else eligibleClasses = m2?.classes || []; }
        }
        let scoreMap: Dictionary<Pointer, SchemaMatchingScore> = {};
        for (let c of eligibleClasses) {
            let raw = c.__raw as DClass;
            let instantiable = !(raw.abstract || raw.interface || raw.isSingleton);
            // if (!loose && instantiable) return false;
            if (scoreMap[raw.id]) continue;
            else if (!allowNotInstantiables && !instantiable) continue;
            else scoreMap[raw.id] = {class:c, instantiable, isPartial: raw.partial} as any;
        }
        if (schema) {
            // const fix$ = (vals: string[]) => vals.map(v=> (TargetableProxyHandler.childKeys[k[0]]) ? v.substring(1) : v);
            const fix$ = (obj: GObject) => {
                let ret: GObject = {};
                for (let k in obj) {
                    let k1 :string = (TargetableProxyHandler.childKeys[k[0]]) ? k.substring(1) : k;
                    ret[k1] = obj[k];
                }
                return ret;
            }
            schema = fix$(schema);
            let keys: string[] = Object.keys(schema);
            for (let ptr in scoreMap) {
                let score = scoreMap[ptr];
                let childNameArr = score.class.childNames;
                score.namesMap = U.objectFromArrayValues(childNameArr);
                let diff = Uobj.objdiff(score.namesMap, schema);
                // console.log( "objDiff", {schema, names:score.namesMap, data:score.class});
                score.id = ptr;
                score.excessFeatures = diff.removed;
                score.missingFeatures = diff.added;
                score.matchingFeatures = {...diff.changed, ...diff.unchanged};
                score.excessFeaturesCount = Object.keys(score.excessFeatures).length;
                score.missingFeaturesCount = Object.keys(score.missingFeatures).length;
                score.matchingFeaturesCount = Object.keys(score.matchingFeatures).length;
                let scoretmp: number = 1;
                if (childNameArr.length) scoretmp -= score.missingFeaturesCount / childNameArr.length;
                if (keys.length) scoretmp -= score.excessFeaturesCount / keys.length;
                score.score = Math.round(((score.instantiable ? 0 : -1) + scoretmp)*100)/100;
            }
        }
        let sorted = Object.values(scoreMap);
        if (!loose) sorted = sorted.filter((s) => s.instantiable && (!s.missingFeaturesCount || s.isPartial));
        let favoriteMatchID: undefined | Pointer = favoriteMatch?.id;
        sorted = sorted.sort((a, b): number => {
            // return negative if a is less than b, positive if a is greater than b, and zero if they are equal.
            // but since default order is ascending and i want descending, o reverse it.
            if (a.instantiable && !b.instantiable) return -1;
            if (!a.instantiable && b.instantiable) return +1;
            if (a.missingFeaturesCount === 0 && b.missingFeaturesCount === 0) { // = 100% match case (might have excess, take tighter)
                // only if they are both valid full matches, explicit preference takes precedence. then tightness.
                if (a.id === favoriteMatchID) return -1;
                if (b.id === favoriteMatchID) return +1;
                if (a.matchingFeaturesCount !== b.matchingFeaturesCount) return -a.matchingFeaturesCount + b.matchingFeaturesCount;
                if (a.excessFeaturesCount !== b.excessFeaturesCount) return +a.excessFeaturesCount - b.excessFeaturesCount;
            }
            // < 100% match, but might be valid for partial classes.
            if (a.isPartial && !b.isPartial) return -1;
            if (!a.isPartial && b.isPartial) return +1;
            if (a.isPartial && b.isPartial) {
                // only if they are both valid partial matches, explicit preference takes precedence. then tightness.
                if (a.id === favoriteMatchID) return -1;
                if (b.id === favoriteMatchID) return +1;
            }
            // if both partials or none is partial
            // if (a.missingFeaturesCount !== b.missingFeaturesCount) return -a.missingFeaturesCount + b.missingFeaturesCount; should be same as matchingFeaturesCount
            if (a.matchingFeaturesCount !== b.matchingFeaturesCount) return -a.matchingFeaturesCount + b.matchingFeaturesCount;
            if (a.excessFeaturesCount !== b.excessFeaturesCount) return +a.excessFeaturesCount - b.excessFeaturesCount;
            return 0;
        });
        if (loose) return sorted as any;
        return sorted.map(score => score.class);
    }

    addObject(json?: GObject, metaclass: LClass | Pointer<DClass> | DocString<"ClassName"> | undefined | null = undefined): LObject{ return this.cannotCall("LValue.addObject"); }
    __info_of__addObject: Info = {type: "(json: object, instanceof?: LClass | string | null) => LObject",
        txt: "Appends an object instancing \"instanceof\" to the values.\n<br>Setting his own properties, and DValues according to the content of the parameter object.\n<br>" +
            "If instanceof is:<ul><li><b>a class or a class name</b>, it will instance that class, or a valid non-abstract subclass." +
            "\n<br/><b>null</b>, it will instantiate a shapeless object." +
            "\n<br/><b>undefined or missing</b>, it will first try to find a valid type in m2 or fail.</ul"}

    // warning: this can be called through model, c.data might be either a value or a model.
    /*
    @param metaclass: null means "shapeless", undefined means automatic or failure, never shapeless.
    type assignment priority:
    1) by explicit type argument
    1.1) treating it as a pointer
    1.2) treating it as a $class_name
    1.3) treating it as a DClass
*/
    public get_addObject(c: LogicContext<DValue> | LogicContext<DModel>): (json: GObject, metaclass?: Pack1<LClass> | DocString<"ClassName"> | null, forceCreation?:boolean)=>LObject{
        return (json: GObject = {}, metaclass: Pack1<LClass> | DocString<"ClassName"> | undefined | null = undefined, forceCreation:boolean = false): LObject => {
            let lobj: LObject = undefined as any;
            let father: Pointer<DValue> | Pointer<DModel> = '';
            let isDValue = c.data.className === "DValue";
            let isDModel = c.data.className === "DModel";

            // TRANSACTION(this.get_name(c as any)+'.addObject()', () => {
            let instanceoff: undefined | LAttribute | LReference = isDValue ? this.get_instanceof(c as Context) : undefined;
            let dinstanceoff: undefined | DAttribute | DReference = instanceoff && instanceoff.__raw;
            // let ShapelessObjectID =
            let isShapeless: boolean = !dinstanceoff; // || dinstanceoff && ((dinstanceoff?.id | dinstanceoff) === ShapelessObjectID);
            let isReference: boolean = !!(dinstanceoff && dinstanceoff.className === "DReference");
            if (isDValue && !isReference && !isShapeless) {
                Log.ee("cannot call addObject() on a DValue implementing an attribute", {dinstanceoff, thiss:c.data});
                return lobj;
            }
            let isContainment: boolean = (isDValue && this.get_containment(c as Context)) || isDModel;
            // if (metaclass === undefined) metaclass = "object"; // in this case, i first check if a class "object" exist, then make a shapeless object if not.
            let state: DState = store.getState();
            father = isContainment ? c.data.id : this.get_model(c).id;
            let constructorPointers: Partial<ObjectPointers> = {...json, father};

            // if undefined = explicitly told to make it shapeless. if null, it's automatic selection by value.type or m2-model classes.
            //console.log('Object.new3', {metaclass, forceCreation, json});
            if (metaclass !== null) {
                let lmetaclass: LClass | undefined;
                // find instance schema: 1) by explicit type argument
                if (metaclass) {
                    // find instance schema: 1.1) by pointer AND 1.3) by Dclass
                    lmetaclass = LPointerTargetable.from(metaclass, state);
                    // find instance schema: 1.2) by $class_name
                    if ((!lmetaclass || lmetaclass.className !== "DClass") && typeof metaclass === "string") {
                        let m2classes = c.proxyObject.model?.instanceof?.classes;
                        if (m2classes) lmetaclass = LPointerTargetable.from(m2classes["$" + metaclass] || m2classes[metaclass], state);
                        // if (!lmetaclass && typeof metaclass === "string" && metaclass.toLowerCase() === "object") lmetaclass = undefined;
                    }
                    //(window as any).debugg = LValue.getInstantiableClasses(this, c, json, true, lmetaclass ? [lmetaclass, ...lmetaclass.allSubClasses] : []);
                    // check if metaclass is found
                    if (!lmetaclass || lmetaclass.className !== "DClass") {
                        Log.ee("provided schema type does not belong to a Class, cannot intantiate.", {lmetaclass, schema:metaclass, this:c.data})
                        return lobj;
                    };
                    // check if metaclass is valid (instantiable in the callee collection: .values or .objects)
                    // console.log("isExtending", {lmetaclass, type: isDValue && this.get_type?.(c as any)});
                    if (isDValue && !lmetaclass.isExtending(this.get_type(c as Context) as LClass)) {
                        Log.ee("provided schema type does not extend this.type, cannot intantiate.", {lmetaclass, schema:metaclass, this:c.data});
                        return lobj;
                    }
                }
                // find instance schema: 2) by dvalue.type
                else if (isDValue && !isShapeless) {
                    lmetaclass = this.get_type(c as Context) as LClass;
                }
                // phase 2: using lmetaclass (if found), i set constructorPointers.instanceof
                // if requested type is found. but might be abstract, so i filter the best subclass match
                if (lmetaclass) {
                    if (forceCreation && metaclass) {
                        constructorPointers.instanceof = (typeof metaclass === 'string' ? metaclass : (metaclass as any).id);
                    }
                    else {
                        constructorPointers.instanceof = LValue.getInstantiableClasses(this, c, json, false,
                            [lmetaclass, ...lmetaclass.allSubClasses], lmetaclass)[0] as any; // actually a L-class, but "ObjectPointers" can accept them too.
                    }
                    if (!constructorPointers.instanceof) { // the whole if is just printing error.
                        let matches = LValue.getInstantiableClasses(this, c, json, true, [lmetaclass, ...lmetaclass.allSubClasses]);
                        if (lmetaclass?.isSingleton) Log.ee("addObject(schema) cannot instantiate " + metaclass + " because it is a singleton.", {json, matches, this: c.data});
                        Log.ee("addObject(schema) could not find a valid subtype of " + metaclass +
                            " conforming ot that schema to instantiate an object.\n" + (matches.length ? "closest match was: " + matches[0].name : ""),
                            {json, matches, this: c.data});
                        return lobj;
                    }
                }
                // if not found, i look among all m2classes
                else if (!isDValue || isShapeless) {
                    // if shapelessvalue.addObject() --> infer schema from json keys and ref sub-types best match
                    // if model.addObject() --> find best match within all classes
                    (window as any).debugg = this.get_model(c).instantiableClasses(json, true);
                    constructorPointers.instanceof = this.get_model(c).instantiableClasses(json, false)[0] as any // actually a L-class, but "ObjectPointers" can accept them too.
                    if (!constructorPointers.instanceof) { // the whole if is just printing error.
                        let matches = isDValue ? this.get_instantiableClasses(c as Context)(json, true) : this.get_model(c).instantiableClasses(json, true);
                        let type: LClassifier = isDValue ? this.get_type(c as Context) : undefined as any;
                        Log.ee("LValue.addObject(schema) could not find a valid " + (c.data.className === "DValue" ? "subtype of " + type.name : "type") +
                            " conforming ot that schema to instantiate an object.\n" + (matches.length ? "closest match was: " + (matches[0] as any)?.class.name : ""), {json, type, matches, thiss: c.data});
                        return lobj;
                    }
                }
                if (!constructorPointers.instanceof && isDValue && !isShapeless) {
                    Log.ee("could not find an instantiable subtype for given schema and type " + instanceoff?.type?.name, {schema: json, type: instanceoff?.type})
                    return lobj;
                }
            }
            // both dmodel.objects nad dvalue.values are updated by the Constructors by passing father parameter.
            // phase 3: create object according to schema (or shapeless) and update parent container collection.
            // console.log("Object.new3", {constructorPointers});
            if (!constructorPointers.name && constructorPointers.instanceof){
                let meta = L.from(constructorPointers.instanceof) as LClass;
                if (meta.isSingleton){ constructorPointers.name = meta.name; }
            }
            // ── Uniqueness (R-S1-2): the create consults the SAME verdict as the rename ──
            //
            // This is the point both ways cross: `LValue.get_addObject` is defined once and
            // serves `LModel.addObject` (a root) and `LValue.addObject` (a contained instance),
            // and it sits in the same file as `LObject.set_name`. Until S1a the create reached
            // `DObject.new3` without ever passing a uniqueness check, so it could produce a
            // name the rename would have refused.
            //
            // The gate is on the EXPLICIT name only. With none given, `DObject.new3` computes
            // the auto-name from `defaultname`, whose namespace for a NESTED object is empty
            // (`LValue` does not override `get_children_idlist`), so gating that would refuse
            // the second `Add` of a containment slot. Declared and not closed — see
            // docs/discovery/discovery_2026-08-30_s1a_una_funzione_uniqueness.md §2 and §5.
            //
            // BEFORE the TRANSACTION, never inside it: nothing here wraps a creator (§3.3).
            if (constructorPointers.name) {
                const uniq = checkNameUniqueness({
                    father: LPointerTargetable.from(father) as unknown as LModelElement,
                    name: constructorPointers.name as string,
                });
                if (!uniq.ok) {
                    toast.error(uniq.reason as string, { title: 'Validation failed' });
                    Log.ww('addObject() refused: ' + uniq.reason, {json, father, thiss: c.data});
                    return lobj;
                }
            }
            TRANSACTION(this.get_name(c as any)+'.addObject()', () => {
                let dobj = DObject.new3(constructorPointers, () => { }, isDModel?DModel:DValue, true);
                if (isReference && !isContainment){
                    // console.log("set values in addobject", {dobj, c, d: c.data, vals: (c.data as any).values, m2v: c.proxyObject.instanceof});
                    // if is ref containment, object.father is set to value, which also appends the object to this.values
                    // if it's model, object.father = model, and it goes in model.objects and not in values.
                    // if it's non-containment value, it goes in model but also appended to this.values
                    // ? if schemaless acts like a containment ref so still fine ?
                    this.set_values([...(c as Context).data.values, dobj.id], c as Context)
                }
                // phase 4: set sub-DDalues.values according to json data provided, or create them if they were missing in partial class match.
                lobj = LPointerTargetable.fromD(dobj);
                let dobjkeys = Object.keys(dobj);

                // update lmetaclass from candidate root, to selected instance (sub-type)
                let lmetaclass: LClass | undefined = constructorPointers.instanceof && LPointerTargetable.wrap(constructorPointers.instanceof);
                let isPartial: boolean = !!lmetaclass?.partial;
                let childnames: Dictionary<string> = lmetaclass ? U.objectFromArrayValues(lmetaclass.childNames) : {};
                // because at current time Constructor.setPtr actions are not executed yet. so dobject.features is empty, even through LPoint.from(valueid) canaccess the "pending" local dvalue not in store.
                setTimeout(()=>TRANSACTION(this.get_name(c as any)+'.addObject() initializing values', ()=>{
                    for (let key in json) {
                        if (TargetableProxyHandler.childKeys[key[0]]) { // if $ is prepended, priority is first and only child values check
                            if (key in childnames) { // if child dvalue with that name including char $ exist, like in "$" + "$name"
                                (lobj as GObject<LObject>)["$" + key].values = json[key];
                                continue;
                            }
                            let key1 = key.substring(1);
                            if (key1 in childnames) { // if child dvalue with that name excluding char $ exist, like in "$" + "name" (as normal)
                                (lobj as GObject<LObject>)["$" + key1].values = json[key];
                                continue;
                            }
                            // if child dvalue with that name do not exist
                            if (isShapeless || isPartial) { lobj.addValue(key, undefined, json[key], false); continue; }
                            // this should never happen, if there is a mismatch in finding the correct type conforming to the schema, the function should have already stopped and returned before.
                            Log.eDevv('addObject(schema) error: cannot find value collection named "' + key + ' " as defined in the schema parameter.',
                                {lmetaclass, this:c.data, instanceof: constructorPointers.instanceof});
                            continue;
                        }
                        // if $ is NOT prepended, priority is inverted: first DObject properties, then child values
                        if (key in dobjkeys) { (lobj as GObject<LObject>)[key] = json[key]; continue; }
                        else {
                            // redoing the whole childmatch attempt for shaped and shapeless, when first char is not $, as a fallback.
                            if (key in childnames) { // if child dvalue with that name excluding char $ exist, like in "$" + "name" (as normal)
                                let feature = (lobj as GObject<LObject>)["$" + key];
                                // console.log("get_addObject() adding values", {lobj, key, feature, json, childnames, d:constructorPointers.instanceof});
                                feature.values = json[key];
                                continue;
                            }
                            else if (isShapeless || isPartial) { lobj.addValue(key, undefined, json[key], false); continue; }
                            Log.eDevv('addObject(schema) error: cannot find value collection named "' + key + ' " as defined in the schema parameter.',
                                {lmetaclass, this:c.data, instanceof: constructorPointers.instanceof, dobjkeys});
                            continue;
                        }
                    }
                    // #235: attribute defaults for the slots the json did not fill. Same deferred
                    // TRANSACTION as the json values, value writes only (no creator nested).
                    if (lmetaclass) {
                        writeAttributeDefaults(lobj, computeAttributeDefaults(describeAttributes(lmetaclass.allAttributes), Object.keys(json)));
                    }
                }), U.UpdatingTimer * 2);
            });
            return lobj;
        }
    }


    // What a slot owns are its children, so `.delete()` cascades into them for every caller (Dummy.ts:84):
    // every DObject of a composition slot, and in any other slot the DObjects it fathered (an aggregation
    // that re-fathered them, a shapeless slot). An element a slot merely lists stays. R-NEST-2, R-NEST-5;
    // the plan's walk, deleteDraw.descendantsOf, applies the same rule. The auto-name does not read this
    // list for a slot father (it asks getNamespaceOf, see DObject.autoName).
    protected get_children_idlist(context: Context): Pointer<DAnnotation | DObject, 1, 'N'> {
        const idlookup = store.getState().idlookup as GObject;
        const composition = (idlookup[context.data.instanceof as any] as GObject)?.composition === true;
        const owned = ((context.data.values ?? []) as any[]).filter((v: any) => typeof v === 'string'
            && (idlookup[v] as GObject)?.className === DObject.cname
            && (composition || (idlookup[v] as GObject).father === context.data.id));
        return [...super.get_children_idlist(context) as Pointer<DAnnotation | DObject, 1, 'N'>, ...owned];
    }
    protected get_edges(context: Context): this["edges"] { return LPointerTargetable.fromPointer(context.data.edges) || []; }
    protected get_fromlfeature<C, T extends keyof (NonNullable<C>)>(meta: C, key: T): NonNullable<C>[T] { return meta ? (meta as any)[key] : undefined as any; }
    protected get_opposite(context: Context): LReference["opposite"] { return this.get_fromlfeature(context.proxyObject.instanceof as LReference, "opposite"); }
    protected get_container(context: Context): LReference["container"] { return this.get_fromlfeature(context.proxyObject.instanceof as LReference, "container"); }
    protected get_isContainment(c: Context): LReference["containment"] { return this.get_containment(c); }
    protected get_containment(context: Context): LReference["containment"] {
        let iof = context.proxyObject.instanceof;
        if (!iof) return true; // shapeless
        return this.get_fromlfeature(iof as LReference, "containment"); }
    // protected get_defaultValueLiteral(context: Context): LStructuralFeature["defaultValueLiteral"] { return this.get_fromlfeature(context.proxyObject.instanceof, "defaultValueLiteral"); }
    protected get_defaultValue(context: Context): LStructuralFeature["defaultValue"] { return this.get_fromlfeature(context.proxyObject.instanceof, "defaultValue"); }
    protected get_defaultderived(context: Context): DStructuralFeature["derived"] { return this.get_fromlfeature(context.proxyObject.instanceof, "derived"); }
    protected get_defaultunsettable(context: Context): LStructuralFeature["unsettable"] { return this.get_fromlfeature(context.proxyObject.instanceof, "unsettable"); }
    protected get_defaulttransient(context: Context): LStructuralFeature["transient"] { return this.get_fromlfeature(context.proxyObject.instanceof, "transient"); }
    protected get_isVolatile(c: Context): LReference["volatile"] { return this.get_volatile(c); }
    protected get_volatile(context: Context): LStructuralFeature["volatile"] { return this.get_fromlfeature(context.proxyObject.instanceof, "volatile"); }
    protected get_isChangeable(context: Context): LStructuralFeature["changeable"] { return this.get_changeable(context); }
    protected get_changeable(context: Context): LStructuralFeature["changeable"] { return this.get_fromlfeature(context.proxyObject.instanceof, "changeable"); }
    protected get_isRequired(context: Context): LStructuralFeature["required"] { return this.get_required(context); }
    protected get_required(context: Context): LStructuralFeature["required"] { return this.get_fromlfeature(context.proxyObject.instanceof, "required"); }
    protected get_isUnique(context: Context): LStructuralFeature["unique"] { return this.get_unique(context); }
    protected get_unique(context: Context): LStructuralFeature["unique"] { return this.get_fromlfeature(context.proxyObject.instanceof, "unique"); }
    protected get_isMany(context: Context): LStructuralFeature["many"] { return this.get_many(context); }
    protected get_many(context: Context): LStructuralFeature["many"] { return this.get_fromlfeature(context.proxyObject.instanceof, "many"); }
    protected get_upperbound(c: Context): LStructuralFeature["upperBound"] { return this.get_upperBound(c); }
    protected get_lowerbound(c: Context): LStructuralFeature["lowerBound"] { return this.get_lowerBound(c); }
    protected get_upperBound(context: Context): LStructuralFeature["upperBound"] { return this.get_fromlfeature(context.proxyObject.instanceof, "upperBound"); }
    protected get_lowerBound(context: Context): LStructuralFeature["lowerBound"] { return this.get_fromlfeature(context.proxyObject.instanceof, "lowerBound"); }
    protected get_ordered(context: Context): LStructuralFeature["ordered"] { return this.get_fromlfeature(context.proxyObject.instanceof, "ordered"); }
    protected get_enumType(context: Context): LStructuralFeature["enumType"] { return this.get_fromlfeature(context.proxyObject.instanceof, "enumType"); }
    protected get_classType(context: Context): LStructuralFeature["classType"] { return this.get_fromlfeature(context.proxyObject.instanceof, "classType"); }
    protected get_primitiveType(context: Context): LStructuralFeature["primitiveType"] { return this.get_fromlfeature(context.proxyObject.instanceof, "primitiveType"); }
    get_type(context: Context): LStructuralFeature["type"] { return this.get_fromlfeature(context.proxyObject.instanceof, "type"); }
    // protected get_fullname(context: Context): LStructuralFeature["fullname"] { return this.get_fromlfeature(context.proxyObject.instanceof, "fullname"); }
    protected get_namespace(context: Context): LStructuralFeature["namespace"] { return this.get_fromlfeature(context.proxyObject.instanceof, "namespace"); }
    protected get_name(context: Context): LStructuralFeature["name"] { return context.data.instanceof ? this.get_fromlfeature(context.proxyObject.instanceof, "name") : context.data.name || ''; }

    protected get_instanceof(context: Context): this["instanceof"] {
        const pointer = context.data.instanceof;
        if (!pointer) return undefined;
        return LPointerTargetable.from(pointer)
    }


    set_instanceof(val: Pack1<this["instanceof"]>, c: Context): boolean {
        this.cannotSet("LValue.set instanceof"); // if you enable it, check lobject implementation
        /* let metaptr = Pointers.from<DNamedElement>(val as any);
        if (metaptr === c.data.instanceof) return true;
        TRANSACTION(this.get_name(c)+'.instanceof', ()=>{
            SetFieldAction.new(c.data, 'instanceof', metaptr, "", true);
        }, this.get_instanceof(c)?.fullname, LPointerTargetable.wrap(metaptr)?.fullname)*/
        return true;
    }

    protected get_isMirage(context: Context): this["isMirage"] { return !!context.data.isMirage; }
    protected set_isMirage(val: this["isMirage"], c: Context): boolean {
        val = U.fromBoolString(val);
        if (val === !!c.data.isMirage) return true;
        TRANSACTION(this.get_name(c)+'.isMirage', ()=>{
            SetFieldAction.new(c.data, 'isMirage', val, "", false);
        }, c.data.isMirage, val)
        return true;
    }

    typeStr!:string; // derivate attribute, abstract
    typeString!:string; // derivate attribute, abstract
    __info_of__typeStr: Info = {type: ShortAttribETypes.EString, txt: <div>Alias of<i>this.typeString</i></div>}
    __info_of__typeString: Info = {type: ShortAttribETypes.EString, txt: <div>Stringified version of <i>this.type</i></div>}
    protected get_typeString(c: Context): string { return this.get_typeStr(c); }
    // @ts-ignore
    protected get_typeStr(c: Context): string { return LObject.singleton.get_typeStr.call(this, c); }

    // individual value getters
    // if withMetaInfo, returns a wrapper for the first non-empty value found containing his index and metainfo
    protected get_value<T extends boolean>(context: Context, namedPointers: boolean = false, ecorePointers: boolean = false,
                                           shapeless: boolean = false, keepempties: boolean = true, withmetainfo: T = false as T): T extends true ? ValueDetail : this["value"]{
        return this.get_values(context, true, namedPointers, ecorePointers, shapeless, keepempties, withmetainfo, 1)[0] as any;
    }
    public getValue<T extends boolean>(namedPointers: boolean = false, ecorePointers: boolean = false, shapeless: boolean = false, keepempties: boolean = true,
                                       withmetainfo: T = false as T): T extends true ? ValueDetail : this["value"]{ return this.cannotCall("getValue"); }
    protected get_getValue(context: Context): this["getValue"] {
        return function (namedPointers: boolean = false, ecorePointers: boolean = false, shapeless: boolean = false,
                         keepempties: boolean = true, withmetainfo: boolean = false) {
            return LValue.prototype.get_value.apply(LValue.singleton, [context, namedPointers, ecorePointers, shapeless, keepempties, withmetainfo]) as any;
        }
    }

    // multiple value getters
    protected get_values<T extends boolean>(context: Context, fitSize: boolean = true, namedPointers: boolean = false, ecorePointers: boolean = false,
                                            shapeless: boolean = false, keepempties: boolean = true, withmetainfo?: T, maxlimit?: number,
                                            solveLiterals: "ordinals" | "literal_obj" | "literal_str" | "original" = "literal_obj")
        : (T extends undefined ? this["values"] : T extends false ? this["values"] : ValueDetail[]) & {type?: string}  {
        const ldata = context.proxyObject;
        const ddata = context.data;
        let typestr: string = this.get_typeString(context);
        let ret: any[];

        if (ddata.topic) {
            /*
            let value: any = store.getState()['topics'];
            const path = data.topic.split('.');
            for(const field of path) value = value[field];
            let ret: any = [value];*/
            const topics = store.getState()['topics'];
            const val = U.extractValueFromTopic(topics, ddata.topic);
            ret = Array.isArray(val) ? val : [val];
            //return ret;
        }
        else ret = [...ddata.values];
        (ret as any).type = typestr; // 'topic';

        let meta: LAttribute | LReference | undefined = shapeless ? undefined : ldata.instanceof;
        let dmeta: undefined | DAttribute | DReference = meta?.__raw;

        // if (meta && meta.className === DReference.name) ret = LPointerTargetable.fromArr(ret as DObject[]);


        if (dmeta?.derived) {
            // reducer.ts:1093 keeps the line that would populate this map commented out, so the
            // entry is missing for every element and this read used to throw on any derived
            // feature. Same lazy-create idiom as ocl.tsx:80-81.
            let td = transientProperties.modelElement[dmeta.id];
            if (!td) transientProperties.modelElement[dmeta.id] = td = new DataTransientProperties();
            if (!td.derived_read) {
                try {
                    let txt = dmeta.derived_read || '(data, originalValues)=>{return originalValues}';
                    // data.derived examples: '(d, o)=>3', '(ddd, ooo)=>{return 3}',
                    td.derived_read = new Function('data, originalValues', 'return ('+txt+')(data, originalValues)') as Function2;
                }
                catch (error: any) {
                    Log.ee('invalid derived (get) attribute expression: ' + dmeta.name, {error, derivedText:dmeta.derived_read});
                }
                if (td.derived_read) try {
                    ret = td.derived_read(ldata, ret);
                    if (ret === undefined) ret = [];
                    if (!Array.isArray(ret)) ret = [ret];
                }
                catch (error: any) {
                    Log.ee('Error during derived (get) attribute evaluation: ' + dmeta.name, {error, derivedText:dmeta.derived_read});
                }
            }
        }

        (ret as GObject).type = typestr;
        if (!Array.isArray(ret)) ret = [];
        if (dmeta && fitSize && ret.length < dmeta.lowerBound && dmeta.lowerBound > 0) {
            let times = dmeta.lowerBound - ret.length;
            while (times-- > 0) ret.push(undefined);
            // ret.length = meta.lowerBound; not really working for expanding, it says "emptyx10" or so. doing .map() only iterates "existing" elements. behaves like as it's smaller.
        }
        if (maxlimit !== undefined) ret.length = maxlimit;
        else if (dmeta && fitSize && ret.length > dmeta.upperBound && dmeta.upperBound >= 0) ret.length = dmeta.upperBound;

        // console.log("get_values sizefixed", {fitSize, arguments, upperbound:dmeta?.upperBound, lowerbound: dmeta?.lowerBound, len: ret.length, len0: context.data.values.length});
        let numbermax = 0, numbermin = 0, round = true;
        // ret is always an array of raw values before this point, eventually padded with lowerbound or trimmed at upperbound

        let index = 0;
        if (withmetainfo) { ret = ret.map(r => {return {value:r, rawValue: r, index: index++, hidden: false} as ValueDetail}); }
        let mapperfunc: (a:any)=>any = undefined as any;
        let numbercasting = (v: any): number => {
            if (typeof v !== "number") {
                if (!v) v = 0;
                else if (v === "true") v = 1;
                else if (v.constructor?.name=== "Date") v = v.getTime();
                else if (typeof v === "string") {
                    // console.log("number casting:", v,  U.getFirstNumber(v+'', true), {numbermax, numbermin});
                    v = U.getFirstNumber(v+'', !round);
                } else return NaN;
            }
            v = Math.min(numbermax, Math.max(numbermin, v));
            return round ? Math.round(v) : v;
        };
        switch (typestr) {
            case "shapeless":
                let state: DState = store.getState();
                mapperfunc = (val: any) => {
                    if (!val || typeof val !== "string") return val;
                    let l: any = LPointerTargetable.fromPointer(val, state);
                    if (!l) return val;
                    if (l.className === DEnumLiteral.cname) { l = (l as DEnumLiteral).literal; } else
                    if (namedPointers) { l = (l.name ? ("@" + l.name) : (l as GObject)["@"+l.name]?.__raw?.values?.[0] || ("#" + l.className));}
                    else if (ecorePointers){ l = l.ecorePointer(); }
                    return l;
                };
                if (withmetainfo) ret.forEach((struct: ValueDetail) => { struct.value = mapperfunc(struct.value); });
                else ret = ret.map(mapperfunc);
                break;
            default: // it's a reference or enum
                let lenum: LEnumerator = undefined as any;
                let type: LClassifier = (meta as LStructuralFeature)?.type;
                if (type?.className === DEnumerator.cname) {
                    lenum = type as LEnumerator;
                    mapperfunc = (r: any) => {
                        if (solveLiterals === "original") return r;
                        numbermin = 0;
                        numbermax = (solveLiterals === "ordinals") ? Number.POSITIVE_INFINITY : 0;
                        let lit: LEnumLiteral | undefined
                        if (typeof r === "string") lit = Pointers.isPointer(r) ? LPointerTargetable.fromPointer(r) : (lenum as any)["@"+r];
                        else if (typeof r === "number") lit = lenum.ordinals[r];
                        switch (solveLiterals) {
                            default:
                            case "literal_obj": return lit;
                            // if r was a number and a valid ordinal (found literal through him) return r. if r was a string, don't return r but lenum["@"+r].ordinal
                            case "ordinals": return (typeof r === "number" ? (lit ? r : undefined) : lit?.ordinal);
                            case "literal_str": return (typeof r === "string" ? (lit ? r : undefined) : lit?.literal);
                        }
                    }
                } else if (!type.isPrimitive && type?.className === DClass.cname) mapperfunc = (r: any) => r && LPointerTargetable.fromPointer(r);
                else mapperfunc = (r: any) => r;
                if (withmetainfo) ret.forEach((struct: ValueDetail) => { struct.value = mapperfunc(struct.value); });
                else ret = ret.map(mapperfunc);

                // now ret is pointed DEnumLiteral or DObject or MetaInfoStructure<>
                if (type?.className === DEnumerator.cname) {
                    // replace numeric literals, mapped to literal ordinal. can happen with type switches
                    /*
                    if (solveLiterals) {
                        mapperfunc = (lit: LEnumLiteral|number) => {
                            numbermax = Number.POSITIVE_INFINITY;
                            numbermin = 0;
                            let ordinal = numbercasting(lit);
                            return isNaN(ordinal) ? lit : (meta!.type as LEnumerator).ordinals[ordinal];
                        }
                        if (withmetainfo) ret.forEach((struct: ValueDetail) => { struct.value = mapperfunc(struct.value); });
                        else ret = ret.map(mapperfunc);
                    }*/
                    let filterfunc = (l: LEnumLiteral) => {
                        if (!l) return keepempties; return l.father?.id === (meta as LAttribute).type.id;
                    };
                    if (withmetainfo) ret.forEach(struct=> struct.hidden = !filterfunc(struct.value as LEnumLiteral));
                    /*
                    if (withmetainfo) for (let struct of ret as ValueDetail[]) { bug with empty elements, arr.forEach skips them but for loop doesn't
                        console.log("with metainfo", {v: struct?.value, struct, ret});
                        struct.hidden = !filterfunc(struct.value as LEnumLiteral);
                    } // && 'literal target is not of the correct type requested by metamodel'; }*/
                    else ret = ret.filter(filterfunc);
                    // todo: questo comportamento implica che quando importo un literal come testo da .ecore, devo assegnargli
                    //  il puntatore al suo literal se trovato, altrimenti resta val[i] di tipo string/shapeless
                    if (namedPointers) {
                        mapperfunc = (lit?: LEnumLiteral) => lit?.name;
                        if (withmetainfo) ret.forEach((struct: ValueDetail) => { struct.value = mapperfunc(struct.value); });
                        else ret = ret.map(mapperfunc);
                    }
                    break;
                }
                // is reference with assigned shape (and type) -> filter correct typed targets
                if (meta) {
                    let filterfunc = (l: LObject) => {
                        // hide values with a value that is not a pointer to correct type (but keep empties if requested)
                        //let isExtending = l.instanceof?.isExtending((meta as LReference).type); // damiano: todo test & debug isextending
                        let isExtending = true;
                        return keepempties && !l ? true : isExtending;
                    };
                    if (withmetainfo) for(let struct of ret as ValueDetail[]) { struct.hidden = !filterfunc(struct.value as LObject); } // && "ref target is not of correct type"; }
                    else ret = ret.filter(filterfunc);
                }
                // shaped (with m2-reference) but pointing to a shapeless object. can happen
                if (namedPointers) {
                    let mapperfunc = (l:LObject) => l && (l.name ? ("@" + l.name) : (l as GObject)["@"+l.name]?.__raw?.values?.[0] || ("#" + l.className));
                    if (withmetainfo) ret.forEach((struct: ValueDetail)=>{ struct.value = mapperfunc(struct.value as LObject); });
                    else ret = ret.map(mapperfunc);
                }
                else if (ecorePointers && !(meta as LReference).containment){
                    mapperfunc = (lval: LObject) => lval && lval.ecorePointer();
                    if (withmetainfo) ret.forEach((struct: ValueDetail)=>{ struct.value = mapperfunc(struct.value as LObject); });
                    else ret = ret.map(mapperfunc);
                    // throw new Error("values as EcorePointers: todo. for containment do nothing, just nest the obj. for non-containment put the ecore reference string in array vals")
                }
                break;
            case ShortAttribETypes.EByte:
                numbermin = -128;
                numbermax = 127;
                break;
            case ShortAttribETypes.EShort:
                numbermin = -32768;
                numbermax = 32767;
                break;
            case ShortAttribETypes.EInt:
                numbermin = -2147483648;
                numbermax = 2147483647;
                break
            case ShortAttribETypes.ELong:
                numbermin = -9223372036854775808;
                numbermax = 9223372036854775807;
                break;
            case ShortAttribETypes.EFloat:
            case ShortAttribETypes.EDouble:
                numbermin = Number.NEGATIVE_INFINITY;
                numbermax = Number.POSITIVE_INFINITY;
                round = false;
                break;
            case ShortAttribETypes.EString:
            case ShortAttribETypes.EDate:
            case ShortAttribETypes.Expression: // stored as text, like EString (R-SIM-44)
            case ShortAttribETypes.Action:
                mapperfunc = v => v ? v + '' : ''
                if (withmetainfo) ret.forEach((struct: ValueDetail)=>{ struct.value = mapperfunc(struct.value); });
                else ret = ret.map(mapperfunc);
                if (!ret[0] && (dmeta?.upperBound === 1 || (!dmeta && ret.length <= 1))
                    && typestr === ShortAttribETypes.EString && context.data.name?.toLowerCase() === 'name') {
                    // Identity slot (name:EString) empty → fall back to the owner's
                    // initialName, then data.name as emergency. Inline name+EString check
                    // mirrors LClass.identityAttribute (Step 1): intentional semantic
                    // duplication kept inline because this is a hot read path — calling the
                    // helper would mean navigating to the container LClass (extra proxy
                    // lookup + allocation per slot read). DValue.father is typed
                    // Pointer<DObject>, so no className guard: a non-object owner would
                    // simply lack initialName and degrade to o.name. Fully-empty case
                    // (slot + initialName + data.name all empty) → ret[0] stays unset,
                    // caller default applies.
                    let o = DObject.fromPointer(context.data.father);
                    // R-TXT-45, R-TXT-46 D1 (variant B): a slot WRITTEN with '' (raw first value
                    // '') is nameless; it yields only to data.name (a rename that wrote data.name
                    // alone), never to the auto-name. [] / hole / null (never written, D9): as before.
                    const writtenEmpty = context.data.values?.[0] === '';
                    const fallback = o && (writtenEmpty ? o.name : (o.initialName || o.name));
                    if (fallback) ret[0] = fallback;
                }
                break;
            case ShortAttribETypes.EChar:
                mapperfunc = v => v ? (v + '')[0] : 'A';
                if (withmetainfo) ret.forEach((struct: ValueDetail)=>{ struct.value = mapperfunc(struct.value); });
                else ret = ret.map(mapperfunc);
                break;
            case ShortAttribETypes.EBoolean:
                mapperfunc = v => typeof v === "boolean" ? v : U.fromBoolString(v+'', v?.length>0, false);
                if (withmetainfo) ret.forEach((struct: ValueDetail)=>{ struct.value = mapperfunc(struct.value); });
                else ret = ret.map(mapperfunc);
                break;
            case ShortAttribETypes.EVoid:
                if (withmetainfo) ret.forEach((struct: ValueDetail)=>struct.hidden = true);
                else ret = [];
                break;
        }
        // some kind of numeric type
        if (numbermax !== 0) {
            if (withmetainfo) ret.forEach((struct: ValueDetail)=>{ struct.value = numbercasting(struct.value); });
            else ret = ret.map(numbercasting);
        }
        return ret as any;
    }

    public getValues<T extends boolean>(fitSize: boolean = true, namedPointers: boolean = false, ecorePointers: boolean = false, shapeless: boolean = false,
                                        keepempties: boolean = true, withmetainfo?: T, maxlimit?: number)
        : (T extends undefined ? this["values"] : T extends false ? this["values"] : ValueDetail[]) & {type?: string} {
        return this.cannotCall("getValues"); }
    protected get_getValues(context: Context): this["getValues"] {
        return function (fitSize: boolean = true, namedPointers: boolean = true, ecorePointers: boolean = false,
                         shapeless: boolean = false, keepempties: boolean = false, withmetainfo: any = false, limit?: number) {
            return LValue.prototype.get_values.apply(LValue.singleton, [context, fitSize, namedPointers, ecorePointers, shapeless, keepempties, withmetainfo, limit]) as any;
        }
    }
    // stringified value getters
    public valuesString(keepemptyquotes?: boolean): string { return this.cannotCall("valuestring"); }
    public valuestring(keepemptyquotes?: boolean): string { return this.cannotCall("valuestring"); }
    private get_valuestring(context: Context): this["valuestring"] { return (keepemptyquotes?: boolean) => this.valuestring_impl(context, keepemptyquotes); }
    private get_valuesString(context: Context): this["valuestring"] { return (keepemptyquotes?: boolean) => this.valuestring_impl(context, keepemptyquotes); }
    private valuestring_impl(context: Context, keepemptyquotes?: boolean): string {
        let val = this.get_values(context, true, true, false, false, true);
        // console.log("valuestring_impl", {val});
        let ret: any;
        switch (val.length) {
            case 0: ret = ''; break;
            case 1: ret = val[0]; break;
            default:
                let havestrings: boolean = val.type === ShortAttribETypes.EString;
                let havechars: boolean = val.type === ShortAttribETypes.EChar;
                let havepointers: boolean = false;
                let haveLelements: boolean = false;
                for (let vall of [val[0]]) {
                    if ((vall as any)?.__isProxy) haveLelements = true;
                    /*else if (typeof vall === "string") { havestrings = true; havepointers = havepointers || vall.includes("Pointer"); }}
                     */
                }
                /*if (havepointers) {
                    val = LPointerTargetable.wrapAll(val);
                    haveLelements = true;
                }*//*
                if (haveLelements) {
                    val = val.map( l => l && (l.name ? ("@" + l.name) : ("#" + l.className)));
                }*/
                if (havestrings || havechars) {
                    let valstr = JSON.stringify(val);
                    if (!keepemptyquotes) valstr = U.replaceAll(valstr, "\"\"", "");
                    ret = valstr.substring(1, valstr.length-1);
                    break;
                }
                else ret = val.join(', ');
        }
        return (ret === undefined || ret === null ? '' : ret) + '';
    }

    public setValueAtPosition(index: number, val: this["values"][0], info?: Partial<SetValueAtPositionInfoType>): {success: boolean, reason?: string} {
        return this.cannotCall("setValueAtPosition"); }

    // only use through setValueAtPosition
    protected _clearValueAtPosition(context: Context, index: number, info0?: Partial<SetValueAtPositionInfoType>, skipSettingUndefined: boolean = false) {
        // if (!outactions) outactions = {clear:[], set:[]};
        if (index < 0) return;
        let info = (info0 || {}) as unknown as SetValueAtPositionInfoType;
        let oldVal = context.data.values[index];
        let oldTarget: LObject | undefined = typeof oldVal === "string" ? LObject.fromPointer(oldVal) : undefined;
        /////////////////////// if oldTarget is LObject, update his pointedBy
        // if (oldTarget) SetFieldAction.new(oldTarget, "pointedBy" '-=", ... no need? reducer should do this)

        /////////////////////// if ref is containment assign oldTarget father to DModel

        if (info.isContainment === undefined) {
            if (info.instanceof === undefined) info.instanceof = context.proxyObject.instanceof;
            if (info.instanceof){
                if (info.instanceof.className === DReference.cname) { info.isContainment = (info.instanceof as LReference).containment; }
                else info.isContainment = false;
            }
            else { info.isContainment = true; }
        }
        if (info.isContainment && oldTarget?.className === "DObject") {
            const modelId = context.proxyObject.model.id;
            SetFieldAction.new(oldVal as Pointer<DObject>, "father", modelId, undefined, true);
            // The evicted element is a root: the model lists it (R-NEST-4). Appended only when the model
            // does not list it yet, read before the TRANSACTION lands, so a move never duplicates it.
            if (!(((store.getState().idlookup as GObject)[modelId] as GObject)?.objects ?? []).includes(oldVal))
                SetFieldAction.new(modelId, 'objects', oldVal as any, '+=', true);
        }
        if (!skipSettingUndefined) SetFieldAction.new(context.data, 'values.' + index as any, undefined, '', info.isPtr);
    }
    // Caller contract (measured, docs/discovery/discovery_2026-09-01_eng1_containment_core.md B.4):
    // `index` is the caller's to own. This function derives the evicted occupant from
    // `c.data.values[index]`, and inside the propagation window of the previous write that read is
    // stale — so is `store.getState()`, which is why no read cures it. Two writes deriving the same
    // index from the store therefore both target it: the second overwrites the first, and the first
    // occupant is left with `father` on a slot that no longer lists it, with `{success: true}`
    // returned. Callers keep one index per gesture, or write the whole array in a single
    // `set_values`, where the indices are assigned on an array the caller holds.
    protected get_setValueAtPosition(c: Context): ((index: number, val: this["values"][0], info?: Partial<SetValueAtPositionInfoType>, outactions?:outactions, lname?: string) => {success: boolean, reason?: string}) {
        return (index: number, val: this["values"][0] | any, info0?: Partial<SetValueAtPositionInfoType>, outactions?: outactions, lname: string = ''): { success: boolean, reason?: string } => {
            if (!outactions) outactions = {clear:[], set:[], immediatefire: true}
            let isPtr: boolean = undefined as any;
            let lval: LObject | LEnumLiteral = undefined as any;
            if (val === null) val = undefined;
            let oldval = c.data.values[index];
            if (oldval === val) return { success: false, reason: "identical assignment" };
            let tmpval_id = Pointers.from(val);
            if (tmpval_id !== undefined && oldval === tmpval_id) return { success: false, reason: "identical object assignment" };
            let state = store.getState();
            if (tmpval_id && (val as any)?.className) {
                lval = LPointerTargetable.from(val, state) as LObject | LEnumLiteral;
                isPtr = !!(lval || Pointers.isPointer(oldval));//LPointerTargetable.wrap(oldval, state));
                val = tmpval_id;
            }
            let info = (info0 || {}) as unknown as SetValueAtPositionInfoType;
            if (isPtr === undefined) isPtr = (info.isPtr === undefined ? Pointers.isPointer(val) || Pointers.isPointer(oldval) : info.isPtr);


            // set sideeffect part
            if (val !== undefined) {
                if (isPtr) {
                    if (info.type === undefined) info.type = c.proxyObject.type;
                    if (info.instanceof === undefined) info.instanceof = c.proxyObject.instanceof;
                    if (info.isContainment === undefined) {
                        info.isContainment = !info.instanceof || (info.instanceof.className === DReference.cname && (info.instanceof as LReference).containment);
                    }
                    lval = LPointerTargetable.fromPointer(val);
                    if (!lval) return {success: false, reason: "invalid pointer: " + lval};
                    // is enum
                    if (lval.className === DEnumLiteral.cname) {
                        let lvale: LEnumLiteral = lval as LEnumLiteral;
                        if (info.instanceof && info.type && (lvale.father.id !== info.type.id)) return {success: false, reason: "target is not of correct literal type"};
                        // no need to do checks / other sideeffects other than pointedBy i think.
                    }
                    // console.log('set_value_' + index, {isContainment: info.isContainment, isRef: lval.className === DObject.cname, val})
                    // is ref
                    if (lval.className === DObject.cname){

                        let lvalo = lval as LObject;
                        //let lvalmeta: LClassifier | undefined = lvalo.instanceof;
                        // if (info.instanceof && info.type && (!(lvalmeta as LClass)?.isExtending(info.type))) return {success: false, reason: "target is not of correct type"}; damiano todo: enable and implement isExtending
                        if (info.fatherList === undefined) info.fatherList = c.proxyObject.fatherList;
                        if (info.isContainment) {
                            if ((info.fatherList as LPointerTargetable[]).map(father => father.id).includes(val))
                                return {success: false, reason: "cannot create a containment loop"}; // todo: in LReference.set_containment need to forbid setting to true if there is a loop
                            let oldContainer: LValue | LModel = lvalo.father;
                            let oldContainerValue: LValue = (oldContainer.className === DModel.cname) ? undefined as any : (oldContainer as LValue);
                            // detach contaied object from old parent
                            if (oldContainerValue && oldContainerValue.id !== c.data.id) outactions.clear.push(()=>{
                                let valarr: any[] = oldContainerValue.__raw.values;

                                for (let i = 0; i < valarr.length; i++) {
                                    let v = valarr[i];
                                    if (v === val) oldContainerValue.setValueAtPosition(i, undefined as any, undefined);
                                }

                            });
                            outactions.set.push(()=> {
                                SetFieldAction.new(val as Pointer<DObject>, "father", c.data.id, undefined, true)
                            });
                        }
                    }
                    // automatic? SetFieldAction.new(val as Pointer<DObject>, "pointedBy", PointedBy.fromID(c.data.id, "values." + index as any), "+=");
                } else {
                    // loose checks, i can assign any primitive to any primitive (will cast on get)
                    if (info.instanceof === undefined) info.instanceof = c.proxyObject.instanceof;
                    let metatype: string = (info.instanceof as LAttribute)?.typeToShortString() || "shapeless";
                    if (typeof val === "object") {
                        if (val.constructor === Date && (metatype !== "EString" && metatype !== "EDate" && metatype !== "shapeless"))
                            return {
                                success: false,
                                reason: "dates can only be assigned to values of type string or Date"
                            };
                        // return {success: false, reason: "objects are not assignable except for dates"}; maybe i allow this instead
                    }
                }
            }
            if (!lname) lname = this.get_name(c);
            TRANSACTION(lname+'.setValue('+index+': index)', ()=>{
                if (!outactions) return;
                // clear sideeffect part
                outactions.clear.push(()=>this._clearValueAtPosition(c, index, info, true));
                // console.log('set value index', {index, val, isPtr});
                // actual set
                outactions.set.push(()=>SetFieldAction.new(c.data, 'values.' + index as any, val, '', isPtr));
                if (index === 0 && lname?.toLowerCase() === 'name' && c.data.father) {
                    outactions.set.push(()=> SetFieldAction.new(c.data.father, 'name', val, '', false));
                }
                if (info.setMirage !== false) SetFieldAction.new(c.data, 'isMirage', false, '', false);

                if (outactions.immediatefire) {
                    for (let a of outactions.clear) a();
                    for (let a of outactions.set) a();
                }
            }, c.data.values[index], val)
            // todo: wrap this func and set toaster with failure message if it fails or better launch Log.w and bind toasts of different colors to Log funcs
            return {success: true};
        }
    }
    protected set_values(val0: orArr<D["values"]>, c: Context): boolean {
        let val: any = val0 as any;
        let modified = false;
        let meta = this.get_instanceof(c);
        let dmeta: DReference | DAttribute | undefined = meta?.__raw;
        let lname =  this.get_name(c);
        if (dmeta?.derived) {
            // reducer.ts:1093 keeps the line that would populate this map commented out, so the
            // entry is missing for every element and this read used to throw on any derived
            // feature. Same lazy-create idiom as ocl.tsx:80-81.
            let td = transientProperties.modelElement[dmeta.id];
            if (!td) transientProperties.modelElement[dmeta.id] = td = new DataTransientProperties();
            if (!td.derived_write) {
                try {
                    let txt = dmeta.derived_write || '(values, data, oldValues)=>{ data.values = values; }';
                    td.derived_write = new Function('values, data, oldValues', 'return ('+txt+')(data, originalValues)') as Function2;
                }
                catch (error: any) {
                    Log.ee('invalid derived (set) attribute expression: ' + lname, {error, derivedText:dmeta.derived_write});
                }
                if(td.derived_write) try {
                    TRANSACTION('changed ' +lname+' derived attributes', ()=>{
                        let ret = td?.derived_write?.(val, c.proxyObject, c.data.values);
                        if (ret !== undefined) {
                            val = ret;
                            modified = true;
                        }
                    })
                }
                catch (error: any) {
                    Log.ee('Error during derived (set) attribute evaluation: ' + lname, {error, derivedText:dmeta.derived_write});
                }
            }
        }

        val = (Array.isArray(val0) ? val0 : [val0]) as D["values"];
        // val.length = Math.max(val.length, c.data.values.length);
        let isContainment = this.get_isContainment(c);
        if (isContainment) { // remove duplicates in containment
            val = val.map((v: any) => v?.id || v);
            let idmap: Dictionary<string, true> = {}
            val = val.filter((e: any)=> { if (typeof e !== 'string' || !idmap[e]) return true; idmap[e] = true; return true;} )
        }
        TRANSACTION(this.get_fullname(c)+'.values', ()=>{
            let outactions: outactions = {clear:[], set:[], immediatefire: false};
            for (let i = 0; i < val.length; i++) {
                let out = this.get_setValueAtPosition(c)(i, val[i], {setMirage: false} as any, outactions, lname);
                modified = out.success || modified;
                // console.log('set_values', {val, i, modifiedreason:out});
            }
            let excess = c.data.values.length - val.length; // add - outactions.set.length + outactions.set.length ??
            while (excess-- > 0) {
                SetFieldAction.new(c.data.id, 'values', undefined as any, '-=', true);
            }
            for (let a of outactions.clear) a();
            for (let a of outactions.set) a();
            if (modified) c.data.isMirage && SetFieldAction.new(c.data, 'isMirage', false, '', false);
        });
        return true;

        // old implementation
        let list: any = val;
        let context = c;
        let l = context.proxyObject;
        let instanceoff: LReference | LAttribute | undefined = l.instanceof;
        let isRef: boolean | undefined = (!instanceoff ? undefined : instanceoff?.className === DReference.cname);
        SetFieldAction.new(context.data, 'values', list as any, '', false);
        // console.log("pre set_values actions", l, list, val, context);

        if (!l.instanceof || isRef && (instanceoff as LReference).containment) {
            let i = 0;

            for (let v0 of list) {
                // console.log("loop set_value actions", v, context.data, isRef, instanceoff, Pointers.isPointer(v));
                i++;
                if ((isRef || instanceoff === undefined) && Pointers.isPointer(v0)) { // if shapeless obj need to check val by val
                    let v = v0 as Pointer<DModelElement> //Pointer<DObject> | Pointer<DEnumLiteral>;
                    // console.log("loop set_value actions SET", {v, data:context.data, isRef, instanceoff, isPtr:Pointers.isPointer(v)});
                    let lval: LObject = LPointerTargetable.fromPointer(v);
                    let oldContainer: LValue | LModel = lval.father;
                    SetFieldAction.new(v, "pointedBy", PointedBy.fromID(context.data.id, "values." + i as any), "+=");
                    SetFieldAction.new(v, "father", context.data.id, undefined, true);
                    if (oldContainer.className === DModel.cname) continue;
                    let containerValue = (oldContainer as LValue);
                    // let oldContainerValues = [...containerValue.__raw.value]; U.arrayRemoveAll(oldContainerValues, v);
                    let oldContainerValues: Pointer[] = containerValue.__raw.values.map( va => va===v ? undefined as any : va);
                    SetFieldAction.new(containerValue.id, "values", oldContainerValues, "", true);

                    // todo: verify if works: remove val from old container
                    let oldv = context.data.values[i];
                    // if (Pointers.isPointer(oldv)) SetFieldAction.new(context.data.id, "contains", U.arrayRemoveAll([...context.data.contains], oldv), '', true);
                    // SetFieldAction.new(context.data.id, "contains", oldv as DObject["id"], undefined, true);

                }
            }
        }
        context.data.isMirage && SetFieldAction.new(context.data, 'isMirage', false, '', false);
        return true;
    }

    protected set_value(val: D["values"][0], c: Context): boolean {
        let v: ValueDetail = this.get_value(c, false, false, false, true, true);
        let val_id = (val as any)?.id || val;
        if (Pointers.isPointer(val_id) && c.data.values.includes(val_id as any) && this.get_isContainment(c)) { return true; }
        let r = this.get_setValueAtPosition(c)(v?.index || 0, val_id || val);
        Log.e(!r.success,  r.reason);
        return r.success;
    }

    hasCrossReference!: boolean;
    crossReferences!: LObject[];

    set_crossReferences(v: never, c: Context) { return this.cannotSet('crossReferences'); }
    set_hasCrossReference(v: never, c: Context) { return this.cannotSet('hasCrossReference'); }
    get_hasCrossReference(c: Context): this['hasCrossReference'] { return this.get_crossReferences(c).length > 0; }
    get_crossReferences(c: Context): this['crossReferences'] {
        if (!this.get_allowCrossReference(c)) return [];
        let refs = this.get_values(c);
        let mid = this.get_model(c).id;
        return refs.filter(r => (r as LObject)?.model?.id !== mid) as LObject[];
    }
    get_crossReference(c: Context): this['allowCrossReference'] { return this.get_allowCrossReference(c); }
    get_isCrossReference(c: Context): this['allowCrossReference'] { return this.get_allowCrossReference(c); }
    set_crossReference(v: this['allowCrossReference'], c: Context): boolean { return this.set_allowCrossReference(v, c); }
    set_isCrossReference(v: this['allowCrossReference'], c: Context): boolean { return this.set_allowCrossReference(v, c); }
    get_allowCrossReference(c: Context): boolean { return c.data.instanceof ? !!c.proxyObject.instanceof?.allowCrossReference : true; }
    set_allowCrossReference(v: this['allowCrossReference'], c: Context): boolean { return this.cannotSet('LValue.allowCrossReference'); }


    validTargetOptions!: MultiSelectOptGroup[];
    get_validTargetOptions(c: Context): this['validTargetOptions'] {
        let opts: MultiSelectOptGroup[] = [];
        this.get_validTargets(c, opts);
        return opts;
    }
    validTargetsJSX!: JSX.Element[];
    get_validTargetsJSX(c: Context): this['validTargetsJSX'] {
        let opts: MultiSelectOptGroup[] = [];
        this.get_validTargets(c, opts);
        return UX.options(opts);
    }
    validTargets!: (LObject | LEnumLiteral)[];
    get_validTargets(c: Context, out?: MultiSelectOptGroup[]): this['validTargets'] {
        let meta: LReference | LAttribute = this.get_instanceof(c) as LReference | LAttribute;
        let isShapeless = !meta;
        let isReference = isShapeless || meta.className === 'DReference';
        let isAttribute = isShapeless || meta.className === 'DAttribute';
        let isCrossRef = this.get_isCrossReference(c);
        let freeObjects: LObject[] = [];
        let boundObjects: LObject[] = [];
        let literals: LEnumLiteral[] = [];
        let m1: LModel = this.get_model(c);
        let m2 = m1.instanceof;
        // let map = (object: LNamedElement) => ({value:object.id, label: object.name});
        let map = (object: LNamedElement): MultiSelectOption => {
            let fname = object.fullname;
            return {value:object.id, label: isCrossRef ? fname : object.name, title: object.fullname}
        };
        if (isReference) {
            let isContainment: boolean = this.get_containment(c);
            let containerObjectsID: Pointer[] = this.get_fatherList(c).map(lm => lm.id);
            let validObjects = (isCrossRef ? m1.allCrossSubObjects : m1.allSubObjects)
            if (isContainment) validObjects = validObjects.filter(obj => !containerObjectsID.includes(obj.id));
            let type = meta.type;
            if (!isShapeless) validObjects = validObjects.filter((obj) => (type as LClass).isSuperClassOf(obj.instanceof, true))
            // avoiding containment loops damiano todo: put this filter in set_value too
            for (let o of validObjects) {
                //  continue; // no self contain
                if (o.isRoot) freeObjects.push(o);
                else boundObjects.push(o);
            }
            if (out) out.push({label: 'Free     Objects', options: freeObjects.map(map)});
            if (out) out.push({label: 'Bound Objects', options: boundObjects.map(map)});
        }
        if (isAttribute) {
            let enumm: LEnumerator[];
            if (isShapeless){
                if (!m2) enumm = LPointerTargetable.from(Selectors.getAllEnumerators());
                else enumm = (isCrossRef && m2) ? m2.crossEnumerators : m2.enumerators;
            }
            else {
                let type = meta.type;
                enumm = (type.className === 'DEnumerator') ? [type as LEnumerator] : [];
            }
            for (let e of enumm) {
                let currLiterals = e.literals;
                literals.push(...currLiterals);
                if (out) out.push({label: 'Literals of ' + e.name, options: currLiterals.map(map)});
            }}
        return U.arrayMergeInPlace(freeObjects, boundObjects, literals as any);
    }

    protected generateEcoreJson_impl(c: Context, loopDetectionObj: Dictionary<Pointer, DModelElement> = {}, deep: boolean = true, crossRef: boolean = true): Json {
        if (loopDetectionObj[c.data.id]) return Log.exx('Cannot serialize in ecore, found loop', {loopDetectionObj, c});
        loopDetectionObj[c.data.id] = c.data;
        let values: any[] = deep ? this.get_values(c, true, false, true,
            false, false, false, undefined, "literal_str") : [];
        delete (values as any)["type"];
        let mid = this.get_model(c)?.id;
        if (!crossRef && mid) {
            values = values.filter(v=> v !== undefined && v !== null).filter(v => L.isL(v) ? ((v as LModelElement)?.model?.id === mid) : true);
        }
        let ret: any = [];
        the_loop: for (let v of values) {
            let l: LObject | LEnumLiteral = v as any;
            if (!l?.__isProxy) { ret.push(l); continue; }
            switch (l.className){
                case "DOperation": continue the_loop;
                case "DEnumLiteral": ret.push((l as LEnumLiteral).generateEcoreJsonM1()); break;
                default: ret.push(l.generateEcoreJson(loopDetectionObj, deep, crossRef)); break;
            }
        }
        // ret = ret.filter((j: any) => (j !== undefined || j !== ''));
        return (ret.length <= 1) ? ret[0] : ret;
    }

    protected get_toString(context: Context): () => string { return () => this._toString(context); }
    protected _toString(context: Context): string {
        let val: any = this.get_values(context, true, true, false, false, true);
        if (!val) return val + '';
        if (!Array.isArray(val)) val = [val];
        // if (!context.proxyObject.instanceof) val = val.map( (e: GObject) => { return  e.name ? "@" + e.name : e; });
        // else if (context.proxyObject.instanceof?.className === DReference.name) val = val.map( (e: GObject) => { return e.name ? "@" + e.name : e; });
        switch(val.length) {
            case 0: return '';
            case 1: return val[0] + '';
            default: return val + '';
        }
    }

    public rawValues(): void { super.cannotCall('rawValues'); }
    public get_rawValues(context: Context): this["values"]{
        return (this.get_getValues(context))(false, false, false, true, true, false, undefined);
    }

    protected get_topic(context: Context): this["topic"] {
        return context.data.topic;
    }
    protected set_topic(val: string, c: Context): boolean {
        if (c.data.topic === val) return true;
        TRANSACTION(this.get_name(c)+'.topic', ()=>{
            SetFieldAction.new(c.data, 'topic', val, '', false);
        }, c.data.topic, val)
        return true;
    }
}
RuntimeAccessibleClass.set_extend(DNamedElement, DValue);
RuntimeAccessibleClass.set_extend(LNamedElement, LValue);

export type ValueDetail = {
    value: LValue['value'];
    rawValue: DValue['values'][0]; // PrimitiveType | Pointer<DObject> | Pointer<DEnumLiteral>
    index: number;
    hidden: boolean;
};
export type SetValueAtPositionInfoType = {setMirage: boolean, isPtr: boolean, type: LValue['type'], instanceof: LValue['instanceof'], isContainment: boolean, fatherList: LValue['fatherList']};

export type WModelElement = getWParams<LModelElement, DModelElement>;
export type WModel = getWParams<LModel, DModel>;
export type WValue = getWParams<LValue, DValue>;
export type WNamedElement = getWParams<LNamedElement, DNamedElement>;
export type WObject = getWParams<LObject, DObject>;
export type WEnumerator = getWParams<LEnumerator, DEnumerator>;
export type WEnumLiteral = getWParams<LEnumLiteral, DEnumLiteral>;
export type WAttribute = getWParams<LAttribute, DAttribute>;
export type WReference = getWParams<LReference, DReference>;
export type WStructuralFeature = getWParams<LStructuralFeature, DStructuralFeature>;
export type WClassifier = getWParams<LClassifier, DClassifier>;
export type WDataType = getWParams<LDataType, DDataType>;
export type WClass = getWParams<LClass, DClass>;
export type WParameter = getWParams<LParameter, DParameter>;
export type WOperation = getWParams<LOperation, DOperation>;
export type WPackage = getWParams<LPackage, DPackage>;
export type WTypedElement = getWParams<LTypedElement, DTypedElement>;
export type WAnnotation = getWParams<LAnnotation, DAnnotation>;
// export type WJavaObject = getWParams<LJavaObject, DJavaObject>;
export type WMap = getWParams<LMap, DMap>;
export type WFactory_useless_ = getWParams<LFactory_useless_, DFactory_useless_>;

DModelElement.cname = 'DModelElement';
LModelElement.cname = 'LModelElement';
DAnnotationDetail.cname = 'DAnnotationDetail';
LAnnotationDetail.cname = 'LAnnotationDetail';
DAnnotation.cname = 'DAnnotation';
LAnnotation.cname = 'LAnnotation';
DNamedElement.cname = 'DNamedElement';
LNamedElement.cname = 'LNamedElement';
DTypedElement.cname = 'DTypedElement';
LTypedElement.cname = 'LTypedElement';
DClassifier.cname = 'DTypedElement';
LClassifier.cname = 'LTypedElement';
DPackage.cname = 'DPackage';
LPackage.cname = 'LPackage';
DOperation.cname = 'DOperation';
LOperation.cname = 'LOperation';
DParameter.cname = 'DParameter';
LParameter.cname = 'LParameter';
DClass.cname = 'DClass';
LClass.cname = 'LClass';
// ClassReferences.cname = 'ClassReferences';
DDataType.cname = 'DDataType';
LDataType.cname = 'LDataType';
DStructuralFeature.cname = 'DStructuralFeature';
LStructuralFeature.cname = 'LStructuralFeature';
DReference.cname = 'DReference';
LReference.cname = 'LReference';
DAttribute.cname = 'DAttribute';
LAttribute.cname = 'LAttribute';
DEnumLiteral.cname = 'DEnumLiteral';
LEnumLiteral.cname = 'LEnumLiteral';
DModelM1.cname = 'DModelM1';
LModelM1.cname = 'LModelM1';
DEnumerator.cname = 'DEnumerator';
LEnumerator.cname = 'LEnumerator';
DModel.cname = 'DModel';
LModel.cname = 'LModel';
DMap.cname = 'DMap';
LMap.cname = 'LMap';
DObject.cname = 'DObject';
LObject.cname = 'LObject';
DValue.cname = 'DValue';
LValue.cname = 'LValue';

