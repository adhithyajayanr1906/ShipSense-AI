import type {
  AgentQueryResponse,
  AuditLogEntry,
  ConfluenceDecision,
  McpToolSpec,
  ProjectIntelligenceSnapshot,
  ResolverResponse
} from '../types';
import {
  DEMO_MCP_TOOLS,
  buildDemoAgentAnswer,
  buildDemoSnapshot
} from '../data/demoDataset';

export function isForgeEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  // Forge Custom UI runs inside an iframe with bridge handshake globals or forge host parameters.
  try {
    const inIframe = window.self !== window.top;
    const hostHints =
      window.location.href.includes('atlassian-dev.net') ||
      window.location.href.includes('cdn.prod.atlassian-dev.net') ||
      window.location.href.includes('forge-apps') ||
      '__bridge' in (window as unknown as Record<string, unknown>);
    return inIframe || hostHints;
  } catch {
    return true;
  }
}

async function invokeForge<T>(functionKey: string, payload?: Record<string, unknown>): Promise<ResolverResponse<T>> {
  const { invoke } = await import('@forge/bridge');
  const raw = await invoke<ResolverResponse<T>>(functionKey, payload);
  if (raw && typeof raw === 'object' && 'body' in raw && !('ok' in raw)) {
    return (raw as { body: ResolverResponse<T> }).body;
  }
  return raw as ResolverResponse<T>;
}

export async function fetchDashboard(
  projectKey?: string,
  preferDemo = false
): Promise<{ snapshot: ProjectIntelligenceSnapshot; isDemoPreview: boolean; error?: string }> {
  if (isForgeEnvironment() && !preferDemo) {
    try {
      const res = await invokeForge<ProjectIntelligenceSnapshot>('getDashboard', projectKey ? { projectKey } : {});
      if (res.ok && res.data) {
        return { snapshot: res.data, isDemoPreview: false };
      }
      return {
        snapshot: buildEmptyUnavailableSnapshot(res.error?.message ?? 'Failed to load Jira project context.'),
        isDemoPreview: false,
        error: res.error?.message
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach Atlassian Forge resolver.';
      return {
        snapshot: buildEmptyUnavailableSnapshot(msg),
        isDemoPreview: false,
        error: msg
      };
    }
  }

  // Standalone browser preview mode: explicitly labeled Sample Demo Dataset
  return {
    snapshot: buildDemoSnapshot(projectKey),
    isDemoPreview: true
  };
}

export async function searchConfluenceDecisions(
  query: string,
  isDemoPreview: boolean
): Promise<{ decisions: ConfluenceDecision[]; error?: string }> {
  if (isForgeEnvironment() && !isDemoPreview) {
    try {
      const res = await invokeForge<ConfluenceDecision[]>('searchDecisions', { query, limit: 20 });
      if (res.ok && res.data) return { decisions: res.data };
      return { decisions: [], error: res.error?.message };
    } catch (err) {
      return { decisions: [], error: err instanceof Error ? err.message : 'Confluence search failed.' };
    }
  }
  const snap = buildDemoSnapshot();
  const q = query.trim().toLowerCase();
  const decisions = q
    ? snap.decisions.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.excerpt.toLowerCase().includes(q) ||
          d.labels.some((l) => l.toLowerCase().includes(q)) ||
          d.relatedIssueKeys.some((k) => k.toLowerCase().includes(q))
      )
    : snap.decisions;
  return { decisions };
}

export async function askShipSenseAgent(
  query: string,
  projectKey: string | undefined,
  isDemoPreview: boolean
): Promise<{ response?: AgentQueryResponse; error?: string }> {
  if (isForgeEnvironment() && !isDemoPreview) {
    try {
      const res = await invokeForge<AgentQueryResponse>('askAgent', { query, projectKey });
      if (res.ok && res.data) return { response: res.data };
      return { error: res.error?.message ?? 'Agent query failed.' };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Agent resolver unreachable.' };
    }
  }
  return { response: buildDemoAgentAnswer(query, projectKey) };
}

export async function fetchMcpCatalog(isDemoPreview: boolean): Promise<McpToolSpec[]> {
  if (isForgeEnvironment() && !isDemoPreview) {
    try {
      const res = await invokeForge<McpToolSpec[]>('getMcpCatalog');
      if (res.ok && res.data) return res.data;
    } catch {
      return DEMO_MCP_TOOLS;
    }
  }
  return DEMO_MCP_TOOLS;
}

export async function executeApprovedRecommendation(
  params: {
    recommendationId: string;
    actionType: 'add_jira_comment';
    issueKey: string;
    commentBody: string;
    confirmed: boolean;
  },
  isDemoPreview: boolean
): Promise<{ entry?: AuditLogEntry; error?: string }> {
  if (isForgeEnvironment() && !isDemoPreview) {
    try {
      const res = await invokeForge<AuditLogEntry>('executeRecommendation', params);
      if (res.ok && res.data) return { entry: res.data };
      return { error: res.error?.message ?? 'Action execution failed.' };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Failed to execute action.' };
    }
  }
  if (!params.confirmed) {
    return { error: 'Explicit approval confirmation is required.' };
  }
  return {
    entry: {
      id: `demo-audit-${Date.now()}`,
      recommendationId: params.recommendationId,
      actionType: params.actionType,
      issueKey: params.issueKey,
      actorAccountId: 'demo-preview-user',
      status: 'executed',
      message: `[Sandbox preview — no real Jira comment sent] Simulated comment approval for ${params.issueKey}.`,
      timestamp: new Date().toISOString()
    }
  };
}

export async function dismissRecommendationAction(
  recommendationId: string,
  isDemoPreview: boolean
): Promise<{ entry?: AuditLogEntry; error?: string }> {
  if (isForgeEnvironment() && !isDemoPreview) {
    try {
      const res = await invokeForge<AuditLogEntry>('dismissRecommendation', { recommendationId });
      if (res.ok && res.data) return { entry: res.data };
      return { error: res.error?.message ?? 'Dismiss failed.' };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Failed to dismiss recommendation.' };
    }
  }
  return {
    entry: {
      id: `demo-dismiss-${Date.now()}`,
      recommendationId,
      actionType: 'manual_review',
      actorAccountId: 'demo-preview-user',
      status: 'dismissed',
      message: '[Sandbox preview] Recommendation dismissed locally.',
      timestamp: new Date().toISOString()
    }
  };
}

export async function fetchAuditLog(isDemoPreview: boolean): Promise<AuditLogEntry[]> {
  if (isForgeEnvironment() && !isDemoPreview) {
    try {
      const res = await invokeForge<AuditLogEntry[]>('getAuditLog');
      if (res.ok && res.data) return res.data;
    } catch {
      return [];
    }
  }
  return [];
}

export function buildEmptyUnavailableSnapshot(reason: string): ProjectIntelligenceSnapshot {
  const now = new Date().toISOString();
  return {
    project: null,
    projects: [],
    currentUser: null,
    dataMode: 'unavailable',
    riskLevel: 'unknown',
    riskSummary: reason,
    counts: {
      totalIssues: 0,
      todoIssues: 0,
      inProgressIssues: 0,
      doneIssues: 0,
      blockedIssues: 0,
      overdueIssues: 0,
      unresolvedDependencies: 0,
      highRiskIssues: 0,
      decisionsFound: 0,
      openRecommendations: 0
    },
    issues: [],
    decisions: [],
    graph: {
      nodes: [],
      edges: [],
      limitations: [reason],
      generatedAt: now,
      dataMode: 'unavailable'
    },
    findings: [],
    insights: [],
    recommendations: [],
    teamWorkload: [],
    integrations: [
      {
        id: 'jira',
        name: 'Jira Cloud REST API v3',
        status: 'unavailable',
        detail: reason,
        setupHint: 'Install ShipSense AI in a Jira Cloud site via `forge deploy` and `forge install`.',
        lastCheckedAt: now,
        scopes: ['read:jira-work', 'read:jira-user', 'write:jira-work']
      },
      {
        id: 'confluence',
        name: 'Confluence REST API v2 & CQL Search',
        status: 'not_configured',
        detail: 'Waiting for Forge runtime connection.',
        setupHint: 'Approve `read:page:confluence` and `search:confluence` scopes.',
        lastCheckedAt: now,
        scopes: ['read:page:confluence', 'read:space:confluence', 'search:confluence']
      },
      {
        id: 'teamwork_graph',
        name: 'Atlassian Teamwork Graph API',
        status: 'not_configured',
        detail: 'Requires org-admin approval for granular `read:graph:*` scopes.',
        setupHint: 'Approve `read:graph:user:atlassian`, `read:graph:issue:jira`, and `read:graph:page:confluence`.',
        lastCheckedAt: now,
        scopes: ['read:graph:user:atlassian', 'read:graph:issue:jira', 'read:graph:page:confluence']
      },
      {
        id: 'rovo_agent',
        name: 'Rovo Agent (shipsense-intelligence-agent)',
        status: 'not_configured',
        detail: 'Declared in manifest.yml; active after deployment to an Atlassian site with Rovo enabled.',
        lastCheckedAt: now,
        scopes: ['read:jira-work', 'read:page:confluence']
      },
      {
        id: 'mcp_server',
        name: 'Forge MCP Server (rovo:mcp)',
        status: 'not_configured',
        detail: 'Declared in manifest.yml under `rovo:mcp`; enable in Atlassian Admin > Connected Apps.',
        lastCheckedAt: now,
        scopes: ['read:jira-work', 'read:page:confluence']
      }
    ],
    limitations: [reason],
    generatedAt: now
  };
}
