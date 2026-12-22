import type {
  AgentQueryResponse,
  DashboardCounts,
  EvidenceRef,
  IntelligenceInsight,
  IssueAnalysis,
  McpToolSpec,
  NormalizedIssue,
  ProjectIntelligenceSnapshot,
  TeamWorkloadSummary
} from "../types";
import { issueEvidence, mergeEvidence } from "../engines/evidence.engine";
import { generateRecommendations } from "../engines/recommendation.engine";
import { buildDependencyGraph } from "../engines/relationship.engine";
import { evaluateProjectRisks, evaluateSingleIssueRisk } from "../engines/risk.engine";
import { ContextService } from "./context.service";
import { ConfluenceService } from "./confluence.service";
import { JiraService } from "./jira.service";
import { StorageService } from "./storage.service";

export const MCP_TOOL_CATALOG: McpToolSpec[] = [
  {
    key: "analyze-issue",
    name: "Analyze Issue Context",
    description:
      "Analyzes a single Jira issue with links, blockers, overdue status, related Confluence decisions, and Teamwork Graph context.",
    actionVerb: "GET",
    requiresApproval: false,
    inputs: [
      {
        name: "issueKey",
        title: "Issue Key",
        type: "string",
        required: true,
        description: "Jira issue key such as PAY-142."
      }
    ],
    exampleOutput: '{ "issueKey": "PAY-142", "riskLevel": "high", "findings": [...], "limitations": [...] }',
    requiredScopes: ["read:jira-work", "search:confluence"]
  },
  {
    key: "find-related-work",
    name: "Find Related Work",
    description:
      "Finds Jira issues, blockers, dependent work items, and matching Confluence pages related to an issue or search query.",
    actionVerb: "GET",
    requiresApproval: false,
    inputs: [
      { name: "issueKey", title: "Issue Key", type: "string", required: false, description: "Optional anchor Jira issue key." },
      { name: "query", title: "Search Query", type: "string", required: false, description: "Optional keyword or topic." },
      { name: "projectKey", title: "Project Key", type: "string", required: false, description: "Optional Jira project key." }
    ],
    exampleOutput: '{ "issues": [...], "decisions": [...], "limitations": [...] }',
    requiredScopes: ["read:jira-work", "search:confluence"]
  },
  {
    key: "explain-dependencies",
    name: "Explain Dependencies",
    description:
      "Traverses verified upstream blockers and downstream impacted issues, returning graph nodes, edges, and evidence.",
    actionVerb: "GET",
    requiresApproval: false,
    inputs: [
      { name: "issueKey", title: "Issue Key", type: "string", required: false, description: "Optional anchor Jira issue key." },
      { name: "projectKey", title: "Project Key", type: "string", required: false, description: "Optional Jira project key." }
    ],
    exampleOutput: '{ "nodes": [...], "edges": [...], "limitations": [...] }',
    requiredScopes: ["read:jira-work", "read:graph:issue:jira"]
  },
  {
    key: "get-delivery-risks",
    name: "Get Delivery Risks",
    description:
      "Evaluates a Jira project using transparent deterministic risk rules (blocked, overdue, downstream blast radius, stale work).",
    actionVerb: "GET",
    requiresApproval: false,
    inputs: [
      { name: "projectKey", title: "Project Key", type: "string", required: true, description: "Jira project key to evaluate." }
    ],
    exampleOutput: '{ "riskLevel": "high", "findings": [...], "counts": {...} }',
    requiredScopes: ["read:jira-work"]
  },
  {
    key: "recommend-next-action",
    name: "Recommend Next Actions",
    description:
      "Generates prioritized, evidence-backed next-action recommendations without executing any mutations.",
    actionVerb: "GET",
    requiresApproval: false,
    inputs: [
      { name: "projectKey", title: "Project Key", type: "string", required: true, description: "Jira project key." },
      { name: "issueKey", title: "Issue Key", type: "string", required: false, description: "Optional Jira issue key." }
    ],
    exampleOutput: '{ "recommendations": [{ "title": "...", "requiresApproval": true, "evidence": [...] }] }',
    requiredScopes: ["read:jira-work", "search:confluence"]
  }
];

function computeCounts(
  issues: NormalizedIssue[],
  decisionsCount: number,
  openRecommendations: number,
  highRiskCount: number
): DashboardCounts {
  let todoIssues = 0;
  let inProgressIssues = 0;
  let doneIssues = 0;
  let blockedIssues = 0;
  let overdueIssues = 0;
  let unresolvedDependencies = 0;

  for (const issue of issues) {
    if (issue.statusCategory === "Done") {
      doneIssues += 1;
      continue;
    }
    if (issue.statusCategory === "In Progress") {
      inProgressIssues += 1;
    } else {
      todoIssues += 1;
    }
    if (issue.isBlocked) blockedIssues += 1;
    if (issue.isOverdue) overdueIssues += 1;
    unresolvedDependencies += issue.links.filter(
      (l) => l.isBlocker && l.linkedIssueStatusCategory !== "Done"
    ).length;
  }

  return {
    totalIssues: issues.length,
    todoIssues,
    inProgressIssues,
    doneIssues,
    blockedIssues,
    overdueIssues,
    unresolvedDependencies,
    highRiskIssues: highRiskCount,
    decisionsFound: decisionsCount,
    openRecommendations
  };
}

function computeTeamWorkload(issues: NormalizedIssue[]): TeamWorkloadSummary[] {
  const byAccount = new Map<string, TeamWorkloadSummary>();
  for (const issue of issues) {
    const accountId = issue.assignee?.accountId ?? "unassigned";
    const displayName = issue.assignee?.displayName ?? "Unassigned";
    const existing = byAccount.get(accountId) ?? {
      accountId,
      displayName,
      avatarUrl: issue.assignee?.avatarUrl,
      activeIssues: 0,
      blockedIssues: 0,
      overdueIssues: 0,
      doneIssues: 0
    };
    if (issue.statusCategory === "Done") {
      existing.doneIssues += 1;
    } else {
      existing.activeIssues += 1;
      if (issue.isBlocked) existing.blockedIssues += 1;
      if (issue.isOverdue) existing.overdueIssues += 1;
    }
    byAccount.set(accountId, existing);
  }
  return Array.from(byAccount.values()).sort((a, b) => b.activeIssues - a.activeIssues);
}

export class IntelligenceService {
  constructor(
    private readonly contextService: ContextService,
    private readonly jira: JiraService,
    private readonly confluence: ConfluenceService,
    private readonly storage: StorageService,
    private readonly siteUrl?: string
  ) {}

  async getProjectSnapshot(requestedProjectKey?: string): Promise<ProjectIntelligenceSnapshot> {
    const ctx = await this.contextService.collectProjectContext(requestedProjectKey);
    const dismissedIds = await this.storage.getDismissedIds();

    const riskResult = evaluateProjectRisks(ctx.issues);
    const recommendations = generateRecommendations(
      ctx.issues,
      ctx.decisions,
      riskResult.findings,
      dismissedIds
    );
    const graph = buildDependencyGraph({
      project: ctx.selectedProject,
      issues: ctx.issues,
      decisions: ctx.decisions,
      teamworkGraph: ctx.teamworkGraph,
      dataMode: ctx.selectedProject ? "live" : "unavailable"
    });

    const insights: IntelligenceInsight[] = riskResult.findings.map((finding) => ({
      id: `insight-${finding.id}`,
      title: finding.title,
      severity: finding.severity,
      epistemicLayer: finding.epistemicLayer,
      summary: finding.explanation,
      whyItMatters:
        finding.ruleId === "RULE_DOWNSTREAM_BLAST_RADIUS"
          ? "Resolving upstream blockers unblocks multiple downstream items simultaneously."
          : finding.ruleId === "RULE_BLOCKED_ACTIVE"
            ? "Blocked items consume WIP capacity without advancing delivery milestones."
            : finding.ruleId === "RULE_OVERDUE_WORK"
              ? "Missed due dates indicate schedule drift requiring re-baselining or escalation."
              : finding.ruleId === "RULE_STALE_ACTIVE_WORK"
                ? "Silent stalls often reveal hidden technical or review dependencies."
                : "Unowned critical work increases the risk of delayed escalation.",
      affectedIssueKeys: finding.affectedIssueKeys,
      evidence: finding.evidence
    }));

    const openRecs = recommendations.filter((r) => r.status === "pending").length;
    const counts = computeCounts(
      ctx.issues,
      ctx.decisions.length,
      openRecs,
      riskResult.highRiskIssueKeys.size
    );

    const limitations = [...ctx.limitations, ...graph.limitations].filter(
      (value, idx, arr) => arr.indexOf(value) === idx
    );

    return {
      project: ctx.selectedProject,
      projects: ctx.projects,
      currentUser: ctx.currentUser,
      siteUrl: this.siteUrl,
      dataMode: ctx.selectedProject ? "live" : "unavailable",
      riskLevel: riskResult.overallRisk,
      riskSummary: riskResult.summary,
      counts,
      issues: ctx.issues,
      decisions: ctx.decisions,
      graph,
      findings: riskResult.findings,
      insights,
      recommendations,
      teamWorkload: computeTeamWorkload(ctx.issues),
      integrations: ctx.integrations,
      limitations,
      generatedAt: new Date().toISOString()
    };
  }

  async analyzeIssue(issueKey: string): Promise<IssueAnalysis> {
    const retrievedAt = new Date().toISOString();
    const issue = await this.jira.getIssue(issueKey);
    const risk = evaluateSingleIssueRisk(issue);
    const limitations: string[] = [];

    let decisions = [] as Awaited<ReturnType<ConfluenceService["searchDecisions"]>>;
    try {
      decisions = await this.confluence.searchDecisions(issue.key, 8);
      if (decisions.length === 0) {
        limitations.push(`No Confluence pages explicitly referenced ${issue.key}.`);
      }
    } catch {
      limitations.push("Confluence search was unavailable or restricted while analyzing this issue.");
    }

    const upstreamBlockers = issue.links.filter(
      (l) => l.direction === "inward" && l.relationLabel.toLowerCase().includes("blocked by")
    );
    const downstreamImpacted = issue.links.filter(
      (l) => l.direction === "outward" && l.relationLabel.toLowerCase().includes("blocks")
    );

    const findings: IssueAnalysis["findings"] = [
      {
        id: `finding-status-${issue.key}`,
        title: `Status: ${issue.status} (${issue.priority} priority)`,
        explanation: issue.assignee
          ? `Assigned to ${issue.assignee.displayName}. Last updated ${issue.daysSinceUpdate} day(s) ago.`
          : `Currently unassigned. Last updated ${issue.daysSinceUpdate} day(s) ago.`,
        epistemicLayer: "fact",
        evidence: [issueEvidence(issue, retrievedAt)]
      }
    ];

    if (upstreamBlockers.length > 0) {
      findings.push({
        id: `finding-upstream-${issue.key}`,
        title: `${upstreamBlockers.length} upstream blocker link(s) detected`,
        explanation: `Blocked by: ${upstreamBlockers.map((u) => `${u.linkedIssueKey} (${u.linkedIssueStatus})`).join(", ")}.`,
        epistemicLayer: "fact",
        evidence: [issueEvidence(issue, retrievedAt, `Upstream blockers: ${upstreamBlockers.map((u) => u.linkedIssueKey).join(", ")}`)]
      });
    }

    if (downstreamImpacted.length > 0) {
      findings.push({
        id: `finding-downstream-${issue.key}`,
        title: `Blocks ${downstreamImpacted.length} downstream issue(s)`,
        explanation: `Impacted work: ${downstreamImpacted.map((d) => `${d.linkedIssueKey} (${d.linkedIssueStatus})`).join(", ")}.`,
        epistemicLayer: "observation",
        evidence: [issueEvidence(issue, retrievedAt, `Downstream targets: ${downstreamImpacted.map((d) => d.linkedIssueKey).join(", ")}`)]
      });
    }

    if (decisions.length > 0) {
      findings.push({
        id: `finding-decisions-${issue.key}`,
        title: `${decisions.length} related Confluence page(s) found`,
        explanation: `Relevant documentation: ${decisions.map((d) => d.title).join("; ")}.`,
        epistemicLayer: "fact",
        evidence: decisions.map((d) => d.evidence)
      });
    }

    const recommendations = generateRecommendations([issue], decisions, []);

    return {
      issueKey: issue.key,
      summary: issue.summary,
      status: issue.status,
      priority: issue.priority,
      riskLevel: risk.riskLevel,
      riskReason: risk.reason,
      findings,
      relatedDecisions: decisions,
      upstreamBlockers,
      downstreamImpacted,
      recommendations,
      limitations,
      analyzedAt: retrievedAt,
      dataMode: "live"
    };
  }

  async answerAgentQuery(query: string, projectKey?: string): Promise<AgentQueryResponse> {
    const snapshot = await this.getProjectSnapshot(projectKey);
    const lower = query.toLowerCase();
    const invokedTools: string[] = ["get-delivery-risks"];

    const verifiedFacts: { text: string; evidence: EvidenceRef[] }[] = [];
    const derivedObservations: { text: string; evidence: EvidenceRef[] }[] = [];
    const interpretations: string[] = [];

    // Check if user mentioned a specific issue key
    const issueKeyMatch = query.match(/\b([A-Z][A-Z0-9_]{1,15}-\d{1,7})\b/);
    if (issueKeyMatch) {
      const targetKey = issueKeyMatch[1];
      invokedTools.push("analyze-issue", "explain-dependencies");
      const matched = snapshot.issues.find((i) => i.key === targetKey);
      if (matched) {
        verifiedFacts.push({
          text: `${matched.key} ("${matched.summary}") is currently "${matched.status}" with ${matched.priority} priority${matched.assignee ? `, assigned to ${matched.assignee.displayName}` : ", currently unassigned"}.`,
          evidence: [issueEvidence(matched, snapshot.generatedAt)]
        });
        const blockers = matched.links.filter((l) => l.direction === "inward" && l.isBlocker);
        const downstream = matched.links.filter((l) => l.direction === "outward" && l.isBlocker);
        if (blockers.length > 0) {
          verifiedFacts.push({
            text: `${matched.key} is linked as blocked by: ${blockers.map((b) => `${b.linkedIssueKey} (${b.linkedIssueStatus})`).join(", ")}.`,
            evidence: [issueEvidence(matched, snapshot.generatedAt)]
          });
        }
        if (downstream.length > 0) {
          derivedObservations.push({
            text: `${matched.key} impacts ${downstream.length} downstream issue(s): ${downstream.map((d) => d.linkedIssueKey).join(", ")}.`,
            evidence: [issueEvidence(matched, snapshot.generatedAt)]
          });
        }
      }
    }

    if (lower.includes("decision") || lower.includes("confluence") || lower.includes("adr") || lower.includes("doc")) {
      invokedTools.push("find-related-work");
      for (const doc of snapshot.decisions.slice(0, 4)) {
        verifiedFacts.push({
          text: `Confluence ${doc.decisionType.toUpperCase()}: "${doc.title}"${doc.relatedIssueKeys.length ? ` (references ${doc.relatedIssueKeys.join(", ")})` : ""}.`,
          evidence: [doc.evidence]
        });
      }
    }

    if (lower.includes("depend") || lower.includes("impact") || lower.includes("block")) {
      invokedTools.push("explain-dependencies");
    }

    if (lower.includes("recommend") || lower.includes("next") || lower.includes("priorit")) {
      invokedTools.push("recommend-next-action");
    }

    // Add top verified risk findings
    for (const finding of snapshot.findings.slice(0, 4)) {
      const target = finding.epistemicLayer === "fact" ? verifiedFacts : derivedObservations;
      target.push({
        text: `${finding.title}: ${finding.explanation}`,
        evidence: mergeEvidence([finding.evidence]).slice(0, 4)
      });
    }

    if (snapshot.counts.blockedIssues > 0 || snapshot.counts.overdueIssues > 0) {
      interpretations.push(
        `Because ${snapshot.counts.blockedIssues} active item(s) are blocked and ${snapshot.counts.overdueIssues} are past due, delivery friction appears concentrated around dependency resolution rather than total task volume.`
      );
    } else if (snapshot.counts.totalIssues > 0) {
      interpretations.push(
        "No explicit blocker or overdue rule triggers were detected in retrieved Jira data; however, verify whether informal blockers exist outside Jira links."
      );
    } else {
      interpretations.push("Insufficient project data was returned to formulate a delivery interpretation.");
    }

    return {
      query,
      answeredAt: new Date().toISOString(),
      dataMode: snapshot.dataMode,
      summary: snapshot.riskSummary,
      verifiedFacts,
      derivedObservations,
      interpretations,
      recommendedActions: snapshot.recommendations.slice(0, 4),
      limitations: snapshot.limitations,
      invokedTools: Array.from(new Set(invokedTools))
    };
  }
}
