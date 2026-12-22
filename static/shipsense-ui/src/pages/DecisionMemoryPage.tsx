import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpenText, ExternalLink, Search } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { searchConfluenceDecisions } from '../services/bridge';
import type { ConfluenceDecision } from '../types';
import { EmptyStateIllustration, LoadingOrb } from '../assets/BrandAssets';
import { EpistemicTag } from '../components/ui';

export function DecisionMemoryPage() {
  const { snapshot, isDemoPreview } = useAppContext();
  const [params] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [typeFilter, setTypeFilter] = useState('all');
  const [results, setResults] = useState<ConfluenceDecision[]>(snapshot?.decisions ?? []);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (snapshot && !query) {
      setResults(snapshot.decisions);
    }
  }, [query, snapshot]);

  const runSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSearching(true);
    setError(null);
    const res = await searchConfluenceDecisions(query, isDemoPreview);
    setResults(res.decisions);
    if (res.error) setError(res.error);
    setSearching(false);
  };

  const filtered = results.filter((d) => typeFilter === 'all' || d.decisionType === typeFilter);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-100">Decision Memory</h1>
        <p className="text-sm text-slate-400 mt-1">
          Discover relevant Confluence ADRs, design specs, postmortems, and architecture docs connected to active Jira issues.
        </p>
      </div>

      <form onSubmit={(e) => void runSearch(e)} className="ss-card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Confluence decisions, issue keys (e.g. PAY-104), or topics..."
            className="ss-input w-full pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="ss-input px-3 py-2 text-sm"
        >
          <option value="all">All Types</option>
          <option value="adr">ADRs & Decisions</option>
          <option value="spec">Specs / RFCs</option>
          <option value="postmortem">Postmortems</option>
          <option value="runbook">Runbooks</option>
          <option value="documentation">Documentation</option>
        </select>
        <button type="submit" disabled={searching} className="ss-btn-primary px-5 py-2 text-sm font-medium">
          {searching ? 'Searching...' : 'Search'}
        </button>
      </form>

      {error && (
        <div className="rounded-xl border border-red-500/35 bg-red-500/10 p-3.5 text-xs text-red-200">
          {error}
        </div>
      )}

      {searching ? (
        <LoadingOrb label="Querying Confluence decision memory..." />
      ) : filtered.length === 0 ? (
        <div className="ss-card p-10 flex flex-col items-center text-center gap-3">
          <EmptyStateIllustration />
          <h3 className="text-base font-semibold text-slate-200">No matching decisions found</h3>
          <p className="text-xs text-slate-400 max-w-md">
            Try a broader keyword or confirm that Confluence pages reference your Jira issue keys.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filtered.map((doc) => (
            <article key={doc.id} className="ss-card-interactive p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-purple-300 bg-purple-500/15 border border-purple-500/30 rounded-md px-2 py-0.5">
                    <BookOpenText className="w-3 h-3" />
                    {doc.decisionType}
                  </span>
                  <EpistemicTag layer="fact" />
                </div>
                <h2 className="text-base font-semibold text-slate-100 leading-snug">{doc.title}</h2>
                <p className="text-xs text-slate-300 leading-relaxed">{doc.excerpt}</p>

                {doc.relatedIssueKeys.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {doc.relatedIssueKeys.map((key) => (
                      <span
                        key={key}
                        className="rounded-md bg-blue-500/12 border border-blue-500/30 text-blue-200 font-mono text-[11px] px-2 py-0.5"
                      >
                        {key}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                <span>
                  {doc.spaceKey ? `Space ${doc.spaceKey}` : 'Confluence'}
                  {doc.authorName ? ` · ${doc.authorName}` : ''}
                </span>
                {doc.url ? (
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-blue-300 hover:text-blue-200 font-medium"
                  >
                    Open Source <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <span className="text-slate-500">Sample reference</span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
