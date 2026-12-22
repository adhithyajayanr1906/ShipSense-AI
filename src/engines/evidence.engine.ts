import type { ConfluenceDecision, EvidenceRef, NormalizedIssue } from "../types";

export function issueEvidence(issue: NormalizedIssue, retrievedAt: string, excerpt?: string): EvidenceRef {
  return {
    sourceType: "jira_issue",
    sourceId: issue.key,
    title: `${issue.key}: ${issue.summary}`,
    sourceUrl: issue.url,
    retrievedAt,
    excerpt: excerpt ?? `${issue.status} · Priority ${issue.priority}${issue.assignee ? ` · ${issue.assignee.displayName}` : " · Unassigned"}`
  };
}

export function decisionEvidence(decision: ConfluenceDecision): EvidenceRef {
  return decision.evidence;
}

export function ruleEvidence(ruleId: string, title: string, retrievedAt: string, detail: string): EvidenceRef {
  return {
    sourceType: "system_rule",
    sourceId: ruleId,
    title,
    retrievedAt,
    excerpt: detail
  };
}

export function mergeEvidence(lists: EvidenceRef[][]): EvidenceRef[] {
  const seen = new Set<string>();
  const result: EvidenceRef[] = [];
  for (const list of lists) {
    for (const ref of list) {
      const key = `${ref.sourceType}:${ref.sourceId}`;
      if (!seen.has(key)) {
        seen.add(key);
        result.push(ref);
      }
    }
  }
  return result;
}
