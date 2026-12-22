export type RiskLevel = "low" | "medium" | "high" | "unknown";

export type DataMode = "live" | "demo" | "unavailable";

export type SourceType =
  | "jira_issue"
  | "jira_project"
  | "jira_comment"
  | "confluence_page"
  | "teamwork_graph"
  | "system_rule";

export type EpistemicLayer = "fact" | "observation" | "interpretation" | "recommendation";

export type IntegrationState =
  | "connected"
  | "unavailable"
  | "restricted"
  | "not_configured";

export interface EvidenceRef {
  sourceType: SourceType;
  sourceId: string;
  title: string;
  sourceUrl?: string;
  retrievedAt: string;
  excerpt?: string;
}

export interface ProjectSummary {
  id: string;
  key: string;
  name: string;
  projectTypeKey: string;
  leadName?: string;
  leadAccountId?: string;
  avatarUrl?: string;
  url?: string;
}

export interface JiraUserRef {
  accountId: string;
  displayName: string;
  avatarUrl?: string;
}

export interface IssueLinkRef {
  id: string;
  type: string;
  direction: "inward" | "outward";
  relationLabel: string;
  linkedIssueKey: string;
  linkedIssueSummary: string;
  linkedIssueStatus: string;
  linkedIssueStatusCategory: string;
  linkedIssuePriority?: string;
  linkedIssueUrl?: string;
  isBlocker: boolean;
}

export interface NormalizedIssue {
  id: string;
  key: string;
  projectKey: string;
  summary: string;
  description?: string;
  status: string;
  statusCategory: "To Do" | "In Progress" | "Done" | "Unknown";
  issueType: string;
  priority: string;
  assignee?: JiraUserRef;
  reporter?: JiraUserRef;
  labels: string[];
  components: string[];
  created: string;
  updated: string;
  dueDate?: string;
  resolvedAt?: string;
  url?: string;
  links: IssueLinkRef[];
  commentCount: number;
  flagged: boolean;
  isBlocked: boolean;
  isOverdue: boolean;
  daysSinceUpdate: number;
  daysOpen: number;
}

export interface ConfluenceDecision {
  id: string;
  title: string;
  spaceKey?: string;
  spaceId?: string;
  excerpt: string;
  status?: string;
  version?: number;
  lastModified?: string;
  authorName?: string;
  url?: string;
  labels: string[];
  decisionType: "adr" | "spec" | "postmortem" | "runbook" | "documentation";
  relatedIssueKeys: string[];
  evidence: EvidenceRef;
}

export interface RelationshipRecord {
  id: string;
  sourceId: string;
  targetId: string;
  sourceType: GraphNodeType;
  targetType: GraphNodeType;
  relation: GraphRelationType;
  label: string;
  explanation: string;
  origin: "jira_link" | "jira_field" | "confluence_mention" | "teamwork_graph";
  evidence: EvidenceRef[];
}

export type GraphNodeType =
  | "project"
  | "issue"
  | "blocker"
  | "decision"
  | "document"
  | "person"
  | "activity";

export type GraphRelationType =
  | "blocks"
  | "blocked_by"
  | "depends_on"
  | "relates_to"
  | "assigned_to"
  | "belongs_to"
  | "documented_in"
  | "decided_in"
  | "mentions"
  | "graph_link";

export interface GraphNode {
  id: string;
  label: string;
  subtitle?: string;
  nodeType: GraphNodeType;
  status?: string;
  priority?: string;
  riskLevel?: RiskLevel;
  url?: string;
  metadata: Record<string, string | number | boolean | undefined>;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  relation: GraphRelationType;
  explanation: string;
  origin: "jira_link" | "jira_field" | "confluence_mention" | "teamwork_graph";
  isBlocking: boolean;
  evidence: EvidenceRef[];
}

export interface DependencyGraphData {
  projectKey?: string;
  anchorIssueKey?: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
  limitations: string[];
  generatedAt: string;
  dataMode: DataMode;
}

export interface RiskFinding {
  id: string;
  ruleId: string;
  title: string;
  severity: Exclude<RiskLevel, "unknown">;
  epistemicLayer: "fact" | "observation";
  explanation: string;
  affectedIssueKeys: string[];
  evidence: EvidenceRef[];
}

export type RecommendedActionType =
  | "add_jira_comment"
  | "transition_issue"
  | "flag_blocker"
  | "assign_owner"
  | "link_decision"
  | "manual_review";

export interface RecommendationItem {
  id: string;
  title: string;
  priority: "critical" | "high" | "medium" | "low";
  reason: string;
  expectedBenefit?: string;
  actionType: RecommendedActionType;
  requiresApproval: boolean;
  canExecuteInJira: boolean;
  proposedPayload?: {
    issueKey: string;
    commentBody?: string;
    flagValue?: boolean;
  };
  affectedIssueKeys: string[];
  evidence: EvidenceRef[];
  status: "pending" | "approved" | "executed" | "dismissed" | "failed";
  executedAt?: string;
  executionMessage?: string;
}

export interface IssueAnalysis {
  issueKey: string;
  summary: string;
  status: string;
  priority: string;
  riskLevel: RiskLevel;
  riskReason: string;
  findings: {
    id: string;
    title: string;
    explanation: string;
    epistemicLayer: EpistemicLayer;
    evidence: EvidenceRef[];
  }[];
  relatedDecisions: ConfluenceDecision[];
  upstreamBlockers: IssueLinkRef[];
  downstreamImpacted: IssueLinkRef[];
  recommendations: RecommendationItem[];
  limitations: string[];
  analyzedAt: string;
  dataMode: DataMode;
}

export interface IntelligenceInsight {
  id: string;
  title: string;
  severity: RiskLevel;
  epistemicLayer: EpistemicLayer;
  summary: string;
  whyItMatters: string;
  affectedIssueKeys: string[];
  evidence: EvidenceRef[];
}

export interface TeamWorkloadSummary {
  accountId: string;
  displayName: string;
  avatarUrl?: string;
  activeIssues: number;
  blockedIssues: number;
  overdueIssues: number;
  doneIssues: number;
}

export interface IntegrationStatus {
  id: "jira" | "confluence" | "teamwork_graph" | "rovo_agent" | "mcp_server";
  name: string;
  status: IntegrationState;
  detail: string;
  setupHint?: string;
  lastCheckedAt: string;
  scopes: string[];
}

export interface DashboardCounts {
  totalIssues: number;
  todoIssues: number;
  inProgressIssues: number;
  doneIssues: number;
  blockedIssues: number;
  overdueIssues: number;
  unresolvedDependencies: number;
  highRiskIssues: number;
  decisionsFound: number;
  openRecommendations: number;
}

export interface ProjectIntelligenceSnapshot {
  project: ProjectSummary | null;
  projects: ProjectSummary[];
  currentUser: JiraUserRef | null;
  siteUrl?: string;
  dataMode: DataMode;
  riskLevel: RiskLevel;
  riskSummary: string;
  counts: DashboardCounts;
  issues: NormalizedIssue[];
  decisions: ConfluenceDecision[];
  graph: DependencyGraphData;
  findings: RiskFinding[];
  insights: IntelligenceInsight[];
  recommendations: RecommendationItem[];
  teamWorkload: TeamWorkloadSummary[];
  integrations: IntegrationStatus[];
  limitations: string[];
  generatedAt: string;
}

export interface TeamworkGraphResult {
  status: IntegrationState;
  message: string;
  relationships: RelationshipRecord[];
  nodes: GraphNode[];
  retrievedAt: string;
}

export interface AgentQueryResponse {
  query: string;
  answeredAt: string;
  dataMode: DataMode;
  summary: string;
  verifiedFacts: { text: string; evidence: EvidenceRef[] }[];
  derivedObservations: { text: string; evidence: EvidenceRef[] }[];
  interpretations: string[];
  recommendedActions: RecommendationItem[];
  limitations: string[];
  invokedTools: string[];
}

export interface McpToolSpec {
  key: string;
  name: string;
  description: string;
  actionVerb: "GET" | "CREATE" | "UPDATE" | "DELETE" | "TRIGGER";
  requiresApproval: boolean;
  inputs: {
    name: string;
    title: string;
    type: "string" | "number" | "boolean";
    required: boolean;
    description: string;
  }[];
  exampleOutput: string;
  requiredScopes: string[];
}

export interface AuditLogEntry {
  id: string;
  recommendationId: string;
  actionType: RecommendedActionType;
  issueKey?: string;
  actorAccountId?: string;
  status: "executed" | "dismissed" | "failed";
  message: string;
  timestamp: string;
}

export interface ResolverResponse<T> {
  ok: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: string;
  };
}
