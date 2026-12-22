import React from 'react';
import { Terminal } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { IntegrationBadge } from '../components/ui';
import { IntegrationGlyph, OnboardingIllustration } from '../assets/BrandAssets';

export function SettingsPage() {
  const { snapshot, isDemoPreview, setDemoMode } = useAppContext();
  const integrations = snapshot?.integrations ?? [];

  return (
    <div className="space-y-6">
      <div className="ss-card p-6 grid lg:grid-cols-[1fr_220px] gap-6 items-center">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
            Connections, Scopes & Setup
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
            Honest runtime status for every Atlassian integration declared in{' '}
            <code className="text-blue-300 font-mono">manifest.yml</code>. ShipSense AI never disguises sample fixtures as real Atlassian data.
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={() => void setDemoMode(!isDemoPreview)}
              className="ss-btn-ghost px-3.5 py-1.5 text-xs font-medium"
            >
              {isDemoPreview ? 'Retry Live Forge Detection' : 'Switch to Sample Sandbox'}
            </button>
          </div>
        </div>
        <div className="hidden lg:flex justify-end">
          <OnboardingIllustration />
        </div>
      </div>

      {/* Integration Cards */}
      <div className="grid md:grid-cols-2 gap-4">
        {integrations.map((intg) => (
          <div key={intg.id} className="ss-card p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <IntegrationGlyph kind={intg.id} />
                <div>
                  <h2 className="text-sm font-semibold text-slate-100">{intg.name}</h2>
                  <div className="mt-1">
                    <IntegrationBadge status={intg.status} />
                  </div>
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{intg.detail}</p>
            {intg.setupHint && (
              <div className="rounded-lg border border-slate-800 bg-[#0B1428]/75 p-2.5 text-[11px] text-slate-300">
                <strong className="text-blue-300">Setup:</strong> {intg.setupHint}
              </div>
            )}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {intg.scopes.map((s) => (
                <code
                  key={s}
                  className="rounded bg-slate-900/90 border border-slate-800 text-slate-400 px-1.5 py-0.5 text-[10px] font-mono"
                >
                  {s}
                </code>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Forge Deployment Commands */}
      <section className="ss-card p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <Terminal className="w-4 h-4 text-emerald-400" />
          Atlassian Forge Deployment Steps
        </div>
        <pre className="rounded-xl bg-slate-950/80 border border-slate-800 p-4 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">
{`# 1. Install Forge CLI globally & authenticate
npm install -g @forge/cli
forge login

# 2. Register this app to generate your real app.id in manifest.yml
forge register

# 3. Build Custom UI and validate Forge manifest
npm run build
forge lint

# 4. Deploy & install to your Jira/Confluence Cloud dev site
forge deploy
forge install

# 5. (Optional) Approve Teamwork Graph scopes & MCP access
# Atlassian Administration -> Apps -> Connected apps`}
        </pre>
      </section>
    </div>
  );
}
