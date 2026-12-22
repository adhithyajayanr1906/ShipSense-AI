import React, { useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  MarkerType,
  type NodeProps,
  type Node,
  type Edge
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  AlertOctagon,
  BookOpen,
  ExternalLink,
  FolderKanban,
  GitBranch,
  Search,
  User2,
  X,
  Activity,
  FileText
} from 'lucide-react';
import type { DependencyGraphData, GraphEdge, GraphNode, GraphNodeType } from '../types';
import { EvidenceChipList, RiskBadge, StatusPill } from '../components/ui';

type FlowNodeData = {
  raw: GraphNode;
  highlighted: boolean;
  dimmed: boolean;
};

const NODE_META: Record<
  GraphNodeType,
  { border: string; bg: string; badge: string; icon: React.ComponentType<{ className?: string }>; label: string }
> = {
  project: {
    border: 'border-blue-400/70',
    bg: 'bg-[#102247]',
    badge: 'text-blue-300',
    icon: FolderKanban,
    label: 'Project'
  },
  issue: {
    border: 'border-sky-500/50',
    bg: 'bg-[#0F1B35]',
    badge: 'text-sky-300',
    icon: GitBranch,
    label: 'Jira Issue'
  },
  blocker: {
    border: 'border-red-500/75',
    bg: 'bg-[#2A1424]',
    badge: 'text-red-300',
    icon: AlertOctagon,
    label: 'Blocked Issue'
  },
  decision: {
    border: 'border-purple-500/65',
    bg: 'bg-[#1E163B]',
    badge: 'text-purple-300',
    icon: BookOpen,
    label: 'Decision / ADR'
  },
  document: {
    border: 'border-cyan-500/55',
    bg: 'bg-[#102439]',
    badge: 'text-cyan-300',
    icon: FileText,
    label: 'Confluence Doc'
  },
  person: {
    border: 'border-emerald-500/55',
    bg: 'bg-[#0F2626]',
    badge: 'text-emerald-300',
    icon: User2,
    label: 'Owner'
  },
  activity: {
    border: 'border-amber-500/60',
    bg: 'bg-[#251E15]',
    badge: 'text-amber-300',
    icon: Activity,
    label: 'Graph Activity'
  }
};

function ShipSenseNode({ data }: NodeProps<Node<FlowNodeData>>) {
  const meta = NODE_META[data.raw.nodeType];
  const Icon = meta.icon;

  return (
    <div
      className={`rounded-xl border px-3.5 py-2.5 min-w-[178px] max-w-[230px] shadow-lg transition-opacity ${meta.bg} ${meta.border} ${
        data.highlighted ? 'ring-2 ring-blue-400 shadow-blue-500/25' : ''
      } ${data.dimmed ? 'opacity-35' : 'opacity-100'}`}
    >
      <Handle type="target" position={Position.Left} className="!w-2 !h-2 !bg-blue-400 !border-slate-900" />
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className={`inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider ${meta.badge}`}>
          <Icon className="w-3 h-3" />
          {meta.label}
        </span>
        {data.raw.priority && (
          <span className="text-[10px] text-slate-300/80 font-mono">{data.raw.priority}</span>
        )}
      </div>
      <div className="text-xs font-semibold text-slate-100 truncate font-mono">{data.raw.label}</div>
      {data.raw.subtitle && (
        <div className="text-[11px] text-slate-400 truncate mt-0.5">{data.raw.subtitle}</div>
      )}
      {data.raw.status && (
        <div className="mt-1.5">
          <StatusPill status={data.raw.status} />
        </div>
      )}
      <Handle type="source" position={Position.Right} className="!w-2 !h-2 !bg-purple-400 !border-slate-900" />
    </div>
  );
}

const nodeTypes = { shipsense: ShipSenseNode };

function computeLayeredPositions(nodes: GraphNode[]): Map<string, { x: number; y: number }> {
  const columns: Record<GraphNodeType, number> = {
    project: 0,
    decision: 0,
    document: 0,
    issue: 1,
    blocker: 2,
    person: 3,
    activity: 3
  };
  const buckets = new Map<number, GraphNode[]>();
  for (const n of nodes) {
    const col = columns[n.nodeType] ?? 1;
    const list = buckets.get(col) ?? [];
    list.push(n);
    buckets.set(col, list);
  }
  const positions = new Map<string, { x: number; y: number }>();
  for (const [col, list] of buckets.entries()) {
    const totalHeight = (list.length - 1) * 145;
    list.forEach((node, idx) => {
      positions.set(node.id, {
        x: col * 305 + 40,
        y: idx * 145 - totalHeight / 2 + 280
      });
    });
  }
  return positions;
}

export function DependencyGraphView({
  graph,
  compact = false
}: {
  graph: DependencyGraphData;
  compact?: boolean;
}) {
  const [search, setSearch] = useState('');
  const [hiddenTypes, setHiddenTypes] = useState<Set<GraphNodeType>>(new Set());
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  const filteredRawNodes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return graph.nodes.filter((n) => {
      if (hiddenTypes.has(n.nodeType)) return false;
      if (!q) return true;
      return (
        n.label.toLowerCase().includes(q) ||
        (n.subtitle ?? '').toLowerCase().includes(q) ||
        n.nodeType.toLowerCase().includes(q)
      );
    });
  }, [graph.nodes, hiddenTypes, search]);

  const visibleNodeIds = useMemo(() => new Set(filteredRawNodes.map((n) => n.id)), [filteredRawNodes]);

  const filteredRawEdges = useMemo(
    () => graph.edges.filter((e) => visibleNodeIds.has(e.source) && visibleNodeIds.has(e.target)),
    [graph.edges, visibleNodeIds]
  );

  const connectedToSelected = useMemo(() => {
    if (!selectedNodeId) return null;
    const set = new Set<string>([selectedNodeId]);
    for (const e of filteredRawEdges) {
      if (e.source === selectedNodeId) set.add(e.target);
      if (e.target === selectedNodeId) set.add(e.source);
    }
    return set;
  }, [filteredRawEdges, selectedNodeId]);

  const positions = useMemo(() => computeLayeredPositions(filteredRawNodes), [filteredRawNodes]);

  const rfNodes: Node<FlowNodeData>[] = useMemo(
    () =>
      filteredRawNodes.map((raw) => ({
        id: raw.id,
        type: 'shipsense',
        position: positions.get(raw.id) ?? { x: 100, y: 100 },
        data: {
          raw,
          highlighted: selectedNodeId === raw.id,
          dimmed: Boolean(connectedToSelected && !connectedToSelected.has(raw.id))
        }
      })),
    [connectedToSelected, filteredRawNodes, positions, selectedNodeId]
  );

  const rfEdges: Edge[] = useMemo(
    () =>
      filteredRawEdges.map((e) => {
        const isAdjacent = selectedNodeId ? e.source === selectedNodeId || e.target === selectedNodeId : false;
        const stroke = e.isBlocking
          ? '#EF4444'
          : e.origin === 'confluence_mention'
            ? '#A78BFA'
            : e.origin === 'teamwork_graph'
              ? '#F59E0B'
              : '#3B82F6';
        return {
          id: e.id,
          source: e.source,
          target: e.target,
          label: e.label,
          animated: e.isBlocking,
          style: {
            stroke,
            strokeWidth: isAdjacent || e.isBlocking ? 2.4 : 1.5,
            opacity: selectedNodeId && !isAdjacent ? 0.2 : 0.85
          },
          labelStyle: {
            fill: '#CBD5E1',
            fontSize: 10,
            fontWeight: 600
          },
          labelBgStyle: {
            fill: '#0A1226',
            fillOpacity: 0.9
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: stroke
          }
        };
      }),
    [filteredRawEdges, selectedNodeId]
  );

  const selectedNode = useMemo(
    () => graph.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [graph.nodes, selectedNodeId]
  );

  const selectedEdge: GraphEdge | null = useMemo(
    () => graph.edges.find((e) => e.id === selectedEdgeId) ?? null,
    [graph.edges, selectedEdgeId]
  );

  const selectedNodeEdges = useMemo(() => {
    if (!selectedNodeId) return { inbound: [] as GraphEdge[], outbound: [] as GraphEdge[] };
    return {
      inbound: graph.edges.filter((e) => e.target === selectedNodeId),
      outbound: graph.edges.filter((e) => e.source === selectedNodeId)
    };
  }, [graph.edges, selectedNodeId]);

  const toggleType = (type: GraphNodeType) => {
    setHiddenTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  };

  if (graph.nodes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center text-sm text-slate-400">
        No verified relationships are available to display yet.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 h-full">
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter graph nodes..."
              className="ss-input w-full pl-8 pr-3 py-1.5 text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(Object.keys(NODE_META) as GraphNodeType[]).map((type) => {
              const count = graph.nodes.filter((n) => n.nodeType === type).length;
              if (count === 0) return null;
              const active = !hiddenTypes.has(type);
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => toggleType(type)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                    active
                      ? 'bg-blue-500/15 border-blue-500/35 text-blue-200'
                      : 'bg-slate-900/50 border-slate-700 text-slate-500'
                  }`}
                >
                  {NODE_META[type].label} ({count})
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className={`grid gap-4 ${selectedNode || selectedEdge ? 'lg:grid-cols-[1fr_320px]' : 'grid-cols-1'}`}>
        <div
          className={`rounded-2xl border border-slate-800/80 bg-[#070E20] overflow-hidden ${
            compact ? 'h-[320px]' : 'h-[560px]'
          }`}
        >
          <ReactFlow
            nodes={rfNodes}
            edges={rfEdges}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            onNodeClick={(_, node) => {
              setSelectedNodeId((prev) => (prev === node.id ? null : node.id));
              setSelectedEdgeId(null);
            }}
            onEdgeClick={(_, edge) => {
              setSelectedEdgeId(edge.id);
              setSelectedNodeId(null);
            }}
            onPaneClick={() => {
              setSelectedNodeId(null);
              setSelectedEdgeId(null);
            }}
          >
            <Background color="#1E293B" gap={26} size={1} />
            <Controls showInteractive={false} />
            {!compact && (
              <MiniMap
                nodeColor={(n) => {
                  const raw = (n.data as FlowNodeData)?.raw;
                  if (raw?.nodeType === 'blocker') return '#EF4444';
                  if (raw?.nodeType === 'decision') return '#8B5CF6';
                  if (raw?.nodeType === 'person') return '#10B981';
                  return '#3B82F6';
                }}
                maskColor="rgba(7, 13, 28, 0.72)"
                style={{ backgroundColor: '#0A1226', border: '1px solid #1E293B' }}
              />
            )}
          </ReactFlow>
        </div>

        {(selectedNode || selectedEdge) && (
          <div className="ss-card p-4 flex flex-col gap-3 max-h-[560px] overflow-y-auto">
            <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-800">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-blue-300 font-semibold">
                  {selectedNode ? NODE_META[selectedNode.nodeType].label : 'Relationship Evidence'}
                </div>
                <h3 className="text-sm font-semibold text-slate-100 mt-0.5 font-mono">
                  {selectedNode ? selectedNode.label : selectedEdge?.label}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedNodeId(null);
                  setSelectedEdgeId(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-100"
                aria-label="Close detail panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedNode && (
              <>
                {selectedNode.subtitle && (
                  <p className="text-xs text-slate-300 leading-relaxed">{selectedNode.subtitle}</p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  {selectedNode.status && <StatusPill status={selectedNode.status} />}
                  {selectedNode.riskLevel && <RiskBadge level={selectedNode.riskLevel} />}
                </div>
                {selectedNode.url && (
                  <a
                    href={selectedNode.url}
                    target="_blank"
                    rel="noreferrer"
                    className="ss-btn-ghost px-3 py-1.5 text-xs inline-flex items-center justify-center gap-1.5"
                  >
                    Open in Atlassian <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}

                <div className="pt-2 border-t border-slate-800 space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Upstream / Inbound ({selectedNodeEdges.inbound.length})
                  </div>
                  {selectedNodeEdges.inbound.length === 0 ? (
                    <p className="text-xs text-slate-500">None in current graph scope.</p>
                  ) : (
                    selectedNodeEdges.inbound.map((e) => (
                      <div key={e.id} className="rounded-lg bg-slate-900/60 border border-slate-800 p-2 text-xs">
                        <div className="font-medium text-slate-200">{e.explanation}</div>
                        <div className="text-[10px] text-slate-400 mt-1">Origin: {e.origin}</div>
                      </div>
                    ))
                  )}
                </div>

                <div className="pt-2 border-t border-slate-800 space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Downstream / Outbound ({selectedNodeEdges.outbound.length})
                  </div>
                  {selectedNodeEdges.outbound.length === 0 ? (
                    <p className="text-xs text-slate-500">No downstream links detected.</p>
                  ) : (
                    selectedNodeEdges.outbound.map((e) => (
                      <div key={e.id} className="rounded-lg bg-slate-900/60 border border-slate-800 p-2 text-xs">
                        <div className="font-medium text-slate-200">{e.explanation}</div>
                        <div className="text-[10px] text-slate-400 mt-1">Origin: {e.origin}</div>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}

            {selectedEdge && (
              <>
                <p className="text-xs text-slate-200 leading-relaxed">{selectedEdge.explanation}</p>
                <div className="text-[11px] text-slate-400">
                  Origin: <span className="font-mono text-slate-200">{selectedEdge.origin}</span>
                </div>
                {selectedEdge.isBlocking && (
                  <div className="rounded-lg border border-red-500/35 bg-red-500/10 p-2.5 text-xs text-red-200">
                    This is an active blocking relationship affecting downstream delivery.
                  </div>
                )}
                <div className="pt-2 border-t border-slate-800">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Supporting Evidence
                  </div>
                  <EvidenceChipList evidence={selectedEdge.evidence} />
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
