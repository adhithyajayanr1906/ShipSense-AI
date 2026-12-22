import type {
  ConfluenceDecision,
  NormalizedIssue,
  RecommendationItem,
  RiskFinding
} from "../types";
import { issueEvidence, mergeEvidence } from "./evidence.engine";
import { isHighOrCriticalPriority } from "./risk.engine";

export function generateRecommendations(
  issues: NormalizedIssue[],
  decisions: ConfluenceDecision[],
  findings: RiskFinding[],
  dismissedIds: Set<string> = new Set()
): RecommendationItem[] {
  const retrievedAt = new Date().toISOString();
  const recommendations: RecommendationItem[] = [];
  const activeIssues = issues.filter((i) => i.statusCategory !== "Done");

  // 1. Prioritize downstream blocking roots
  const blockingRoots = activeIssues
    .map((issue) => {
      const blockedTargets = issue.links.filter(
        (l) =>
          l.direction === "outward" &&
          l.relationLabel.toLowerCase().includes("blocks") &&
          l.linkedIssueStatusCategory !== "Done"
      );
      return { issue, blockedTargets };
    })
    .filter((entry) => entry.blockedTargets.length > 0)
    .sort((a, b) => b.blockedTargets.length - a.blockedTargets.length);

  for (const { issue, blockedTargets } of blockingRoots.slice(0, 3)) {
    const recId = `rec-unblock-root-${issue.key}`;
    const targetKeys = blockedTargets.map((t) => t.linkedIssueKey);
    const matchingDocs = decisions.filter((d) =>
      d.relatedIssueKeys.includes(issue.key) || d.relatedIssueKeys.some((k) => targetKeys.includes(k))
    );
    const docNote =
      matchingDocs.length > 0
        ? ` Relevant Confluence doc: "${matchingDocs[0].title}".`
        : "";

    recommendations.push({
      id: recId,
      title: `Post blocker alignment comment on ${issue.key}`,
      priority: isHighOrCriticalPriority(issue.priority) || blockedTargets.length >= 2 ? "critical" : "high",
      reason: `${issue.key} (${issue.status}) directly blocks ${blockedTargets.length} unresolved issue(s): ${targetKeys.join(", ")}.${docNote}`,
      expectedBenefit: "Makes the downstream blast radius visible to owners so resolution can be sequenced first.",
      actionType: "add_jira_comment",
      requiresApproval: true,
      canExecuteInJira: true,
      proposedPayload: {
        issueKey: issue.key,
        commentBody: `[ShipSense AI] Dependency check: ${issue.key} currently blocks unresolved work (${targetKeys.join(", ")}).${docNote} Can we confirm next steps or target handoff status?`
      },
      affectedIssueKeys: [issue.key, ...targetKeys],
      evidence: mergeEvidence([
        [issueEvidence(issue, retrievedAt, `Blocks: ${targetKeys.join(", ")}`)],
        matchingDocs.map((d) => d.evidence)
      ]),
      status: dismissedIds.has(recId) ? "dismissed" : "pending"
    });
  }

  // 2. Overdue high-priority work status check
  const overdueHigh = activeIssues
    .filter((i) => i.isOverdue && isHighOrCriticalPriority(i.priority))
    .slice(0, 2);
  for (const issue of overdueHigh) {
    const recId = `rec-overdue-${issue.key}`;
    if (recommendations.some((r) => r.proposedPayload?.issueKey === issue.key)) continue;
    recommendations.push({
      id: recId,
      title: `Request schedule update on overdue ${issue.key}`,
      priority: "high",
      reason: `${issue.key} (${issue.priority}) passed its due date (${issue.dueDate}) while still in status "${issue.status}".`,
      expectedBenefit: "Surfaces revised delivery expectations before downstream commitments slip.",
      actionType: "add_jira_comment",
      requiresApproval: true,
      canExecuteInJira: true,
      proposedPayload: {
        issueKey: issue.key,
        commentBody: `[ShipSense AI] This ${issue.priority}-priority issue passed its due date (${issue.dueDate}) in status "${issue.status}". Please share an updated ETA or note any active blockers.`
      },
      affectedIssueKeys: [issue.key],
      evidence: [issueEvidence(issue, retrievedAt, `Due ${issue.dueDate} · Updated ${issue.daysSinceUpdate} day(s) ago`)],
      status: dismissedIds.has(recId) ? "dismissed" : "pending"
    });
  }

  // 3. Stale in-progress work review
  const staleItems = activeIssues
    .filter((i) => i.statusCategory === "In Progress" && i.daysSinceUpdate >= 7)
    .slice(0, 2);
  for (const issue of staleItems) {
    const recId = `rec-stale-${issue.key}`;
    recommendations.push({
      id: recId,
      title: `Check progress on stale item ${issue.key}`,
      priority: "medium",
      reason: `${issue.key} has been In Progress with no Jira updates for ${issue.daysSinceUpdate} days.`,
      expectedBenefit: "Confirms whether work is actively moving, waiting on review, or silently blocked.",
      actionType: "add_jira_comment",
      requiresApproval: true,
      canExecuteInJira: true,
      proposedPayload: {
        issueKey: issue.key,
        commentBody: `[ShipSense AI] Status check: ${issue.key} has remained In Progress without updates for ${issue.daysSinceUpdate} day(s). Is there an unrecorded blocker or review dependency?`
      },
      affectedIssueKeys: [issue.key],
      evidence: [issueEvidence(issue, retrievedAt, `No update in ${issue.daysSinceUpdate} day(s)`)],
      status: dismissedIds.has(recId) ? "dismissed" : "pending"
    });
  }

  // 4. Unassigned high-priority items (manual review recommendation)
  const unassignedHigh = activeIssues.filter((i) => !i.assignee && isHighOrCriticalPriority(i.priority));
  if (unassignedHigh.length > 0) {
    const recId = `rec-assign-high-${unassignedHigh[0].projectKey}`;
    recommendations.push({
      id: recId,
      title: `Assign owners to ${unassignedHigh.length} high-priority issue(s)`,
      priority: "high",
      reason: `${unassignedHigh.map((i) => i.key).join(", ")} are marked High/Critical priority without an assigned owner.`,
      expectedBenefit: "Clarifies accountability so blockers are actively owned.",
      actionType: "manual_review",
      requiresApproval: false,
      canExecuteInJira: false,
      affectedIssueKeys: unassignedHigh.map((i) => i.key),
      evidence: unassignedHigh.map((i) => issueEvidence(i, retrievedAt, `Priority ${i.priority} · Unassigned`)),
      status: dismissedIds.has(recId) ? "dismissed" : "pending"
    });
  }

  // 5. Link discovered ADR/decision context
  const decisionFindings = findings.length > 0
    ? decisions.filter((d) => d.decisionType === "adr" && d.relatedIssueKeys.some((k) => activeIssues.some((i) => i.key === k)))
    : [];
  if (decisionFindings.length > 0) {
    const doc = decisionFindings[0];
    const recId = `rec-review-adr-${doc.id}`;
    recommendations.push({
      id: recId,
      title: `Review linked decision "${doc.title}"`,
      priority: "medium",
      reason: `Confluence decision page explicitly references active work (${doc.relatedIssueKeys.join(", ")}) and may constrain implementation choices.`,
      expectedBenefit: "Reduces rework by validating active implementation against prior architectural decisions.",
      actionType: "link_decision",
      requiresApproval: false,
      canExecuteInJira: false,
      affectedIssueKeys: doc.relatedIssueKeys.filter((k) => activeIssues.some((i) => i.key === k)),
      evidence: [doc.evidence],
      status: dismissedIds.has(recId) ? "dismissed" : "pending"
    });
  }

  return recommendations;
}
