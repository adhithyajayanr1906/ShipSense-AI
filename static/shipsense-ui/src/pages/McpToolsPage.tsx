import React, { useEffect, useState } from 'react';
import { Wrench, ShieldCheck, Copy, Check } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { fetchMcpCatalog } from '../services/bridge';
import type { McpToolSpec } from '../types';
import { IntegrationGlyph } from '../assets/BrandAssets';

export function McpToolsPage() {
  const { isDemoPreview } = useAppContext();
  const [tools, setTools] = useState<McpToolSpec[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    void fetchMcpCatalog(isDemoPreview).then(setTools);
  }, [isDemoPreview]);

  const copyToolSpec = async (tool: McpToolSpec) => {
    const json = JSON.stringify(
      {
        tool: tool.key,
        actionVerb: tool.actionVerb,
        inputs: tool.inputs.map((i) => ({ name: i.name, type: i.type, required: i.required })),
        scopes: tool.requiredScopes
      },
      null,
      2
    );
    try {
      await navigator.clipboard.writeText(json);
      setCopiedKey(tool.key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="ss-card p-5 flex flex-col sm:flex-row sm:items-center gap-4">
        <IntegrationGlyph kind="mcp_server" className="w-12 h-12 shrink-0" />
        <div className="flex-1">
          <h1 className="text-xl font-semibold text-slate-100">Forge MCP Tools (`rovo:mcp`)</h1>
          <p className="text-xs text-slate-400 mt-1">
            Declared in <code className="text-blue-300">manifest.yml</code> with required <code className="text-blue-300">app.rovo</code> metadata.
            All 5 tools are strictly read-only (<code className="text-emerald-300">GET</code>) with validated inputs and structured JSON outputs.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-4 text-xs text-blue-200 leading-relaxed">
        <strong>Activation requirement:</strong> After deploying ShipSense AI with <code className="font-mono">forge deploy</code> and installing it on your site, enable external MCP client access (such as Claude Code or Cursor) in <em>Atlassian Administration → Apps → Connected apps</em>. No external MCP server is claimed active before deployment and admin approval.
      </div>

      <div className="grid gap-4">
        {tools.map((tool) => (
          <div key={tool.key} className="ss-card p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Wrench className="w-4 h-4 text-emerald-400" />
                  <h2 className="text-base font-semibold text-slate-100">{tool.name}</h2>
                  <code className="text-xs font-mono text-blue-300 bg-blue-500/12 border border-blue-500/30 rounded px-2 py-0.5">
                    {tool.key}
                  </code>
                  <span className="text-[10px] font-mono font-semibold text-emerald-300 bg-emerald-500/12 border border-emerald-500/30 rounded px-2 py-0.5">
                    {tool.actionVerb}
                  </span>
                </div>
                <p className="text-xs text-slate-300 max-w-3xl">{tool.description}</p>
              </div>
              <button
                type="button"
                onClick={() => void copyToolSpec(tool)}
                className="ss-btn-ghost px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
              >
                {copiedKey === tool.key ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy Schema
                  </>
                )}
              </button>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-xl bg-[#0B1428]/75 border border-slate-800 p-3.5 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Validated Inputs</div>
                {tool.inputs.map((inp) => (
                  <div key={inp.name} className="text-xs border-b border-slate-800/60 last:border-0 pb-2 last:pb-0">
                    <div className="flex items-center gap-2">
                      <code className="text-blue-300 font-mono">{inp.name}</code>
                      <span className="text-[10px] text-slate-400">{inp.type}</span>
                      {inp.required && (
                        <span className="text-[10px] text-amber-300 font-medium">required</span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">{inp.description}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-[#0B1428]/75 border border-slate-800 p-3.5 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Output Contract & Scopes</div>
                <pre className="text-[11px] font-mono text-slate-300 whitespace-pre-wrap break-words bg-slate-950/60 rounded-lg p-2.5 border border-slate-800/80">
                  {tool.exampleOutput}
                </pre>
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  {tool.requiredScopes.map((scope) => (
                    <code key={scope} className="text-[10px] font-mono text-slate-300 bg-slate-800/70 rounded px-1.5 py-0.5">
                      {scope}
                    </code>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
