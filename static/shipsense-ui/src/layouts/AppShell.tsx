import React, { useMemo, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShieldAlert,
  GitBranch,
  BookOpenText,
  Sparkles,
  Wrench,
  CheckSquare,
  Link2,
  Settings,
  Search,
  Bell,
  RefreshCw,
  ChevronDown,
  Menu,
  X,
  AlertTriangle
} from 'lucide-react';
import { ShipSenseLogo } from '../assets/BrandAssets';
import { useAppContext } from '../context/AppContext';

const NAV_ITEMS = [
  { to: '/', label: 'Home Dashboard', icon: LayoutDashboard },
  { to: '/intelligence', label: 'Project Intelligence', icon: ShieldAlert },
  { to: '/dependencies', label: 'Dependency Graph', icon: GitBranch },
  { to: '/decisions', label: 'Decision Memory', icon: BookOpenText },
  { to: '/agent', label: 'Rovo Agent', icon: Sparkles },
  { to: '/mcp', label: 'MCP Tools', icon: Wrench },
  { to: '/actions', label: 'Action Center', icon: CheckSquare },
  { to: '/related-work', label: 'Related Work', icon: Link2 },
  { to: '/settings', label: 'Connections & Setup', icon: Settings }
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    snapshot,
    loading,
    isDemoPreview,
    selectProject,
    refresh,
    notifications
  } = useAppContext();

  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchResults = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q || !snapshot) return [];
    const issueHits = snapshot.issues
      .filter((i) => i.key.toLowerCase().includes(q) || i.summary.toLowerCase().includes(q))
      .slice(0, 4)
      .map((i) => ({
        id: i.key,
        label: `${i.key} — ${i.summary}`,
        kind: 'Issue',
        to: `/intelligence?issue=${encodeURIComponent(i.key)}`
      }));
    const docHits = snapshot.decisions
      .filter((d) => d.title.toLowerCase().includes(q))
      .slice(0, 3)
      .map((d) => ({
        id: d.id,
        label: d.title,
        kind: 'Decision',
        to: `/decisions?q=${encodeURIComponent(d.title)}`
      }));
    return [...issueHits, ...docHits];
  }, [searchTerm, snapshot]);

  const openRecCount = snapshot?.counts.openRecommendations ?? 0;

  return (
    <div className="min-h-screen ss-canvas-bg text-slate-100 flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/70 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-[252px] shrink-0 bg-[#0A1226]/95 border-r border-slate-800/80 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex items-center justify-between px-4 h-16 border-b border-slate-800/70">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 text-left"
          >
            <ShipSenseLogo className="w-8 h-8 shrink-0" />
            <div>
              <div className="text-sm font-semibold tracking-tight text-slate-100 leading-tight">
                ShipSense <span className="text-blue-400">AI</span>
              </div>
              <div className="text-[10px] text-slate-400 tracking-wide">
                Engineering Intelligence
              </div>
            </div>
          </button>
          <button
            type="button"
            className="lg:hidden p-1.5 text-slate-400 hover:text-slate-100"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-500/15 text-blue-300 border border-blue-500/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
                }`
              }
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </span>
              {to === '/actions' && openRecCount > 0 && (
                <span className="rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-semibold">
                  {openRecCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-800/70">
          <div className="rounded-xl bg-[#0F1930] border border-slate-800 p-3">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
              <span
                className={`w-2 h-2 rounded-full ${
                  snapshot?.dataMode === 'live'
                    ? 'bg-emerald-400'
                    : snapshot?.dataMode === 'demo'
                      ? 'bg-amber-400'
                      : 'bg-red-400'
                }`}
              />
              {snapshot?.dataMode === 'live'
                ? 'Live Forge Connected'
                : snapshot?.dataMode === 'demo'
                  ? 'Sandbox Preview Mode'
                  : 'Disconnected'}
            </div>
            <p className="text-[11px] text-slate-400 mt-1 leading-snug">
              {snapshot?.dataMode === 'live'
                ? 'Authorized Atlassian data via Forge.'
                : 'Sample records only. Not live Jira data.'}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-[#070D1C]/88 backdrop-blur-md border-b border-slate-800/75 px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              className="lg:hidden ss-btn-ghost p-2"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Project Selector */}
            <div className="relative hidden sm:block">
              <label htmlFor="project-selector" className="sr-only">
                Select Jira project
              </label>
              <div className="relative flex items-center">
                <select
                  id="project-selector"
                  value={snapshot?.project?.key ?? ''}
                  onChange={(e) => {
                    if (e.target.value) void selectProject(e.target.value);
                  }}
                  className="ss-input appearance-none pl-3 pr-8 py-1.5 text-xs font-medium min-w-[190px] cursor-pointer"
                >
                  {snapshot?.projects.length ? (
                    snapshot.projects.map((p) => (
                      <option key={p.key} value={p.key} className="bg-[#0F1930] text-slate-100">
                        {p.key} · {p.name}
                      </option>
                    ))
                  ) : (
                    <option value="" className="bg-[#0F1930]">
                      No projects available
                    </option>
                  )}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2.5" />
              </div>
            </div>

            {/* Global Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchTerm}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search issues, blockers, or decisions..."
                aria-label="Global search"
                className="ss-input w-full pl-9 pr-3 py-1.5 text-xs"
              />
              {searchOpen && searchTerm.trim().length > 0 && (
                <div className="absolute left-0 right-0 mt-2 ss-card p-1.5 z-50">
                  {searchResults.length > 0 ? (
                    searchResults.map((hit) => (
                      <button
                        key={hit.id}
                        type="button"
                        onMouseDown={() => {
                          navigate(hit.to);
                          setSearchTerm('');
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-800/80 flex items-center justify-between gap-2"
                      >
                        <span className="text-xs text-slate-200 truncate">{hit.label}</span>
                        <span className="text-[10px] uppercase tracking-wider text-blue-300 shrink-0">
                          {hit.kind}
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="px-3 py-2 text-xs text-slate-400">No matching issues or decisions.</div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void refresh()}
              disabled={loading}
              className="ss-btn-ghost px-2.5 py-1.5 text-xs inline-flex items-center gap-1.5"
              title="Refresh project context"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden md:inline">Refresh</span>
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                }}
                className="ss-btn-ghost p-2 relative"
                aria-label="Open notifications"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-400" />
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 ss-card p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
                    <span className="text-xs font-semibold text-slate-200">Notifications</span>
                    <span className="text-[11px] text-slate-400">{notifications.length}</span>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-400 py-3 text-center">No recent events yet.</p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {notifications.map((n) => (
                        <div key={n.id} className="rounded-lg bg-slate-900/60 border border-slate-800 p-2.5">
                          <div className="text-xs font-medium text-slate-100">{n.title}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{n.detail}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* User Profile */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="ss-btn-ghost px-2.5 py-1.5 text-xs inline-flex items-center gap-2"
                aria-label="User profile menu"
              >
                <span className="w-5 h-5 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 text-[10px] font-bold flex items-center justify-center text-white">
                  {(snapshot?.currentUser?.displayName ?? 'U').slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden md:inline max-w-[120px] truncate">
                  {snapshot?.currentUser?.displayName ?? 'Workspace User'}
                </span>
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-64 ss-card p-3 z-50">
                  <div className="text-xs font-semibold text-slate-100">
                    {snapshot?.currentUser?.displayName ?? 'Workspace User'}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 font-mono truncate">
                    {snapshot?.dataMode === 'live' ? 'Authenticated Atlassian Session' : 'Local Preview Context'}
                  </div>
                  <div className="mt-3 pt-2 border-t border-slate-800 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/settings');
                      }}
                      className="w-full text-left px-2.5 py-1.5 text-xs rounded-lg hover:bg-slate-800 text-slate-300"
                    >
                      Connections & Permissions
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/agent');
                      }}
                      className="w-full text-left px-2.5 py-1.5 text-xs rounded-lg hover:bg-slate-800 text-slate-300"
                    >
                      Open Rovo Agent
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Honest Sandbox Preview Banner */}
        {isDemoPreview && (
          <div className="bg-amber-500/10 border-b border-amber-500/30 px-4 lg:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200">
            <span className="inline-flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-400" />
              <span>
                <strong>Sandbox Preview Mode:</strong> Displaying clearly labeled sample data because this browser is not inside an installed Atlassian Forge site. No live Jira/Confluence mutations occur.
              </span>
            </span>
            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="underline underline-offset-2 text-amber-300 hover:text-amber-100 font-medium"
            >
              Setup instructions
            </button>
          </div>
        )}

        {/* Routed Page Content */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1480px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
