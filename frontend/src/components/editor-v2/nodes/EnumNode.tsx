import { useState, useCallback, useEffect, useRef } from 'react';
import { NodeResizer, useReactFlow, type NodeProps, type Node } from '@xyflow/react';
import DynamicHandles from '../components/DynamicHandles';
import { isNodeResizable } from './nodeSizing';
import { syncNodeLabel, syncAddEnumLiteral, syncUpdateEnumLiteral } from '../sync/canvasToJjom';
import type { EnumNodeData } from '../types';
import { createLiteral } from '../types';
import { useEditorContextSafe } from '../contexts/EditorContext';
import { useNodeHighlightClass } from '../contexts/HighlightContext';

export type EnumNodeType = Node<EnumNodeData, 'enumNode'>;

function EnumNode({ id, data, selected }: NodeProps<EnumNodeType>) {
    const { setNodes } = useReactFlow();
    const editorContext = useEditorContextSafe();
    const hlClass = useNodeHighlightClass(id);
    const [editing, setEditing] = useState(false);
    const [name, setName] = useState(data.label);
    const [dragOver, setDragOver] = useState(false);
    const lastCommittedName = useRef(data.label);

    // Inline editing for literals
    const [editingLit, setEditingLit] = useState<string | null>(null);
    const [editValue, setEditValue] = useState('');

    // Sync name from model only when changed externally (not by our own commit).
    useEffect(() => {
        if (data.label !== lastCommittedName.current) {
            setName(data.label);
            lastCommittedName.current = data.label;
        }
    }, [data.label]);

    // Auto-edit mode for newly created nodes
    useEffect(() => {
        if (data.autoEdit) {
            setEditing(true);
            setNodes(nds => nds.map(n =>
                n.id === id ? { ...n, data: { ...n.data, autoEdit: undefined } } : n
            ));
        }
    }, [data.autoEdit, id, setNodes]);

    const commitName = useCallback(() => {
        setEditing(false);
        if (name !== lastCommittedName.current) {
            lastCommittedName.current = name;
            editorContext?.takeSnapshot();
            setNodes((nds) =>
                nds.map((n) =>
                    n.id === id ? { ...n, data: { ...n.data, label: name } } : n
                )
            );
            syncNodeLabel(id, name);
        }
    }, [id, name, setNodes, editorContext]);

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'Enter') {
                commitName();
            } else if (e.key === 'Escape') {
                setName(lastCommittedName.current);
                setEditing(false);
            }
        },
        [commitName]
    );

    // Start editing a literal
    const startEditLit = useCallback((litId: string, currentValue: string) => {
        setEditingLit(litId);
        setEditValue(currentValue);
    }, []);

    // Commit literal edit
    const commitLitEdit = useCallback(() => {
        if (!editingLit) return;

        const lit = data.literals.find(l => l.id === editingLit);
        if (lit && editValue !== lit.name) {
            editorContext?.takeSnapshot();
            setNodes(nds => nds.map(n => {
                if (n.id !== id) return n;
                const nodeData = n.data as EnumNodeData;
                return {
                    ...n,
                    data: {
                        ...nodeData,
                        literals: nodeData.literals.map(l =>
                            l.id === editingLit ? { ...l, name: editValue } : l
                        ),
                    },
                };
            }));
            syncUpdateEnumLiteral(editingLit, 'name', editValue, id);
        }
        setEditingLit(null);
    }, [editingLit, editValue, data.literals, id, setNodes, editorContext]);

    // Select a child element (literal) in the Properties panel
    const handleChildClick = useCallback((childId: string) => {
        editorContext?.selectChildElement?.(childId);
    }, [editorContext]);

    const handleLitKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            commitLitEdit();
        } else if (e.key === 'Escape') {
            setEditingLit(null);
        }
    }, [commitLitEdit]);

    // Drop handler - accept literal from palette
    const handleDragOver = useCallback((e: React.DragEvent) => {
        if (e.dataTransfer.types.includes('application/reactflow')) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
        }
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        const itemType = e.dataTransfer.getData('application/reactflow');

        if (itemType === 'literal') {
            editorContext?.takeSnapshot();
            const nextValue = data.literals.length > 0
                ? Math.max(...data.literals.map(l => l.value)) + 1
                : 0;
            const newLit = createLiteral('NEW_VALUE', nextValue);

            setNodes(nds => nds.map(n =>
                n.id === id
                    ? { ...n, data: { ...n.data, literals: [...(n.data as EnumNodeData).literals, newLit] } }
                    : n
            ));
            syncAddEnumLiteral(id);
            // Auto-focus the new literal name
            setEditingLit(newLit.id);
            setEditValue(newLit.name);
        }

        setDragOver(false);
    }, [id, data.literals, setNodes, editorContext]);

    const notation = editorContext?.notation ?? 'uml';
    const hasLiterals = data.literals.length > 0;
    // The tab's members pref hides the whole body as `compact` does (P-2026-11-29-1740).
    const showBody = (editorContext?.showMembers ?? true) && notation !== 'compact';

    return (
        <div
            className={`mm-node mm-enum ${selected ? 'selected' : ''} ${dragOver ? 'drop-target' : ''} ${hlClass}`}
            onDragOver={(e) => { handleDragOver(e); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
        >
            {isNodeResizable('enumNode') && (
                <NodeResizer
                    isVisible={selected}
                    minWidth={120}
                    minHeight={40}
                    lineClassName="node-resize-line"
                    handleClassName="node-resize-handle"
                />
            )}

            <DynamicHandles nodeId={id} />

            {/* Header — inline icon instead of stereotype */}
            <div className="mm-node__header" onDoubleClick={() => setEditing(true)}>
                <i className="bi bi-list-ul" style={{ fontSize: '0.75em', marginRight: '4px', opacity: 0.6 }} />
                {editing ? (
                    <input
                        className="mm-node__input"
                        autoFocus
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        onFocus={(e) => e.target.select()}
                        onBlur={commitName}
                        onKeyDown={handleKeyDown}
                    />
                ) : (
                    <span className="mm-node__name">{name}</span>
                )}
            </div>

            {/* Body with literals — ER mode: comma-separated */}
            {showBody && hasLiterals && notation === 'er' && (
                <div className="mm-node__body mm-node__body--er">
                    <span className="mm-node__er-attrs">
                        {data.literals.map(l => l.name).join(', ')}
                    </span>
                </div>
            )}

            {showBody && hasLiterals && notation !== 'er' && (
                <div className="mm-node__body">
                    <div className="mm-node__fields">
                        {data.literals.map((lit) => (
                            <div key={lit.id} className="mm-literal" onClick={() => handleChildClick(lit.id)}>
                                {editingLit === lit.id ? (
                                    <input
                                        className="mm-literal__input"
                                        autoFocus
                                        value={editValue}
                                        onChange={(e) => setEditValue(e.target.value)}
                                        onFocus={(e) => e.target.select()}
                                        onBlur={commitLitEdit}
                                        onKeyDown={handleLitKeyDown}
                                    />
                                ) : (
                                    <span
                                        className="mm-literal__name"
                                        onDoubleClick={() => startEditLit(lit.id, lit.name)}
                                    >
                                        {lit.name}
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Empty drop zone */}
            {showBody && !hasLiterals && (
                <div className="mm-node__empty">
                </div>
            )}
        </div>
    );
}

export default EnumNode;
