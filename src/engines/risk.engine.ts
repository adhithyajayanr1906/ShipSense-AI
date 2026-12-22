import type { NormalizedIssue, RiskFinding, RiskLevel } from "../types";
import { issueEvidence, ruleEvidence } from "./evidence.engine";

export function isHighOrCriticalPriority(priority: string): boolean {
  const lower = priority.toLowerCase();
  return (
    lower.includes("highest") ||
    lower.includes("critical") ||
    lower.includes("blocker") ||
    lower.includes("high")
  );
}

export interface RiskEvaluationResult {
  overallRisk: RiskLevel;
  summary: string;
  findings: RiskFinding[];
  highRiskIssueKeys: Set<string>;
}

export function evaluateProjectRisks(issues: NormalizedIssue[]): RiskEvaluationResult {
  const retrievedAt = new Date().toISOString();

  if (issues.length === 0) {
    return {
      overallRisk: "unknown",
      summary: "Insufficient evidence: no Jira issues were retrieved for this project.",
      findings: [],
      highRiskIssueKeys: new Set()
    };
  }

  const findings: RiskFinding[] = [];
  const highRiskIssueKeys = new Set<string>();
  const activeIssues = issues.filter((i) => i.statusCategory !== "Done");

  // Rule 1: Active Blocked Issues
  const blocked = activeIssues.filter((i) => i.isBlocked);
  if (blocked.length > 0) {
    const hasHighPriorityBlocker = blocked.some((i) => isHighOrCriticalPriority(i.priority));
    for (const b of blocked) {
      if (isHighOrCriticalPriority(b.priority)) {
        highRiskIssueKeys.add(b.key);
      }
    }
    findings.push({
      id: "risk-blocked-issues",
      ruleId: "RULE_BLOCKED_ACTIVE",
      title: `${blocked.length} active issue${blocked.length === 1 ? " is" : "s are"} currently blocked`,
      severity: hasHighPriorityBlocker || blocked.length >= 2 ? "high" : "medium",
      epistemicLayer: "fact",
      explanation:
        "Blocked status is derived from explicit Jira flags (Impediment), 'is blocked by' links to unresolved issues, blocked labels, or blocked workflow status.",
      affectedIssueKeys: blocked.map((i) => i.key),
      evidence: [
        ...blocked.slice(0, 6).map((i) => issueEvidence(i, retrievedAt)),
        ruleEvidence("RULE_BLOCKED_ACTIVE", "Active Blocker Detection Rule", retrievedAt, `${blocked.length} active issues match blocked criteria.`)
      ]
    });
  }

  // Rule 2: Overdue Active Issues
  const overdue = activeIssues.filter((i) => i.isOverdue);
  if (overdue.length > 0) {
    const hasCriticalOverdue = overdue.some((i) => isHighOrCriticalPriority(i.priority));
    for (const o of overdue) {
      if (isHighOrCriticalPriority(o.priority)) {
        highRiskIssueKeys.add(o.key);
      }
    }
    findings.push({
      id: "risk-overdue-issues",
      ruleId: "RULE_OVERDUE_WORK",
      title: `${overdue.length} active issue${overdue.length === 1 ? " is" : "s are"} past due date`,
      severity: hasCriticalOverdue || overdue.length >= 3 ? "high" : "medium",
      epistemicLayer: "fact",
      explanation:
        "Active issues whose Jira due date has elapsed without reaching a Done status category.",
      affectedIssueKeys: overdue.map((i) => i.key),
      evidence: [
        ...overdue.slice(0, 6).map((i) =>
          issueEvidence(i, retrievedAt, `Due ${i.dueDate} · Status: ${i.status} · Priority: ${i.priority}`)
        ),
        ruleEvidence("RULE_OVERDUE_WORK", "Past Due Date Rule", retrievedAt, `Compared dueDate against ${retrievedAt.slice(0, 10)}.`)
      ]
    });
  }

  // Rule 3: Unresolved Blocking Dependencies (Outward "blocks" impacting other active items)
  const blockingRoots = activeIssues.filter((i) =>
    i.links.some(
      (link) =>
        link.direction === "outward" &&
        link.relationLabel.toLowerCase().includes("blocks") &&
        link.linkedIssueStatusCategory !== "Done"
    )
  );
  if (blockingRoots.length > 0) {
    for (const root of blockingRoots) {
      highRiskIssueKeys.add(root.key);
    }
    findings.push({
      id: "risk-downstream-impact",
      ruleId: "RULE_DOWNSTREAM_BLAST_RADIUS",
      title: `${blockingRoots.length} open item${blockingRoots.length === 1 ? "" : "s"} block downstream work`,
      severity: blockingRoots.some((r) => isHighOrCriticalPriority(r.priority)) ? "high" : "medium",
      epistemicLayer: "observation",
      explanation:
        "These unresolved issues have outward 'blocks' links pointing to downstream issues that are not yet Done. Delays here propagate along the verified dependency chain.",
      affectedIssueKeys: blockingRoots.map((i) => i.key),
      evidence: blockingRoots.slice(0, 6).map((i) => {
        const targets = i.links
          .filter((l) => l.direction === "outward" && l.relationLabel.toLowerCase().includes("blocks") && l.linkedIssueStatusCategory !== "Done")
          .map((l) => l.linkedIssueKey)
          .join(", ");
        return issueEvidence(i, retrievedAt, `Blocks unresolved: ${targets}`);
      })
    });
  }

  // Rule 4: Stale In-Progress Issues (no update in >= 7 days)
  const stale = activeIssues.filter(
    (i) => i.statusCategory === "In Progress" && i.daysSinceUpdate >= 7
  );
  if (stale.length > 0) {
    findings.push({
      id: "risk-stale-in-progress",
      ruleId: "RULE_STALE_ACTIVE_WORK",
      title: `${stale.length} in-progress item${stale.length === 1 ? " has" : "s have"} not updated in 7+ days`,
      severity: stale.some((s) => isHighOrCriticalPriority(s.priority) && s.daysSinceUpdate >= 10) ? "high" : "medium",
      epistemicLayer: "observation",
      explanation:
        "Issues marked In Progress with no recorded Jira update for 7 or more days may indicate hidden blockers, stalled reviews, or outdated tracking.",
      affectedIssueKeys: stale.map((i) => i.key),
      evidence: stale.slice(0, 6).map((i) =>
        issueEvidence(i, retrievedAt, `Last updated ${i.daysSinceUpdate} day(s) ago · Status: ${i.status}`)
      )
    });
  }

  // Rule 5: Unassigned High/Critical Priority Work
  const unassignedHigh = activeIssues.filter(
    (i) => !i.assignee && isHighOrCriticalPriority(i.priority)
  );
  if (unassignedHigh.length > 0) {
    findings.push({
      id: "risk-unassigned-high",
      ruleId: "RULE_UNASSIGNED_HIGH_PRIORITY",
      title: `${unassignedHigh.length} high-priority issue${unassignedHigh.length === 1 ? " has" : "s have"} no owner`,
      severity: "medium",
      epistemicLayer: "fact",
      explanation:
        "High or Critical priority active issues without an assigned owner create coordination and accountability risk.",
      affectedIssueKeys: unassignedHigh.map((i) => i.key),
      evidence: unassignedHigh.slice(0, 6).map((i) =>
        issueEvidence(i, retrievedAt, `Priority ${i.priority} · Unassigned`)
      )
    });
  }

  const highFindings = findings.filter((f) => f.severity === "high").length;
  const mediumFindings = findings.filter((f) => f.severity === "medium").length;

  let overallRisk: RiskLevel = "low";
  let summary = `No high- or medium-severity rule triggers were found across ${activeIssues.length} active issue(s).`;

  if (highFindings > 0) {
    overallRisk = "high";
    summary = `${highFindings} high-severity and ${mediumFindings} medium-severity delivery signal(s) detected across ${activeIssues.length} active issue(s).`;
  } else if (mediumFindings > 0) {
    overallRisk = "medium";
    summary = `${mediumFindings} medium-severity delivery signal(s) detected across ${activeIssues.length} active issue(s).`;
  }

  return {
    overallRisk,
    summary,
    findings,
    highRiskIssueKeys
  };
}

export function evaluateSingleIssueRisk(issue: NormalizedIssue): {
  riskLevel: RiskLevel;
  reason: string;
} {
  if (issue.statusCategory === "Done") {
    return { riskLevel: "low", reason: "Issue is already in a Done status category." };
  }

  const triggers: string[] = [];
  let score = 0;

  if (issue.isBlocked) {
    triggers.push("currently blocked");
    score += 2;
  }
  if (issue.isOverdue) {
    triggers.push(`overdue (due ${issue.dueDate})`);
    score += 2;
  }
  const openDownstream = issue.links.filter(
    (l) => l.direction === "outward" && l.relationLabel.toLowerCase().includes("blocks") && l.linkedIssueStatusCategory !== "Done"
  );
  if (openDownstream.length > 0) {
    triggers.push(`blocks ${openDownstream.length} open downstream issue(s)`);
    score += 2;
  }
  if (issue.statusCategory === "In Progress" && issue.daysSinceUpdate >= 7) {
    triggers.push(`no Jira update in ${issue.daysSinceUpdate} days`);
    score += 1;
  }
  if (!issue.assignee && isHighOrCriticalPriority(issue.priority)) {
    triggers.push("high-priority with no assignee");
    score += 1;
  }

  if (score >= 3 || (score >= 2 && isHighOrCriticalPriority(issue.priority))) {
    return {
      riskLevel: "high",
      reason: `Triggered signals: ${triggers.join("; ")}.`
    };
  }
  if (score >= 1) {
    return {
      riskLevel: "medium",
      reason: `Triggered signals: ${triggers.join("; ")}.`
    };
  }
  return {
    riskLevel: "low",
    reason: "No blocker, overdue, stale-work, or unassigned critical-priority signals detected."
  };
}
