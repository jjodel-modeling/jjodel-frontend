import React, {Component, PureComponent, ReactElement, ReactNode, useState} from "react";
import {
    D,
    Dictionary,
    DocString,
    DUser,
    GObject, L,
    Log, LProject,
    LUser,
    Point,
    RuntimeAccessible,
    Size,
    store,
    Try,
    U,
    windoww
} from "../../joiner";
import { JjodelEvents } from '../../events/registry';
import $ from "jquery";
import {BoxData, LayoutData, DockLayout, LayoutProps, PanelData, TabData, TabGroup} from "rc-dock";
import {MyPortal} from "./MyDock";
import { modelOfTabId } from "../abstract/tabs/modelTabId";
import { activeGroup, activeTabId, dockMoveAllowed, groupOfTab, noteActiveTab, splitRightInProgress } from "../abstract/tabs/dockGroups";
import { tabCloseAllowed } from "./tabCloseGuards";
import "./DockManagerStyles.scss";

// needs to be class component because needs setState() to be called externally
interface TabHeaderProps{
    tid: string;
    children: ReactNode;
}
class TabHeaderState{
    fixed: boolean;
    pinned: AnchorTypes | '';
    constructor() {
        this.fixed = false;
        this.pinned = '';
    }
}
interface TabContentProps extends TabHeaderProps{}
class TabContentState extends TabHeaderState{}

@RuntimeAccessible('TabHeader')
export class TabHeader extends React.Component<TabHeaderProps, TabHeaderState>{
    static cname: string = 'TabHeader';
    static instances: Dictionary<string, TabHeader> = {};
    constructor(props:TabHeaderProps) {
        super(props);
        TabHeader.instances[props.tid] = this;
        this.state = new TabHeaderState();
    }

    unpin(){
        let oldPinned = this.state.pinned;
        if (oldPinned === "") return Log.ee("tab already unpinned", this.props.tid);
        TabContent.instances[this.props.tid].setState({pinned: ''});
        this.setState({pinned: ''}, ()=>{
            let strip: PinnableStrip = PinnableStrip[oldPinned as AnchorTypes];
            strip.unpin(this.props.tid);
        });
    }
    toggleFixed(){
        let fixed = !this.state.fixed;
        TabContent.instances[this.props.tid].setState({fixed});
        this.setState({fixed}, ()=>{
            // let strip: PinnableStrip = PinnableStrip[oldPinned as AnchorTypes];
            // strip.fixed(this.props.tid, fixed);
        });
    }
    onMouseHoverExpand(){
        this.setAsActiveTab();
    }
    onMouseLeaveExpand(){

    }
    getTabStrip(): PinnableStrip{
        Log.exDev(!this.state.pinned, "Cannot get strip, tab is not pinned");
        return PinnableStrip[this.state.pinned as AnchorTypes];
    }
    setAsActiveTab(){
        let strip = this.getTabStrip();
        const tabdata: TabData = strip.dockLayout!.find(this.props.tid+"_pinned") as TabData;
        if (!this.html) return; // not pinned
        strip.dockLayout!.updateTab(tabdata.id as string, tabdata, true);
        // if (windoww) return;
        let tabcontent: HTMLElement = document.getElementById(this.props.tid+"_pinned") as HTMLElement;
        if (!tabcontent) return Log.eDevv("cannot find pinned tab content", {tid: this.props.tid, tabdata});
        // let e: HTMLElement = strip.html!.querySelector('.dock-content-holder') as HTMLElement;
        let csize = Size.of(tabcontent);
        let tabh: HTMLElement = this.html;
        let tabsize = Size.of(tabh);
        //let tabcenter: Point = new Point(tabsize.x + tabsize.w/2, tabsize.y + tabsize.h/2);
        // console.log("setActiveTab", {strip, tabdata, tabcontent, csize, tabh, tabsize});
        let offset: Point = new Point(tabsize.x + tabsize.w/2 - csize.w/2, tabsize.y + tabsize.h/2 - csize.h/2);
        let s: string;
        let tabcontentholder: HTMLElement|null|undefined = tabcontent.parentElement?.parentElement;
        if (!tabcontentholder?.classList.contains('dock-content-holder'))
            return Log.exDevv('rc-dock changed structure, need code update or downgrading of rc-dock library.', {tabcontent, tabcontentholder});
        let $tabholder = $(tabcontentholder);
        if (!$tabholder.data("uiResizable")) {
            let handles: string;
            switch(strip.props.side){
                default: handles = ""; break;
                case "t": handles = "s, se, sw"; break;
                case "b": handles = "n, ne, nw"; break;
                case "l": handles = "e, se, ne"; break;
                case "r": handles = "w, sw, nw"; break;
            }
            $tabholder.resizable({handles});
            tabcontentholder.tabIndex = 0;
        }
        switch(strip.props.side){
            default: return;
            case "t": case "b":
                s = "clamp(0px, " + offset.x + "px, 100vw)";
                //s = "clamp(0px, calc(" + tabcenter.x + "px ), 100vw)";
                // console.log("clamp: ", s);
                tabcontentholder.style.left = s;
                break;
            case "l": case "r":
                s = "clamp(0px, " + offset.y + "px, 100vw)";
                //s = "clamp(0px, calc(" + tabcenter.y + "px ), 100vw)";
                // console.log("clamp: ", s);
                tabcontentholder.style.top = s;
                break;
        }
    }

    private html: HTMLElement | null = null
    render(): ReactNode {
        const props: TabHeaderProps = this.props;
        let pinned = this.state.pinned;
        let content = <div onMouseDown={()=>{/* console.log("tab dragging start") */}}>{props.children}
            {/*<i className={"pin-button bi bi-pin-angle" + (this.state.fixed ? '-fill' : '')} onClick={()=>this.toggleFixed()}/>*/}
            <i className={"pin-button bi bi-arrow-down"} onClick={()=>this.unpin()}/>
        </div>;
        if (!pinned) {
            let selectTab = () => PinnableDock.instance.setAsActiveTab(props.tid);
            return <div className={"active-on-mouseenter not-pinned"} onMouseDown={selectTab} /*onMouseEnter={selectTab}*/>{content}</div>;
        }
        const strip: PinnableStrip = (PinnableStrip as GObject)[pinned];
        const html: Element|null = tabdict_title[props.tid + '_pinned'];
        if (!html) { // unpinned tab
            Log.exDevv("cannot find html", {html, pinned, 'this': this});
            let selectTab = () => PinnableDock.instance.setAsActiveTab(props.tid);
            return <div className={"active-on-mouseenter"} onMouseDown={selectTab} /*onMouseEnter={selectTab}*/>{content}</div>;
        }
        function preventFocusOnOriginDock(e: any): void{
            e.stopPropagation(); // otherwise the pinned tab will focus the hidden-tab on original dock
        }
        content = <div className={"active-on-mouseenter"} ref={(e) => {this.html = e}} onMouseDown={preventFocusOnOriginDock} onClick={preventFocusOnOriginDock} onMouseEnter={()=>this.onMouseHoverExpand()} onMouseLeave={()=>this.onMouseLeaveExpand()}>{content}</div>
        return <><MyPortal container={html}>{content}</MyPortal><div className={"moved-content"}>moved</div></>;
    }
}
@RuntimeAccessible('TabHeader')
export class TabContent extends React.Component<TabContentProps, TabContentState>{
    static cname: string = 'TabContent';
    static instances: Dictionary<string, TabContent> = {};
    constructor(props:TabContentProps) {
        super(props);
        TabContent.instances[props.tid] = this;
        this.state = new TabContentState();
    }

    render() {
        const props: TabContentProps = this.props;
        let pinned = this.state.pinned;
        const content = <Try>{props.children}</Try>;
        if (!pinned) return content;
        const strip: PinnableStrip = (PinnableStrip as GObject)[pinned];
        const html: Element|null = tabdict_content[props.tid + '_pinned'];
        if (!html) return content;
        return <MyPortal container={html}>{content}</MyPortal>;
        /*
        return <MyPortal container={html}>
            <div className={"pinned-tab-content-root "+ (this.state.fixed ? "fixed" : '')}>{content}</div>
        </MyPortal>;
        */
    }
}

type AnchorTypes = "t" | "l" | "r" | "b";
interface PinnableStripProps{
    side: AnchorTypes;
}
class PinnableStripState{
    // pinnedTabs: TabData[];// or what?
    //pinnedTabsid: Dictionary<string, true>;
    pinned: boolean;

    constructor() {
        this.pinned = false;
       // this.pinnedTabsid = {};
    }
}
@RuntimeAccessible("PinnableStrip")
export class PinnableStrip extends PureComponent<PinnableStripProps, PinnableStripState>{
    static cname = 'PinnableStrip';
    public static t: PinnableStrip;
    public static b: PinnableStrip;
    public static l: PinnableStrip;
    public static r: PinnableStrip;

    html: Element | null = null;
    headerHtml: Element | null = null;
    contentHtml: Element | null = null;

    constructor(props: PinnableStripProps) {
        super(props);
        PinnableStrip[props.side] = this;
        this.state = new PinnableStripState();
        this.groups = {
            'pinned': {floatable: false, maximizable: false, tabLocked: true}
        };
        const tabsData: TabData[] = [];
        /*
        let tabdict: Dictionary<string, TabData> = {};
        for (let tabid in this.state.pinnedTabsid) {
            const id: string = tabid+'_pinned';
            const tabdata: TabData = {
                id,
                group: 'pinned',
                closable: false,
                title: <div ref={(curr)=>this.tabdict_title[id] = curr}></div>,
                content: <div ref={(curr)=>this.tabdict_content[id] = curr}></div>,
                //title: <TabHeader tid={tid()}>Structure</TabHeader>, content: <TabContent tid={tid()}><StructureEditor /></TabContent>
            };
            tabdict[tabdata.id as string] = tabdata;
            tabsData.push(tabdata);
        }*/
        this.layout = {dockbox: {mode: 'horizontal', children: []}};
        this.panel = {id: 'side_panel' + this.props.side, tabs: tabsData};
        this.layout.dockbox.children.push(this.panel);
    }

    private panel: PanelData;
    dockLayout: DockLayout | null = null;

    private layout: LayoutData;
    private groups: {[p: string]: TabGroup};
    private tabs: Dictionary<string, TabData> = {};
    private afterUpdateCallback_funcs: ((...a:any)=>any)[] = [];

    unpin(tid: string){
        const stripdock: DockLayout = this.dockLayout as DockLayout;
        let tabData: TabData = stripdock.find(tid+"_pinned") as TabData;
        delete this.tabs[tid+"_pinned"];
        stripdock.dockMove(tabData, null, 'remove');
        if (!Object.keys(this.tabs).length) this.forceUpdate();
        PinnableDock.instance.restoreTab(tid);
    }
    setAfterUpdateCallback(c: (...a:any)=>any){
        this.afterUpdateCallback_funcs.push(c);
    }
    componentDidUpdate(prevProps: Readonly<PinnableStripProps>, prevState: Readonly<PinnableStripState>, snapshot?: any) {
        this.onupdate();
    }
    componentDidMount() {
        this.onupdate();
    }
    onupdate(){
        for (let c of this.afterUpdateCallback_funcs) c();
        this.afterUpdateCallback_funcs = [];
    }

    addTab(t: TabData): void{
        const tid: string = t.id as string;
        if (this.tabs[tid]) Log.eDevv("docking tab already exist", this, t);
        this.tabs[tid] = t;
        // if (Object.keys(this.tabs).length === 1) this.forceUpdate(); // updates .empty class
        // console.log("addTab", {t, pp1:this.dockLayout!.getLayout().dockbox.children[0], pp0: this.panel});
        (window as any ).pinnableStrip = this;
        //this.dockLayout!.dockMove(t, 'side_panel' + this.props.side, 'middle');
        (window as any).addTab = (t: any)=> this.addTab(t);


        this.dockLayout!.dockMove(t, this.dockLayout!.getLayout().dockbox.children[0], 'middle');
        this.forceUpdate();
        //this.dockLayout!.dockMove(t, this.panel, 'middle');

    }
    removeTab(tid: string): void{
        if (!this.tabs[tid]) Log.eDevv("docking tab already removed", this, tid);
        Log.eDevv("docking removeTab() todo", this, tid);
        delete this.tabs[tid];
        if (Object.keys(this.tabs).length === 0) this.forceUpdate(); // updates .empty class
    }

    render(){
        const layout = this.layout;
        const groups = this.groups;
        return <div className={(Object.keys(this.tabs).length ? '' : 'empty') +" pinnable-strip pinnable-strip-" + this.props.side + (this.state.pinned ? ' pinned' : '')}
                    ref={(curr)=>{this.html = curr}}>
            <i className={"side-pin-btn bi bi-pin-angle" + (this.state.pinned ? '-fill' : '')} onClick={()=>this.setState({pinned: !this.state.pinned})} />
            {/* loadTab={(d)=>tabdict[d.id as string]} */}
            <DockLayout key="thestripdock" ref={(e)=>{this.dockLayout = e}} defaultLayout={layout} groups={groups} style={{width: '100%', height: '100%'}} />
            {/*<div className={"tab-row"} ref={(curr)=>this.headerHtml = curr}></div>
            <div className={"content-row"} ref={(curr)=>this.contentHtml = curr}></div>*/}
        </div>;
    }
}

/// todo: lodash _.debounce on whileDragging and similar stuff triggered too often
interface LayoutState {
    layout: LayoutData;
    /** @ignore */
    dropRect?: any;// {left: number, width: number, top: number, height: number, element: HTMLElement, source?: any, direction?: DropDirection};
}
let currentDropRect!: LayoutState["dropRect"];
let currentDropArea!: Element;
let dockLayout!: Element;
let dropIndicator: Element | undefined;
function getDropIndicator(): Element {
    if (!dropIndicator) dropIndicator = U.toHtml('<div class="dock-drop-indicator" style="left: 0px; top: 0px; width: 0px; height: 60px; display: block;">');
    return dropIndicator;
}

function getStrip(side: string): PinnableStrip {
    let s = side[0];
    return (PinnableStrip as any)[s];
}
function getStripHtml(side: string): Element {
    return getStrip(side).html as Element;
}

windoww.highlightAnchorArea = function(side: string){
    //let highlightdiv = dockLayout.querySelector('.dock-drop-indicator') as HTMLElement;
    //if (!highlightdiv) return;
    //highlightdiv.style.background = '#ff000077';
    let strip = getStripHtml(side);
    // console.log("highlightpin", {strip, side, PinnableStrip});
    strip.classList.add('dock-drop-indicator');
}
windoww.hideAnchorArea = function(side: string){
    let strip = getStripHtml(side);
    strip.classList.remove('dock-drop-indicator');
}


const tabdict_title: Dictionary<DocString<"tabdata.id">, HTMLElement | null> = {};
const tabdict_content: Dictionary<DocString<"tabdata.id">, HTMLElement | null> = {};
windoww.confirmSetAnchor = function(side: AnchorTypes){
    windoww.hideAnchorArea(side);
    const tabdata: TabData = PinnableDock.getTabFromDropRect(currentDropRect);
    let strip = getStrip(side);
    let content: TabContent = TabContent.instances[tabdata.id as string];
    let title: TabHeader = TabHeader.instances[tabdata.id as string];
    const id: string = tabdata.id+'_pinned';// + '_' + side;
    const newtabdata: TabData = {
        //...tabdata, parent: undefined,
        id,
        group: 'pinned',
        closable: false,
        title: <div ref={(curr)=>{tabdict_title[id] = curr}}></div>,
        content: <div ref={(curr)=>{tabdict_content[id] = curr}}></div>,
        //title: <TabHeader tid={tid()}>Structure</TabHeader>, content: <TabContent tid={tid()}><StructureEditor /></TabContent>
    };
    strip.setAfterUpdateCallback(()=>{
        content.setState({pinned: side}); title.setState({pinned: side});
        // console.log("confirm pin anchor", {content, title, strip, side, tabdata, newtabdata, currentDropRect});
    });
    strip.addTab( newtabdata );
    PinnableDock.instance.hideTab(tabdata.id as string, side);

    /*strip.setState({pinnedTabsid:{...strip.state.pinnedTabsid, [tabdata.id as string]:true}},
        ()=>{
        content.setState({pinned: side}); title.setState({pinned: side});
        // console.log("confirm pin anchor", {content, title, strip, side, tabdata, currentDropRect});
    });*/
    // console.log("confirm pin anchor 0", {tid:tabdata.id, TabHeader, TabContent});


    // how to? i create a new dockiing here for each strip?
    // no i scrap the tabstuf, take the tabdata.header as preview. the tabdata.content as content. then add a un-pin button to the header
    //strip.classList.remove('dock-drop-indicator');
}
/*
let htmltablist = <div className="dock-bar drag-initiator" role="tablist" tabIndex="-1">
    <div role="tablist" className="dock-nav">
        <div className="dock-nav-wrap">
            <div className="dock-nav-list" style="transform: translate(0px, 0px);">
                <div className="dock-tab dock-tab-active">
                    <div role="tab" aria-selected="true" className="dock-tab-btn" tabIndex="0" id={tabid+'_pinned'} aria-controls={tabid+'_pinned'}>
                        <div className="drag-initiator">
                            <TabSlot />
                            <div className="dock-tab-hit-area"></div>
                        </div>
                    </div>
                </div>
                <div className="dock-tab">
                    <div role="tab" aria-selected="false" className="dock-tab-btn" tabIndex="0" id={tabid} aria-controls={tabid}>
                        <div className="drag-initiator">
                            <TabSlot />
                            <div className="dock-tab-hit-area"></div>
                        </div>
                    </div>
                </div>
                <div className="dock-ink-bar dock-ink-bar-animated" style="left: 0px; width: 30px;"></div>
            </div>
        </div>
        <div className="dock-nav-operations dock-nav-operations-hidden">
            <button type="button" className="dock-nav-more" tabIndex="-1" aria-hidden="true" aria-haspopup="listbox"
                    aria-controls="rc-tabs-1-more-popup" id="rc-tabs-1-more" aria-expanded="false"
                    style="visibility: hidden; order: 1;">...
            </button>
        </div>
        <div className="dock-extra-content">
            <div className="dock-panel-max-btn"></div>
        </div>
    </div>
</div>;
    */
// <LayoutProps, LayoutState>
function makeAnchorControl(side: string){
    let s = side[0];


    const str = `<div class="dock-drop-square dock-drop-${side}-anchor" onmouseup="confirmSetAnchor('${s}')" onmouseenter="highlightAnchorArea('${s}')" onmouseleave="hideAnchorArea('${s}')"">
<div class="dock-drop-square-box">
<i class="bi bi-pin-angle-fill"></i>
</div>
</div>`;
    return U.toHtml(str);
}
let anchorControls: Element[];
function getAnchorControls(): Element[] {
    if (!anchorControls) anchorControls = [
        makeAnchorControl('top'),
        makeAnchorControl('bottom'),
        makeAnchorControl('left'),
        makeAnchorControl('right'),
    ];
    return anchorControls;
}

// todo: how to drop pinned tabs in the main layout https://github.com/ticlo/rc-dock/issues/97there is also an official example with a different strat
@RuntimeAccessible('PinnableDock')
export class PinnableDock extends DockLayout{
    static instance: PinnableDock;
    static defaultLayout: LayoutData = { // generated by PinnableDock.instance.saveLayout()
        "dockbox": {
            "id": "+23",
            "size": 200,
            "mode": "horizontal",
            "children": [
                {
                    "id": "+24",
                    "size": 1, // Left panel - flex behavior
                    "tabs": [ {"id": "DockComponent_rightbar_1"} ] as any,
                    "group": "models",
                    "activeId": "DockComponent_rightbar_1"
                },
                {
                    "id": "+25",
                    "size": 500, // Right panel - 500px initial width (35% of 1440px)
                    "tabs": [
                        {"id": "DockComponent_rightbar_2"},
                        {"id": "DockComponent_rightbar_4"},
                        {"id": "DockComponent_rightbar_6"},
                        {"id": "DockComponent_rightbar_8"},
                        {"id": "DockComponent_rightbar_5"},
                        {"id": "DockComponent_rightbar_9"},
                        {"id": "DockComponent_rightbar_10"}
                    ],
                    "group": "editors",
                    "activeId": "DockComponent_rightbar_2"
                }
            ]
        },
        "floatbox": {
            "id": "+26",
            "size": 1,
            "mode": "float",
            "children": []
        },
        "windowbox": {
            "id": "+27",
            "size": 1,
            "mode": "window",
            "children": []
        },
        "maxbox": {
            "id": "+28",
            "size": 1,
            "mode": "maximize",
            "children": []
        }
    }

    private _lastActiveId: string | undefined = undefined;

    constructor(props: any) {
        super(props);
        //Log.exDevv(PinnableDock.instance, "current PinnableDock is a singleton, cannot make 2 instances", {thiss:this, oldnstance: PinnableDock.instance});
        PinnableDock.instance = this;
        /*flet debug:boolean = false;
        if (!debug) return;
        let t: GObject = this;
        // for debug only, discovery of inner events
        for (let k in t) {
            let originalfunc = t[k];
            if (typeof t[k] === "function") t[k] = function (...a:any): any {
                console.warn('PinnableDock called ' + k, {arguments});
                return originalfunc(...a);
            }
        }*/
    }

    hideTab(tid: string, pinnedSide: AnchorTypes){
        let tabdata: TabData = this.find(tid) as TabData;
        this.updateTab(tid, {...tabdata, pinned:pinnedSide} as any, false);
        let siblings = this.getSiblings(tid);
        let i = siblings.findIndex((t)=> t.id === tid);
        let newActiveTab = this.getAdiacentTab(tid);
        // console.log("hideTab", {siblings, i, newActiveTab, tabdata});
        if (newActiveTab) this.updateTab(newActiveTab.id as string, newActiveTab, true);
        else this.hidePanel(this.getPanelFromTab(tabdata));
    }
    getPanelFromTab(t: TabData): PanelData{
        return t.parent as any;
    }
    hidePanel(p:PanelData): void {
        // document.findElementById(p.id)
    }
    restoreTab(tid: string){
        let tabdata = this.find(tid);
        this.updateTab(tid, {...tabdata, pinned:undefined} as any, true);
    }
    setAsActiveTab(tid: string, tabdata?: TabData): void{ // todo: on mousehover on unpinned tabs
        tabdata = tabdata || this.find(tid) as TabData;
        this.updateTab(tid, tabdata, true);
    }
    setState<K extends keyof LayoutState>(state: ((prevState: Readonly<LayoutState>, props: Readonly<LayoutProps>) => (Pick<LayoutState, K> | LayoutState | null)) | Pick<LayoutState, K> | LayoutState | null, callback?: () => void) {
        // console.warn("set state", state, (state as any)?.dropRect?.element);
        super.setState(state, callback);
    }
    getSiblings(tid: string): TabData[]{
        let tabdata = this.find(tid);
        if (!tabdata) return [];
        let panel: PanelData = tabdata.parent as PanelData;
        return panel.tabs;
    }
    getAdiacentTab(tid: string): TabData | undefined{
        let siblings: GObject<TabData>[] = this.getSiblings(tid);
        let i0 = siblings.findIndex((t)=> t.id === tid);
        let i = i0;
        while (++i < siblings.length) if(!siblings[i].pinned) return siblings[i];
        i = i0;
        while (--i >= 0) if(!siblings[i].pinned) return siblings[i];
        return undefined;
    }
    getNextTab(tid: string): TabData | undefined{
        let siblings: GObject<TabData>[] = this.getSiblings(tid);
        let i = siblings.findIndex((t)=> t.id === tid);
        while (++i < siblings.length) if(!siblings[i].pinned) return siblings[i];
        return undefined;
    }
    getPrevTab(tid: string): TabData | undefined{
        let siblings: GObject<TabData>[] = this.getSiblings(tid);
        let i = siblings.findIndex((t)=> t.id === tid);
        while (--i >= 0) if(!siblings[i].pinned) return siblings[i];
        return undefined;
    }
    public static getTabFromDropRect(dropRect: LayoutState['dropRect']): TabData{
        if (!dropRect.source) return undefined as any;
        const panel: PanelData = dropRect.source.props.panelData;
        // console.log("getTabFromDropRect", {dropRect, panel, active: panel.activeId});
        const tabdata: TabData = panel.tabs.filter(t=> t.id === panel.activeId)[0];
        return tabdata;
    }

    /**
     * Detect when the active tab in the left (models) panel changes,
     * and dispatch jjodel:editor-type-change so panels update accordingly.
     * This catches tab clicks that bypass DockManager entirely.
     */
    private _detectActiveTabChange(): void {
    const layout = this.getLayout();
    // The active tab of the active editor group (R-MT-30), no longer the first panel's.
    const activeId = activeTabId(layout) ?? undefined;

    // Ignore missing or transient rightbar IDs — do NOT update _lastActiveId
    // so the real editor tab is still detected on the next call
    if (!activeId || activeId.startsWith('DockComponent_rightbar_')) return;

    if (activeId === this._lastActiveId) return;
    this._lastActiveId = activeId;

    let editorType: string;
    if (activeId.startsWith('jjtl_')) {
        editorType = 'transformation';
    } else if (activeId.startsWith('doc_')) {
        editorType = 'summary';
    } else if (activeId.startsWith('vp_')) {
        editorType = 'viewpoint';
    } else {
        const rawModel = store.getState().idlookup[modelOfTabId(activeId)] as any;
        editorType = rawModel?.className === 'DModel'
            ? (rawModel.isMetamodel ? 'metamodel' : 'model')
            : 'summary';
    }

    window.dispatchEvent(new CustomEvent(JjodelEvents.EDITOR_TYPE_CHANGE, {
        detail: { editorType, modelId: modelOfTabId(activeId) }
    }));
}

    /**
     * #157 Fase 3 (A): force a re-broadcast of the active tab's editor type even when the active
     * tab id has not changed. Used when leaving consumer mode (?profile= removed) so the shell —
     * the Properties panel is CSS-gated by body[data-editor-type] — re-syncs to the real active
     * editor instead of staying on the value the last EDITOR_TYPE_CHANGE left. If no editor tab is
     * active (e.g. the project dashboard), _detectActiveTabChange resolves to 'summary' as usual.
     */
    public forceEditorTypeBroadcast(): void {
        this._lastActiveId = undefined;
        this._detectActiveTabChange();
    }

    componentDidUpdate(prevProps: Readonly<LayoutProps>, prevState: Readonly<LayoutState>, snapshot?: any) {
        super.componentDidUpdate(prevProps, prevState, snapshot);
        this._detectActiveTabChange();
        if (this.state.dropRect) {
            let droparea = this.state.dropRect.element;
            if (!droparea || droparea.classList.contains('dock-style-models')) return;
            /*<div class="dock-drop-square dock-drop-top anchor"><div class="dock-drop-square-box"></div></div>*/
            let droplayer = droparea.querySelector('.dock-drop-layer');
            currentDropArea = droparea;
            dockLayout = windoww.htmldockLayout = this._ref;
            currentDropRect = this.state.dropRect;
            if (!droplayer) return;
            droplayer.append(...getAnchorControls());
            let tab = PinnableDock.getTabFromDropRect(droparea);
            // console.log('activating pin buttons', {tab, currentDropRect, dockLayout, droparea, prevProps, prevState, snapshot}, );
            // todo: tabfocus but not the active one, the clicked one
            // droparea.style.backgroundColor = "red";
        }
        // document.querySelectorAll('.dock-drop-layer')
    }
    //
    // onDragStateChange = (draggingScope: any) => void{
    //     //super.onDragStateChange(draggingScope);
    // }
    // onSilentChange(currentTabId?: string, direction?: DropDirection) {
    //     super.onSilentChange(currentTabId, direction);
    // }
    // dockMove(source: TabData | PanelData, target: string | TabData | PanelData | BoxData | null, direction: DropDirection) {
    //     super.dockMove(source, target, direction);
    // }

    /**
     * The veto of the editor groups (R-MT-30, `dockGroups.dockMoveAllowed`): a models tab moves only into an existing
     * group, `right` only for Split Right, never to another edge, a float, a window or a maximize; a whole panel never
     * moves; the project summary tab never moves. A refused move leaves the layout as it was. Closing the active tab of a
     * group that stays keeps that group active (the tab it shows next is noted).
     */
    dockMove(source: TabData | PanelData, target: string | TabData | PanelData | BoxData | null, direction: Parameters<DockLayout['dockMove']>[2], floatPosition?: Parameters<DockLayout['dockMove']>[3]): void {
        const isPanel = !!source && 'tabs' in source;
        const id = (isPanel ? (source as PanelData).activeId : source?.id) as string | undefined;
        const group = isPanel ? ((source as PanelData).group ?? (source as PanelData).tabs?.[0]?.group) : (source as TabData)?.group;
        const resolved: any = typeof target === 'string' ? this.find(target) : target;
        const targetPanel: any = resolved && ('tabs' in resolved || 'children' in resolved) ? resolved : resolved?.parent;
        const targetGroup = targetPanel?.group ?? targetPanel?.tabs?.[0]?.group ?? null;
        if (!dockMoveAllowed({ kind: isPanel ? 'panel' : 'tab', id, group, direction, targetGroup, splitting: splitRightInProgress() })) {
            this.onDragStateChange(false);
            return;
        }
        // P-2026-12-06-2335: a tab with unsaved work (a Semantics draft) asks before it closes; refused, it stays.
        if (direction === 'remove' && !isPanel && !tabCloseAllowed(id)) return;
        const before = this.getLayout();
        const closing = direction === 'remove' && !isPanel && id ? groupOfTab(before, id) : null;
        const closingIn = closing && closing === activeGroup(before) ? closing.id : undefined;
        super.dockMove(source, target, direction, floatPosition);
        if (closingIn) {
            const stays = this.find(closingIn) as PanelData | undefined;
            if (stays && 'tabs' in stays && stays.activeId) noteActiveTab(stays.activeId);
        }
    }
    //
    // setDropRect(element: HTMLElement, direction?: DropDirection, source?: any, event?: { clientX: number; clientY: number }, panelSize?: [number, number]) {
    //     super.setDropRect(element, direction, source, event, panelSize);
    // }
    //
    // changeLayout(layoutData: LayoutData, currentTabId: string, direction: DropDirection, silent?: boolean) {
    //     super.changeLayout(layoutData, currentTabId, direction, silent);
    // }
    // updateTab(id: string, newTab: TabData, makeActive?: boolean): boolean {
    //     return super.updateTab(id, newTab, makeActive);
    // }

    render(): React.ReactNode {
        let maximized = this.getLayout()?.maxbox?.children;
        return <div className={"pinnable-dock-root white-style " + (maximized?.length ? " fullscreen" : "")}
                    data-maximized={(maximized?.[0] as PanelData)?.group/*.id*/}
                    ref={(ref)=> { if (ref) this._ref = ref; }}
        >
            <PinnableStrip side={"t"} />
            <div className={"pinnable-dock-middle-strip"}>
                <PinnableStrip side={"l"} />
                <div className={"not-strip"}>{super.render()}</div>
                <PinnableStrip side={"r"} />
            </div>
            <PinnableStrip side={"b"} />
        </div>
    }

    static saveSlotName: string = '1';
    static saveSlotCategory: string = 'user';
    static load(slot: string, category: string = ''): void {
        PinnableDock.saveSlotName = slot;
        PinnableDock.saveSlotCategory = category;
        let layout: LayoutData;
        switch (category) {
            default: layout = null as any; break;
            case 'user':
                let duser = DUser.getUser();
                layout = duser.layout[slot];
                break;
            case 'project':
                let luser = LUser.getUser();
                let project = LProject.getProject();
                layout = project ? project.layout[slot] : null as any;
                break;
        }
        if (!layout) layout = PinnableDock.defaultLayout;

        /*console.log('loadLayout', {layout, slot, category,
            layouts:(category === 'user' ? D.from(DUser.current) : (L.from(DUser.current) as LUser).project)?.layout,
            def: PinnableDock.defaultLayout, isdef: layout === PinnableDock.defaultLayout})*/
        PinnableDock.instance.loadLayout(layout);
    }

    static isAutosave(): boolean {
        switch (PinnableDock.saveSlotCategory) {
            default: return false;
            case 'user':
                let duser = DUser.getUser();
                return duser.autosaveLayout;
            case 'project':
                let luser = LUser.getUser();
                let project = LProject.getProject();
                return project ? project.autosaveLayout : false;
        }
    }

    static toggleAutosave(b?: boolean) {
        let setAutosave = b === undefined ? !PinnableDock.isAutosave() : b;
        let luser: LUser = LUser.getUser();
        switch (PinnableDock.saveSlotCategory) {
            default: return false;
            case 'user':
                luser.autosaveLayout = setAutosave;
                break;
            case 'project':
                let project = LProject.getProject();
                if (project) project.autosaveLayout = setAutosave;
                break;
        }
    }

    static save() {
        let category = PinnableDock.saveSlotCategory;
        let name = PinnableDock.saveSlotName;
        let luser = LUser.getUser();
        switch (category){
            default: break;
            case 'user':
                luser.layout = {[name]: PinnableDock.instance.getLayout()};
                break;
            case 'project':
                let lproject = LProject.getProject();
                if (!lproject) return;
                lproject.layout = {[name]: PinnableDock.instance.getLayout()};
                break;
        }
    }
}
