import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ExternalLink, Filter } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import {
  EpistemicTag,
  EvidenceChipList,
  PriorityBadge,
  RiskBadge,
  SectionHeader,
  StatusPill
} from '../components/ui';
import { EmptyStateIllustration, LoadingOrb } from '../assets/BrandAssets';

export function ProjectIntelligencePage() {
  const { snapshot, loading } = useAppContext();
  const [params] = useSearchParams();
  const initialQuery = params.get('issue') ?? '';

  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [periodFilter, setPeriodFilter] = useState('all');
  const [search, setSearch] = useState(initialQuery);

  const uniqueValues = useMemo(() => {
    const issues = snapshot?.issues ?? [];
    return {
      statuses: Array.from(new Set(issues.map((i) => i.status))),
      priorities: Array.from(new Set(issues.map((i) => i.priority))),
      assignees: Array.from(new Set(issues.map((i) => i.assignee?.displayName ?? 'Unassigned'))),
      types: Array.from(new Set(issues.map((i) => i.issueType)))
    };
  }, [snapshot]);

  const filteredIssues = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (snapshot?.issues ?? []).filter((issue) => {
      if (statusFilter !== 'all' && issue.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && issue.priority !== priorityFilter) return false;
      if (assigneeFilter !== 'all' && (issue.assignee?.displayName ?? 'Unassigned') !== assigneeFilter) return false;
      if (typeFilter !== 'all' && issue.issueType !== typeFilter) return false;
      if (periodFilter === '7d' && issue.daysSinceUpdate > 7) return false;
      if (periodFilter === '14d' && issue.daysSinceUpdate > 14) return false;
      if (periodFilter === 'stale' && issue.daysSinceUpdate < 7) return false;
      if (q && !issue.key.toLowerCase().includes(q) && !issue.summary.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [assigneeFilter, periodFilter, priorityFilter, search, snapshot, statusFilter, typeFilter]);

  if (loading && !snapshot) return <LoadingOrb />;
  if (!snapshot) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-100">Project Intelligence</h1>
          <p className="text-sm text-slate-400 mt-1">
            Transparent rule-based risk findings, blockers, overdue work, and source-linked issue inspection.
          </p>
        </div>
        <RiskBadge level={snapshot.riskLevel} />
      </div>

      {/* Risk Findings */}
      <section className="ss-card p-5 space-y-4">
        <SectionHeader
          title="Evidence-Backed Risk Findings"
          subtitle="Every finding references the exact deterministic rule and source record"
        />
        {snapshot.findings.length === 0 ? (
          <p className="text-sm text-slate-400 py-4">No delivery risk findings triggered.</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {snapshot.findings.map((f) => (
              <div key={f.id} className="rounded-xl border border-slate-800 bg-[#0B1428]/75 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <EpistemicTag layer={f.epistemicLayer} />
                  <RiskBadge level={f.severity} />
                </div>
                <h3 className="text-sm font-semibold text-slate-100">{f.title}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{f.explanation}</p>
                <div className="text-[11px] font-mono text-slate-400">Rule: {f.ruleId}</div>
                <EvidenceChipList evidence={f.evidence} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Filter Bar */}
      <section className="ss-card p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
          <Filter className="w-4 h-4 text-blue-400" />
          Issue & Blocker Explorer ({filteredIssues.length} of {snapshot.issues.length})
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Key or summary..."
            className="ss-input px-3 py-2 text-xs"
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="ss-input px-3 py-2 text-xs">
            <option value="all">All Statuses</option>
            {uniqueValues.statuses.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="ss-input px-3 py-2 text-xs">
            <option value="all">All Priorities</option>
            {uniqueValues.priorities.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <select value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value)} className="ss-input px-3 py-2 text-xs">
            <option value="all">All Assignees</option>
            {uniqueValues.assignees.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="ss-input px-3 py-2 text-xs">
            <option value="all">All Types</option>
            {uniqueValues.types.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select value={periodFilter} onChange={(e) => setPeriodFilter(e.target.value)} className="ss-input px-3 py-2 text-xs">
            <option value="all">Any Update Age</option>
            <option value="7d">Updated in 7d</option>
            <option value="14d">Updated in 14d</option>
            <option value="stale">Stale (7+ days)</option>
          </select>
        </div>

        {filteredIssues.length === 0 ? (
          <div className="py-10 flex flex-col items-center text-center gap-2">
            <EmptyStateIllustration className="w-24 h-20" />
            <p className="text-sm text-slate-400">No issues match the selected filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-4">Issue</th>
                  <th className="py-2.5 pr-4">Summary</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Priority</th>
                  <th className="py-2.5 pr-4">Signals</th>
                  <th className="py-2.5 pr-4">Updated</th>
                  <th className="py-2.5">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {filteredIssues.map((issue) => (
                  <tr key={issue.key} className="hover:bg-slate-800/35">
                    <td className="py-3 pr-4 font-mono text-blue-300 whitespace-nowrap">{issue.key}</td>
                    <td className="py-3 pr-4 text-slate-200 max-w-sm">
                      <div className="font-medium truncate">{issue.summary}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {issue.issueType} · {issue.assignee?.displayName ?? 'Unassigned'}
                      </div>
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <StatusPill status={issue.status} category={issue.statusCategory} />
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <PriorityBadge priority={issue.priority} />
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <div className="flex flex-wrap gap-1">
                        {issue.isBlocked && (
                          <span className="rounded bg-red-500/15 border border-red-500/30 text-red-300 px-1.5 py-0.5 text-[10px]">
                            Blocked
                          </span>
                        )}
                        {issue.isOverdue && (
                          <span className="rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 px-1.5 py-0.5 text-[10px]">
                            Overdue
                          </span>
                        )}
                        {!issue.isBlocked && !issue.isOverdue && issue.daysSinceUpdate >= 7 && issue.statusCategory !== 'Done' && (
                          <span className="rounded bg-purple-500/15 border border-purple-500/30 text-purple-300 px-1.5 py-0.5 text-[10px]">
                            Stale {issue.daysSinceUpdate}d
                          </span>
                        )}
                        {!issue.isBlocked && !issue.isOverdue && (issue.daysSinceUpdate < 7 || issue.statusCategory === 'Done') && (
                          <span className="text-slate-500">—</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-slate-400 whitespace-nowrap">{issue.daysSinceUpdate}d ago</td>
                    <td className="py-3 whitespace-nowrap">
                      {issue.url ? (
                        <a
                          href={issue.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-blue-300 hover:text-blue-200"
                        >
                          Jira <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-slate-500">Local Preview</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
