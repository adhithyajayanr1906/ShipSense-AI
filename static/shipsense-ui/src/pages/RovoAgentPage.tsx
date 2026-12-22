import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Send, Sparkles, Wrench, AlertCircle } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { askShipSenseAgent } from '../services/bridge';
import type { AgentQueryResponse } from '../types';
import { ShipSenseAvatar } from '../assets/BrandAssets';
import { EpistemicTag, EvidenceChipList, PriorityBadge } from '../components/ui';

const STARTER_PROMPTS = [
  'Why is this project experiencing delivery risk right now?',
  'Which issues are blocked and what downstream work is impacted?',
  'Find prior Confluence technical decisions related to our active tasks.',
  'What should the team prioritize next, and why?'
];

export function RovoAgentPage() {
  const { selectedProjectKey, isDemoPreview } = useAppContext();
  const [params] = useSearchParams();
  const initialQuery = params.get('q') ?? '';

  const [input, setInput] = useState(initialQuery);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [responses, setResponses] = useState<AgentQueryResponse[]>([]);

  const submitQuery = useCallback(
    async (queryText: string) => {
      const cleaned = queryText.trim();
      if (!cleaned) return;
      setAsking(true);
      setError(null);
      const res = await askShipSenseAgent(cleaned, selectedProjectKey, isDemoPreview);
      if (res.response) {
        setResponses((prev) => [res.response!, ...prev]);
        setInput('');
      } else {
        setError(res.error ?? 'Failed to query ShipSense AI agent.');
      }
      setAsking(false);
    },
    [isDemoPreview, selectedProjectKey]
  );

  useEffect(() => {
    if (initialQuery) {
      void submitQuery(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-6">
      <div className="ss-card p-5 flex flex-col sm:flex-row sm:items-center gap-4">
        <ShipSenseAvatar className="w-12 h-12 shrink-0" />
        <div>
          <h1 className="text-xl font-semibold text-slate-100 flex items-center gap-2">
            ShipSense AI — Rovo Agent Console
            <Sparkles className="w-4 h-4 text-purple-400" />
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Answers are strictly structured into Verified Facts, Rule Observations, Interpretations, and Recommended Actions — never fabricated metrics.
          </p>
        </div>
      </div>

      {/* Prompt Input & Starters */}
      <div className="ss-card p-5 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitQuery(input);
          }}
          className="flex gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about a Jira key (e.g. PAY-104), blockers, dependencies, or technical decisions..."
            className="ss-input flex-1 px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={asking || !input.trim()}
            className="ss-btn-primary px-5 py-2.5 text-sm font-medium inline-flex items-center gap-2 disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {asking ? 'Analyzing...' : 'Ask'}
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {STARTER_PROMPTS.map((starter) => (
            <button
              key={starter}
              type="button"
              onClick={() => void submitQuery(starter)}
              disabled={asking}
              className="ss-btn-ghost px-3 py-1.5 text-xs"
            >
              {starter}
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}
      </div>

      {/* Responses */}
      <div className="space-y-4">
        {responses.map((res, idx) => (
          <div key={`${res.answeredAt}-${idx}`} className="ss-card p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-800">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-slate-400">Question</div>
                <div className="text-sm font-semibold text-slate-100 mt-0.5">{res.query}</div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {res.invokedTools.map((tool) => (
                  <span
                    key={tool}
                    className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 px-2 py-0.5 text-[10px] font-mono"
                  >
                    <Wrench className="w-2.5 h-2.5" />
                    {tool}
                  </span>
                ))}
              </div>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed">{res.summary}</p>

            {res.verifiedFacts.length > 0 && (
              <div className="space-y-2">
                <EpistemicTag layer="fact" />
                <div className="space-y-2">
                  {res.verifiedFacts.map((fact, i) => (
                    <div key={i} className="rounded-lg border border-slate-800 bg-[#0B1428]/70 p-3 space-y-1.5">
                      <p className="text-xs text-slate-200">{fact.text}</p>
                      <EvidenceChipList evidence={fact.evidence} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {res.derivedObservations.length > 0 && (
              <div className="space-y-2">
                <EpistemicTag layer="observation" />
                <div className="space-y-2">
                  {res.derivedObservations.map((obs, i) => (
                    <div key={i} className="rounded-lg border border-slate-800 bg-[#0B1428]/70 p-3 space-y-1.5">
                      <p className="text-xs text-slate-200">{obs.text}</p>
                      <EvidenceChipList evidence={obs.evidence} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {res.interpretations.length > 0 && (
              <div className="space-y-2">
                <EpistemicTag layer="interpretation" />
                <div className="rounded-lg border border-purple-500/25 bg-purple-500/10 p-3 text-xs text-purple-100 leading-relaxed">
                  {res.interpretations.join(' ')}
                </div>
              </div>
            )}

            {res.recommendedActions.length > 0 && (
              <div className="space-y-2">
                <EpistemicTag layer="recommendation" />
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {res.recommendedActions.map((rec) => (
                    <div key={rec.id} className="rounded-lg border border-slate-800 bg-[#0B1428]/75 p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <PriorityBadge priority={rec.priority} />
                        <span className="text-[10px] text-slate-400">
                          {rec.requiresApproval ? 'Approval Required' : 'Review'}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-slate-100">{rec.title}</div>
                      <p className="text-[11px] text-slate-400">{rec.reason}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {res.limitations.length > 0 && (
              <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 p-3 text-[11px] text-amber-200 space-y-1">
                <div className="font-semibold uppercase tracking-wider text-[10px]">Data Limitations</div>
                {res.limitations.map((l) => (
                  <div key={l}>• {l}</div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
