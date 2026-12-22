import React from 'react';
import { ExternalLink, ShieldAlert, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import type { EpistemicLayer, EvidenceRef, IntegrationState, RiskLevel } from '../types';

export function RiskBadge({ level }: { level: RiskLevel }) {
  const styles: Record<RiskLevel, string> = {
    high: 'bg-red-500/15 text-red-300 border-red-500/35',
    medium: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    low: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    unknown: 'bg-slate-500/15 text-slate-300 border-slate-500/35'
  };
  const labels: Record<RiskLevel, string> = {
    high: 'High Risk',
    medium: 'Medium Risk',
    low: 'Low Risk',
    unknown: 'Insufficient Evidence'
  };
  const Icon =
    level === 'high'
      ? ShieldAlert
      : level === 'medium'
        ? AlertTriangle
        : level === 'low'
          ? CheckCircle2
          : Info;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[level]}`}>
      <Icon className="w-3.5 h-3.5" />
      {labels[level]}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const lower = priority.toLowerCase();
  const cls =
    lower.includes('critical') || lower.includes('highest') || lower.includes('blocker')
      ? 'bg-red-500/15 text-red-300 border-red-500/30'
      : lower.includes('high')
        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
        : lower.includes('medium')
          ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
          : 'bg-slate-500/15 text-slate-300 border-slate-500/30';
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide ${cls}`}>
      {priority}
    </span>
  );
}

export function StatusPill({ status, category }: { status: string; category?: string }) {
  const lower = (category ?? status).toLowerCase();
  const cls = lower.includes('done')
    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
    : lower.includes('block')
      ? 'bg-red-500/15 text-red-300 border-red-500/30'
      : lower.includes('progress')
        ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
        : 'bg-slate-500/15 text-slate-300 border-slate-500/30';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      {status}
    </span>
  );
}

export function EpistemicTag({ layer }: { layer: EpistemicLayer }) {
  const styles: Record<EpistemicLayer, { label: string; cls: string }> = {
    fact: { label: 'Verified Fact', cls: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/30' },
    observation: { label: 'Rule Observation', cls: 'bg-blue-500/12 text-blue-300 border-blue-500/30' },
    interpretation: { label: 'AI Interpretation', cls: 'bg-purple-500/14 text-purple-300 border-purple-500/30' },
    recommendation: { label: 'Recommendation', cls: 'bg-amber-500/14 text-amber-300 border-amber-500/30' }
  };
  const cfg = styles[layer];
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}

export function IntegrationBadge({ status }: { status: IntegrationState }) {
  const styles: Record<IntegrationState, { label: string; cls: string }> = {
    connected: { label: 'Connected', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' },
    restricted: { label: 'Restricted', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/35' },
    unavailable: { label: 'Unavailable', cls: 'bg-red-500/15 text-red-300 border-red-500/35' },
    not_configured: { label: 'Setup Required', cls: 'bg-slate-500/15 text-slate-300 border-slate-500/35' }
  };
  const cfg = styles[status];
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.cls}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
      {cfg.label}
    </span>
  );
}

export function EvidenceChipList({ evidence, max = 4 }: { evidence: EvidenceRef[]; max?: number }) {
  if (!evidence.length) return null;
  const shown = evidence.slice(0, max);
  const remaining = evidence.length - shown.length;

  return (
    <div className="flex flex-wrap gap-1.5">
      {shown.map((ev) => {
        const label = ev.sourceType === 'confluence_page' ? `Doc: ${ev.title.slice(0, 26)}` : ev.sourceId;
        const color =
          ev.sourceType === 'confluence_page'
            ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20'
            : ev.sourceType === 'system_rule'
              ? 'border-purple-500/30 bg-purple-500/10 text-purple-200'
              : 'border-blue-500/30 bg-blue-500/10 text-blue-200 hover:bg-blue-500/20';

        if (ev.sourceUrl) {
          return (
            <a
              key={`${ev.sourceType}-${ev.sourceId}`}
              href={ev.sourceUrl}
              target="_blank"
              rel="noreferrer"
              title={ev.excerpt ?? ev.title}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-mono transition-colors ${color}`}
            >
              {label}
              <ExternalLink className="w-2.5 h-2.5 opacity-70" />
            </a>
          );
        }
        return (
          <span
            key={`${ev.sourceType}-${ev.sourceId}`}
            title={ev.excerpt ?? ev.title}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-mono ${color}`}
          >
            {label}
          </span>
        );
      })}
      {remaining > 0 && (
        <span className="inline-flex items-center rounded-md border border-slate-700 bg-slate-800/70 px-2 py-0.5 text-[11px] text-slate-300">
          +{remaining} more
        </span>
      )}
    </div>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold text-slate-100 tracking-tight">{title}</h2>
        {subtitle && <p className="text-sm text-slate-400 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="flex items-center gap-2">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="ss-card w-full max-w-xl p-6 relative max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <h3 className="text-base font-semibold text-slate-100">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="ss-btn-ghost px-2.5 py-1 text-xs"
            aria-label="Close modal"
          >
            Close
          </button>
        </div>
        <div className="pt-4">{children}</div>
      </div>
    </div>
  );
}
