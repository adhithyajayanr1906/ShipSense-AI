import { assertOptionalProjectKey } from "../utils/validation";
import { createRuntimeServices, wrapResolver } from "./runtime";

export async function getDashboardResolver(req: { payload?: Record<string, unknown>; context?: unknown }) {
  return wrapResolver(async () => {
    const projectKey = assertOptionalProjectKey(req.payload?.projectKey);
    const services = createRuntimeServices(req.context);
    return services.intelligence.getProjectSnapshot(projectKey);
  });
}

export async function listProjectsResolver(req: { context?: unknown }) {
  return wrapResolver(async () => {
    const services = createRuntimeServices(req.context);
    return services.jira.getProjects(50);
  });
}
