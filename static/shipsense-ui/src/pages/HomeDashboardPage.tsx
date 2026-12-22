import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import {
  ArrowRight,
  AlertOctagon,
  Clock,
  BookOpenText,
  Sparkles,
  CheckSquare,
  GitBranch,
  Send
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import {
  EmptyStateIllustration,
  IntelligenceHeroIllustration,
  LoadingOrb,
  ShipSenseAvatar
} from '../assets/BrandAssets';
import {
  EpistemicTag,
  EvidenceChipList,
  PriorityBadge,
  RiskBadge,
  SectionHeader,
  StatusPill
} from '../components/ui';
import { DependencyGraphView } from '../graphs/DependencyGraphView';

export function HomeDashboardPage() {
  const { snapshot, loading } = useAppContext();
  const navigate = useNavigate();
  const [quickPrompt, setQuickPrompt] = useState('');

  if (loading && !snapshot) {
    return <LoadingOrb label="Collecting Jira, Confluence, and graph context..." />;
  }

  if (!snapshot || !snapshot.project) {
    return (
      <div className="ss-card p-10 flex flex-col items-center text-center gap-4">
        <EmptyStateIllustration />
        <h1 className="text-xl font-semibold text-slate-100">No Jira Project Connected Yet</h1>
        <p className="text-sm text-slate-400 max-w-md">
          {snapshot?.riskSummary ?? 'Deploy ShipSense AI to your Atlassian Cloud site to analyze authorized Jira issues and Confluence decisions.'}
        </p>
        <button type="button" onClick={() => navigate('/settings')} className="ss-btn-primary px-4 py-2 text-sm font-medium">
          View Setup Instructions
        </button>
      </div>
    );
  }

  const { counts, project } = snapshot;
  const completionRatio =
    counts.totalIssues > 0 ? Math.round((counts.doneIssues / counts.totalIssues) * 100) : null;

  const progressData = [
    { name: 'Done', value: counts.doneIssues, color: '#10B981' },
    { name: 'In Progress', value: counts.inProgressIssues, color: '#3B82F6' },
    { name: 'To Do / Blocked', value: counts.todoIssues, color: '#F59E0B' }
  ].filter((d) => d.value > 0);

  const workloadData = snapshot.teamWorkload.slice(0, 6).map((w) => ({
    name: w.displayName.replace(' (Sample)', '').split(' ')[0],
    Active: w.activeIssues,
    Blocked: w.blockedIssues,
    Done: w.doneIssues
  }));

  const submitQuickPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickPrompt.trim();
    if (!q) return;
    navigate(`/agent?q=${encodeURIComponent(q)}`);
  };

  return (
    <div className="space-y-6">
      {/* Welcome / Project Overview Hero */}
      <section className="ss-card p-6 grid lg:grid-cols-[1fr_270px] gap-6 items-center">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono text-blue-300 bg-blue-500/12 border border-blue-500/30 rounded-full px-2.5 py-0.5">
              {project.key}
            </span>
            <RiskBadge level={snapshot.riskLevel} />
            {snapshot.dataMode === 'demo' && (
              <span className="text-[11px] font-medium text-amber-300 bg-amber-500/12 border border-amber-500/30 rounded-full px-2.5 py-0.5">
                Sample Dataset
              </span>
            )}
          </div>
          <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight text-slate-100">
            {project.name}
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            {snapshot.riskSummary}
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => navigate('/actions')}
              className="ss-btn-primary px-4 py-2 text-xs font-medium inline-flex items-center gap-1.5"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              Review {counts.openRecommendations} Recommended Action{counts.openRecommendations === 1 ? '' : 's'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/dependencies')}
              className="ss-btn-ghost px-4 py-2 text-xs font-medium inline-flex items-center gap-1.5"
            >
              <GitBranch className="w-3.5 h-3.5" />
              Explore Dependency Graph
            </button>
          </div>
        </div>
        <div className="hidden lg:flex justify-end">
          <IntelligenceHeroIllustration />
        </div>
      </section>

      {/* Primary KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="ss-card-interactive p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Blocked Issues</span>
            <AlertOctagon className="w-4 h-4 text-red-400" />
          </div>
          <div className="text-2xl font-semibold text-slate-100 mt-2">{counts.blockedIssues}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            {counts.unresolvedDependencies} unresolved blocker link(s)
          </div>
        </div>

        <div className="ss-card-interactive p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Overdue Work</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-semibold text-slate-100 mt-2">{counts.overdueIssues}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            Past Jira due date & not Done
          </div>
        </div>

        <div className="ss-card-interactive p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Decisions Linked</span>
            <BookOpenText className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-semibold text-slate-100 mt-2">{counts.decisionsFound}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            Confluence ADRs, specs & docs
          </div>
        </div>

        <div className="ss-card-interactive p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Open Issues Done</span>
            <CheckSquare className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-semibold text-slate-100 mt-2">
            {completionRatio === null ? '—' : `${completionRatio}%`}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {counts.doneIssues} of {counts.totalIssues} retrieved issue(s)
          </div>
        </div>
      </section>

      {/* Progress & Team Health Charts */}
      <section className="grid lg:grid-cols-2 gap-4">
        <div className="ss-card p-5">
          <SectionHeader
            title="Project Progress Breakdown"
            subtitle="Counts derived strictly from retrieved Jira status categories"
          />
          <div className="h-56 mt-4">
            {progressData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No issues returned for this project.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={progressData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={56}
                    outerRadius={82}
                    paddingAngle={4}
                  >
                    {progressData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F1930',
                      border: '1px solid rgba(148,163,184,0.24)',
                      borderRadius: 10,
                      color: '#F1F5F9',
                      fontSize: 12
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-4 text-xs text-slate-300">
            {progressData.map((d) => (
              <span key={d.name} className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                {d.name}: <strong>{d.value}</strong>
              </span>
            ))}
          </div>
        </div>

        <div className="ss-card p-5">
          <SectionHeader
            title="Team Health & Workload"
            subtitle="Active, blocked, and completed issues per Jira assignee"
          />
          <div className="h-60 mt-4">
            {workloadData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No assignee workload data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={workloadData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} />
                  <YAxis stroke="#94A3B8" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F1930',
                      border: '1px solid rgba(148,163,184,0.24)',
                      borderRadius: 10,
                      color: '#F1F5F9',
                      fontSize: 12
                    }}
                  />
                  <Bar dataKey="Active" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Blocked" fill="#EF4444" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Done" fill="#10B981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </section>

      {/* Insights + Mini Context Graph */}
      <section className="grid xl:grid-cols-[1.15fr_1fr] gap-4">
        <div className="ss-card p-5 space-y-4">
          <SectionHeader
            title="Top Intelligence Insights"
            subtitle="Explainable findings grounded in verifiable evidence"
            action={
              <button
                type="button"
                onClick={() => navigate('/intelligence')}
                className="text-xs text-blue-300 hover:text-blue-200 inline-flex items-center gap-1"
              >
                View all <ArrowRight className="w-3.5 h-3.5" />
              </button>
            }
          />
          {snapshot.insights.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">
              No high- or medium-severity delivery risks triggered on current data.
            </p>
          ) : (
            <div className="space-y-3">
              {snapshot.insights.slice(0, 3).map((ins) => (
                <div key={ins.id} className="rounded-xl border border-slate-800 bg-[#0B1428]/75 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <EpistemicTag layer={ins.epistemicLayer} />
                    <RiskBadge level={ins.severity} />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-100">{ins.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{ins.summary}</p>
                  <p className="text-xs text-blue-200/90">
                    <strong>Why it matters:</strong> {ins.whyItMatters}
                  </p>
                  <EvidenceChipList evidence={ins.evidence} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="ss-card p-5 flex flex-col gap-3">
          <SectionHeader
            title="Project Context Graph"
            subtitle="Verified links between issues, decisions, and owners"
            action={
              <button
                type="button"
                onClick={() => navigate('/dependencies')}
                className="text-xs text-blue-300 hover:text-blue-200 inline-flex items-center gap-1"
              >
                Full screen <ArrowRight className="w-3.5 h-3.5" />
              </button>
            }
          />
          <DependencyGraphView graph={snapshot.graph} compact />
        </div>
      </section>

      {/* Recommended Actions + Inline ShipSense Assistant Prompt */}
      <section className="grid lg:grid-cols-[1.3fr_1fr] gap-4">
        <div className="ss-card p-5 space-y-4">
          <SectionHeader
            title="Recommended Actions"
            subtitle="Human-approved next steps backed by source evidence"
            action={
              <button
                type="button"
                onClick={() => navigate('/actions')}
                className="text-xs text-blue-300 hover:text-blue-200 inline-flex items-center gap-1"
              >
                Action Center <ArrowRight className="w-3.5 h-3.5" />
              </button>
            }
          />
          <div className="space-y-3">
            {snapshot.recommendations.slice(0, 3).map((rec) => (
              <div
                key={rec.id}
                className="rounded-xl border border-slate-800 bg-[#0B1428]/70 p-4 flex flex-col gap-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <PriorityBadge priority={rec.priority} />
                    <span className="text-xs text-slate-400">
                      {rec.requiresApproval ? 'Approval Required' : 'Read-Only Review'}
                    </span>
                  </div>
                  <StatusPill status={rec.status} />
                </div>
                <div className="text-sm font-medium text-slate-100">{rec.title}</div>
                <p className="text-xs text-slate-400 leading-relaxed">{rec.reason}</p>
                <EvidenceChipList evidence={rec.evidence} />
              </div>
            ))}
          </div>
        </div>

        <div className="ss-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <ShipSenseAvatar className="w-10 h-10 shrink-0" />
              <div>
                <h2 className="text-base font-semibold text-slate-100 flex items-center gap-1.5">
                  Ask ShipSense AI <Sparkles className="w-4 h-4 text-purple-400" />
                </h2>
                <p className="text-xs text-slate-400">Grounded in project evidence & Confluence ADRs</p>
              </div>
            </div>
            <div className="space-y-2 pt-1">
              {[
                'Why is this project at delivery risk right now?',
                'Which downstream tasks depend on our blocked items?',
                'Find prior Confluence decisions related to active work.'
              ].map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => navigate(`/agent?q=${encodeURIComponent(starter)}`)}
                  className="w-full text-left rounded-xl border border-slate-800 bg-[#0B1428]/75 hover:border-blue-500/40 px-3 py-2.5 text-xs text-slate-300 transition-colors"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={submitQuickPrompt} className="flex gap-2">
            <input
              type="text"
              value={quickPrompt}
              onChange={(e) => setQuickPrompt(e.target.value)}
              placeholder="Ask about blockers, risks, or decisions..."
              className="ss-input flex-1 px-3 py-2 text-xs"
            />
            <button type="submit" className="ss-btn-primary px-3 py-2" aria-label="Ask ShipSense AI">
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </section>

      {/* Related Work Preview Table */}
      <section className="ss-card p-5 space-y-3">
        <SectionHeader
          title="Related Work Snapshot"
          subtitle="Active and recently updated issues in the selected project"
          action={
            <button
              type="button"
              onClick={() => navigate('/related-work')}
              className="text-xs text-blue-300 hover:text-blue-200 inline-flex items-center gap-1"
            >
              Open Related Work <ArrowRight className="w-3.5 h-3.5" />
            </button>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-2.5 pr-4">Key</th>
                <th className="py-2.5 pr-4">Summary</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 pr-4">Priority</th>
                <th className="py-2.5">Owner</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs">
              {snapshot.issues.slice(0, 6).map((issue) => (
                <tr key={issue.key} className="hover:bg-slate-800/35">
                  <td className="py-2.5 pr-4 font-mono text-blue-300 whitespace-nowrap">{issue.key}</td>
                  <td className="py-2.5 pr-4 text-slate-200 max-w-md truncate">{issue.summary}</td>
                  <td className="py-2.5 pr-4 whitespace-nowrap">
                    <StatusPill status={issue.status} category={issue.statusCategory} />
                  </td>
                  <td className="py-2.5 pr-4 whitespace-nowrap">
                    <PriorityBadge priority={issue.priority} />
                  </td>
                  <td className="py-2.5 text-slate-300 whitespace-nowrap">
                    {issue.assignee?.displayName ?? 'Unassigned'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
