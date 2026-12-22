import React from 'react';
import { Info } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { DependencyGraphView } from '../graphs/DependencyGraphView';
import { LoadingOrb } from '../assets/BrandAssets';

export function DependencyIntelligencePage() {
  const { snapshot, loading } = useAppContext();

  if (loading && !snapshot) return <LoadingOrb label="Building dependency graph..." />;
  if (!snapshot) return null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-100">Dependency Intelligence</h1>
        <p className="text-sm text-slate-400 mt-1">
          Interactive graph constructed strictly from verified Jira issue links, fields, explicit Confluence mentions, and authorized Teamwork Graph records.
        </p>
      </div>

      {snapshot.graph.limitations.length > 0 && (
        <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3.5 text-xs text-blue-200 flex items-start gap-2.5">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-400" />
          <div className="space-y-1">
            {snapshot.graph.limitations.map((lim) => (
              <div key={lim}>{lim}</div>
            ))}
          </div>
        </div>
      )}

      <div className="ss-card p-5">
        <DependencyGraphView graph={snapshot.graph} />
      </div>
    </div>
  );
}
