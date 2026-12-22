import { buildDependencyGraph } from "../engines/relationship.engine";
import { assertOptionalIssueKey, assertOptionalProjectKey } from "../utils/validation";
import { createRuntimeServices, wrapResolver } from "./runtime";

export async function getDependenciesResolver(req: { payload?: Record<string, unknown>; context?: unknown }) {
  return wrapResolver(async () => {
    const projectKey = assertOptionalProjectKey(req.payload?.projectKey);
    const issueKey = assertOptionalIssueKey(req.payload?.issueKey);
    const services = createRuntimeServices(req.context);
    const ctx = await services.context.collectProjectContext(projectKey ?? (issueKey ? issueKey.split("-")[0] : undefined));

    return buildDependencyGraph({
      project: ctx.selectedProject,
      issues: ctx.issues,
      decisions: ctx.decisions,
      teamworkGraph: ctx.teamworkGraph,
      anchorIssueKey: issueKey,
      dataMode: ctx.selectedProject ? "live" : "unavailable"
    });
  });
}
