import { buildDependencyGraph } from "../engines/relationship.engine";
import { createRuntimeServices } from "../resolvers/runtime";
import { sanitizeErrorMessage } from "../utils/errors";
import { assertOptionalIssueKey, assertOptionalProjectKey } from "../utils/validation";

export async function explainDependenciesAction(payload: Record<string, unknown>, context?: unknown) {
  try {
    const issueKey = assertOptionalIssueKey(payload?.issueKey);
    const projectKey = assertOptionalProjectKey(payload?.projectKey) ?? (issueKey ? issueKey.split("-")[0] : undefined);
    const services = createRuntimeServices(context);
    const ctx = await services.context.collectProjectContext(projectKey);
    const graph = buildDependencyGraph({
      project: ctx.selectedProject,
      issues: ctx.issues,
      decisions: ctx.decisions,
      teamworkGraph: ctx.teamworkGraph,
      anchorIssueKey: issueKey,
      dataMode: ctx.selectedProject ? "live" : "unavailable"
    });

    return { ok: true, tool: "explain-dependencies", data: graph };
  } catch (err) {
    return { ok: false, tool: "explain-dependencies", error: sanitizeErrorMessage(err) };
  }
}
