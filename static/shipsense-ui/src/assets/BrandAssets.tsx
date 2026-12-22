import React from 'react';

export function ShipSenseLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      role="img"
      aria-label="ShipSense AI Logo"
    >
      <defs>
        <linearGradient id="ss-logo-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0C1732" />
          <stop offset="100%" stopColor="#162851" />
        </linearGradient>
        <linearGradient id="ss-logo-grad" x1="14" y1="12" x2="50" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="58%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#ss-logo-bg)" />
      <rect
        x="1.5"
        y="1.5"
        width="61"
        height="61"
        rx="14.5"
        stroke="url(#ss-logo-grad)"
        strokeOpacity="0.5"
        strokeWidth="1.5"
      />
      <path d="M18 39L32 15L46 39H36L32 31L28 39H18Z" fill="url(#ss-logo-grad)" />
      <path d="M22 44H42L38 49H26L22 44Z" fill="#3B82F6" fillOpacity="0.88" />
      <circle cx="32" cy="15" r="3.5" fill="#E0F2FE" />
      <circle cx="18" cy="39" r="3" fill="#60A5FA" />
      <circle cx="46" cy="39" r="3" fill="#8B5CF6" />
    </svg>
  );
}

export function ShipSenseAvatar({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      fill="none"
      role="img"
      aria-label="ShipSense AI Assistant Avatar"
    >
      <defs>
        <radialGradient id="ss-av-glow" cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#0A1226" />
        </radialGradient>
        <linearGradient id="ss-av-ring" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="22" fill="url(#ss-av-glow)" stroke="url(#ss-av-ring)" strokeWidth="2" />
      <path d="M24 10L34 27L24 38L14 27L24 10Z" fill="#0F1930" stroke="#60A5FA" strokeWidth="1.8" />
      <path d="M24 15L29 25H19L24 15Z" fill="#3B82F6" />
      <circle cx="24" cy="28" r="2.6" fill="#22D3EE" />
    </svg>
  );
}

export function IntelligenceHeroIllustration({ className = 'w-full max-w-[260px]' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 320 180" fill="none" role="img" aria-label="Connected delivery context network">
      <defs>
        <linearGradient id="ih-line1" x1="40" y1="45" x2="160" y2="90" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3B82F6" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.35" />
        </linearGradient>
        <linearGradient id="ih-line2" x1="160" y1="90" x2="275" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#22D3EE" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#10B981" stopOpacity="0.5" />
        </linearGradient>
      </defs>
      <rect x="6" y="6" width="308" height="168" rx="16" fill="#0A1226" stroke="#334155" strokeOpacity="0.45" />
      <g opacity="0.16" stroke="#64748B" strokeDasharray="3 4">
        <line x1="20" y1="50" x2="300" y2="50" />
        <line x1="20" y1="90" x2="300" y2="90" />
        <line x1="20" y1="130" x2="300" y2="130" />
      </g>
      <path d="M64 56L160 90L260 52" stroke="url(#ih-line1)" strokeWidth="2.2" />
      <path d="M68 128L160 90L254 128" stroke="url(#ih-line2)" strokeWidth="2" strokeDasharray="5 4" />
      <circle cx="160" cy="90" r="26" fill="#3B82F6" fillOpacity="0.12" stroke="#3B82F6" strokeOpacity="0.5" />
      <circle cx="160" cy="90" r="14" fill="#14213D" stroke="#60A5FA" strokeWidth="2" />
      <path d="M160 81L167 93H153L160 81Z" fill="#60A5FA" />
      <rect x="34" y="38" width="60" height="32" rx="8" fill="#14213D" stroke="#3B82F6" strokeOpacity="0.6" />
      <rect x="44" y="49" width="30" height="4" rx="2" fill="#60A5FA" />
      <rect x="44" y="57" width="40" height="3" rx="1.5" fill="#475569" />
      <rect x="228" y="36" width="62" height="32" rx="8" fill="#14213D" stroke="#10B981" strokeOpacity="0.6" />
      <rect x="238" y="47" width="34" height="4" rx="2" fill="#34D399" />
      <rect x="238" y="55" width="42" height="3" rx="1.5" fill="#475569" />
      <rect x="38" y="114" width="60" height="32" rx="8" fill="#14213D" stroke="#8B5CF6" strokeOpacity="0.6" />
      <rect x="48" y="125" width="28" height="4" rx="2" fill="#A78BFA" />
      <rect x="48" y="133" width="38" height="3" rx="1.5" fill="#475569" />
      <rect x="224" y="114" width="64" height="32" rx="8" fill="#14213D" stroke="#F59E0B" strokeOpacity="0.65" />
      <rect x="234" y="125" width="34" height="4" rx="2" fill="#FBBF24" />
      <rect x="234" y="133" width="42" height="3" rx="1.5" fill="#475569" />
    </svg>
  );
}

export function EmptyStateIllustration({ className = 'w-32 h-24' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 160 120" fill="none" role="img" aria-label="No data found">
      <rect x="18" y="20" width="124" height="80" rx="14" fill="#0F1930" stroke="#334155" strokeDasharray="5 4" />
      <circle cx="80" cy="54" r="18" fill="#14213D" stroke="#3B82F6" strokeOpacity="0.5" strokeWidth="1.8" />
      <path d="M72 54H88M80 46V62" stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
      <rect x="52" y="82" width="56" height="6" rx="3" fill="#1E293B" />
    </svg>
  );
}

export function ErrorStateIllustration({ className = 'w-32 h-24' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 160 120" fill="none" role="img" aria-label="Error encountered">
      <rect x="18" y="20" width="124" height="80" rx="14" fill="#16142A" stroke="#EF4444" strokeOpacity="0.45" />
      <path d="M80 34L104 78H56L80 34Z" fill="#EF4444" fillOpacity="0.16" stroke="#EF4444" strokeWidth="2" />
      <path d="M80 49V62" stroke="#FCA5A5" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="80" cy="70" r="2" fill="#FCA5A5" />
    </svg>
  );
}

export function SuccessStateIllustration({ className = 'w-24 h-20' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 96" fill="none" role="img" aria-label="Action completed">
      <circle cx="60" cy="48" r="30" fill="#10B981" fillOpacity="0.12" stroke="#10B981" strokeOpacity="0.5" strokeWidth="2" />
      <path d="M47 48L56 57L74 39" stroke="#34D399" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function OnboardingIllustration({ className = 'w-44 h-32' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 220 150" fill="none" role="img" aria-label="Connect Atlassian workspace">
      <rect x="14" y="18" width="192" height="114" rx="16" fill="#0B1428" stroke="#3B82F6" strokeOpacity="0.35" />
      <circle cx="64" cy="75" r="22" fill="#14213D" stroke="#3B82F6" strokeWidth="2" />
      <text x="64" y="79" textAnchor="middle" fill="#93C5FD" fontSize="11" fontWeight="600">Jira</text>
      <circle cx="156" cy="52" r="18" fill="#14213D" stroke="#8B5CF6" strokeWidth="2" />
      <text x="156" y="56" textAnchor="middle" fill="#C4B5FD" fontSize="9.5" fontWeight="600">Docs</text>
      <circle cx="156" cy="100" r="18" fill="#14213D" stroke="#10B981" strokeWidth="2" />
      <text x="156" y="104" textAnchor="middle" fill="#6EE7B7" fontSize="9.5" fontWeight="600">MCP</text>
      <path d="M86 68L138 54" stroke="#60A5FA" strokeWidth="2" strokeDasharray="4 3" />
      <path d="M86 82L138 98" stroke="#34D399" strokeWidth="2" strokeDasharray="4 3" />
    </svg>
  );
}

export function IntegrationGlyph({
  kind,
  className = 'w-10 h-10'
}: {
  kind: 'jira' | 'confluence' | 'teamwork_graph' | 'rovo_agent' | 'mcp_server';
  className?: string;
}) {
  const styles: Record<typeof kind, { stroke: string; bg: string; label: string }> = {
    jira: { stroke: '#3B82F6', bg: 'rgba(59,130,246,0.14)', label: 'J' },
    confluence: { stroke: '#22D3EE', bg: 'rgba(34,211,238,0.14)', label: 'C' },
    teamwork_graph: { stroke: '#8B5CF6', bg: 'rgba(139,92,246,0.14)', label: 'TG' },
    rovo_agent: { stroke: '#60A5FA', bg: 'rgba(96,165,250,0.16)', label: 'AI' },
    mcp_server: { stroke: '#10B981', bg: 'rgba(16,185,129,0.14)', label: 'MCP' }
  };
  const s = styles[kind];
  return (
    <svg className={className} viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="40" height="40" rx="12" fill={s.bg} stroke={s.stroke} strokeOpacity="0.55" strokeWidth="1.5" />
      <text
        x="22"
        y="26"
        textAnchor="middle"
        fill={s.stroke}
        fontSize={s.label.length > 2 ? '10' : '12'}
        fontWeight="700"
        fontFamily="JetBrains Mono, monospace"
      >
        {s.label}
      </text>
    </svg>
  );
}

export function LoadingOrb({ label = 'Analyzing project context...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12" role="status" aria-live="polite">
      <svg className="w-12 h-12 animate-spin" viewBox="0 0 48 48" fill="none">
        <circle cx="24" cy="24" r="19" stroke="#1E293B" strokeWidth="3.5" />
        <path
          d="M24 5A19 19 0 0 1 43 24"
          stroke="#3B82F6"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M24 43A19 19 0 0 1 5 24"
          stroke="#8B5CF6"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.7"
        />
      </svg>
      <p className="text-sm text-slate-400">{label}</p>
    </div>
  );
}
