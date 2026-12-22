import React, { useMemo, useState } from 'react';
import { ExternalLink, Link2 } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { PriorityBadge, StatusPill } from '../components/ui';
import { EmptyStateIllustration } from '../assets/BrandAssets';

export function RelatedWorkPage() {
  const { snapshot } = useAppContext();
  const [filterMode, setFilterMode] = useState<'all' | 'blocked' | 'blocking' | 'linked'>('all');

  const rows = useMemo(() => {
    const items = snapshot?.issues ?? [];
    return items.filter((issue) => {
      if (filterMode === 'blocked') return issue.isBlocked;
      if (filterMode === 'blocking') {
        return issue.links.some((l) => l.direction === 'outward' && l.isBlocker);
      }
      if (filterMode === 'linked') return issue.links.length > 0;
      return true;
    });
  }, [filterMode, snapshot]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-100">Related Work</h1>
          <p className="text-sm text-slate-400 mt-1">
            Unified view of Jira issues and their verified dependency links.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'All Work' },
            { id: 'linked', label: 'Has Links' },
            { id: 'blocked', label: 'Blocked' },
            { id: 'blocking', label: 'Blocking Others' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id as typeof filterMode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                filterMode === tab.id
                  ? 'bg-blue-500/15 border-blue-500/40 text-blue-200'
                  : 'bg-[#0F1930] border-slate-800 text-slate-400 hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <section className="ss-card p-5">
        {rows.length === 0 ? (
          <div className="py-10 flex flex-col items-center text-center gap-3">
            <EmptyStateIllustration className="w-24 h-20" />
            <p className="text-sm text-slate-400">No work items match this dependency filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-4">Key</th>
                  <th className="py-2.5 pr-4">Summary</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Priority</th>
                  <th className="py-2.5 pr-4">Assignee</th>
                  <th className="py-2.5 pr-4">Dependencies</th>
                  <th className="py-2.5">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {rows.map((issue) => (
                  <tr key={issue.key} className="hover:bg-slate-800/35 align-top">
                    <td className="py-3 pr-4 font-mono text-blue-300 whitespace-nowrap">{issue.key}</td>
                    <td className="py-3 pr-4 text-slate-200 max-w-xs">{issue.summary}</td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <StatusPill status={issue.status} category={issue.statusCategory} />
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <PriorityBadge priority={issue.priority} />
                    </td>
                    <td className="py-3 pr-4 text-slate-300 whitespace-nowrap">
                      {issue.assignee?.displayName ?? 'Unassigned'}
                    </td>
                    <td className="py-3 pr-4">
                      {issue.links.length === 0 ? (
                        <span className="text-slate-500">No links</span>
                      ) : (
                        <div className="space-y-1">
                          {issue.links.map((link) => (
                            <div key={link.id} className="inline-flex items-center gap-1.5 mr-2 rounded-md border border-slate-700 bg-slate-900/70 px-2 py-0.5 text-[11px]">
                              <Link2 className={`w-3 h-3 ${link.isBlocker ? 'text-red-400' : 'text-blue-400'}`} />
                              <span className="text-slate-400">{link.relationLabel}</span>
                              <span className="font-mono text-slate-100">{link.linkedIssueKey}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-3 whitespace-nowrap">
                      {issue.url ? (
                        <a href={issue.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-300 hover:text-blue-200">
                          Open <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-slate-500">Preview</span>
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
