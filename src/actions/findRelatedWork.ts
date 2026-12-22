import { createRuntimeServices } from "../resolvers/runtime";
import { sanitizeErrorMessage } from "../utils/errors";
import { assertOptionalIssueKey, assertOptionalProjectKey, escapeJqlString, sanitizeSearchQuery } from "../utils/validation";

export async function findRelatedWorkAction(payload: Record<string, unknown>, context?: unknown) {
  try {
    const issueKey = assertOptionalIssueKey(payload?.issueKey);
    const projectKey = assertOptionalProjectKey(payload?.projectKey);
    const query = sanitizeSearchQuery(payload?.query, 80);
    const services = createRuntimeServices(context);

    const searchTerm = query || issueKey || projectKey || "";
    const jqlClauses: string[] = [];
    if (projectKey) {
      jqlClauses.push(`project = "${escapeJqlString(projectKey)}"`);
    }
    if (issueKey) {
      jqlClauses.push(`(issue = "${escapeJqlString(issueKey)}" OR summary ~ "${escapeJqlString(issueKey)}")`);
    } else if (query) {
      jqlClauses.push(`text ~ "${escapeJqlString(query)}"`);
    }
    const jql = `${jqlClauses.length ? jqlClauses.join(" AND ") : "updated >= -30d"} ORDER BY updated DESC`;

    const [issuesRes, decisionsRes] = await Promise.allSettled([
      services.jira.searchIssuesByJql(jql, 20),
      services.confluence.searchDecisions(searchTerm, 10)
    ]);

    const limitations: string[] = [];
    const issues = issuesRes.status === "fulfilled" ? issuesRes.value : [];
    if (issuesRes.status === "rejected") {
      limitations.push(`Jira search unavailable: ${sanitizeErrorMessage(issuesRes.reason).message}`);
    }
    const decisions = decisionsRes.status === "fulfilled" ? decisionsRes.value : [];
    if (decisionsRes.status === "rejected") {
      limitations.push(`Confluence search unavailable: ${sanitizeErrorMessage(decisionsRes.reason).message}`);
    }

    return {
      ok: true,
      tool: "find-related-work",
      data: {
        query: searchTerm,
        issues,
        decisions,
        limitations,
        retrievedAt: new Date().toISOString()
      }
    };
  } catch (err) {
    return { ok: false, tool: "find-related-work", error: sanitizeErrorMessage(err) };
  }
}
