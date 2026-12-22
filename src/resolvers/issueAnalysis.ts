import { assertIssueKey } from "../utils/validation";
import { createRuntimeServices, wrapResolver } from "./runtime";

export async function analyzeIssueResolver(req: { payload?: Record<string, unknown>; context?: unknown }) {
  return wrapResolver(async () => {
    const issueKey = assertIssueKey(req.payload?.issueKey);
    const services = createRuntimeServices(req.context);
    return services.intelligence.analyzeIssue(issueKey);
  });
}
