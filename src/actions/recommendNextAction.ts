import { createRuntimeServices } from "../resolvers/runtime";
import { sanitizeErrorMessage } from "../utils/errors";
import { assertOptionalIssueKey, assertProjectKey } from "../utils/validation";

export async function recommendNextAction(payload: Record<string, unknown>, context?: unknown) {
  try {
    const projectKey = assertProjectKey(payload?.projectKey);
    const issueKey = assertOptionalIssueKey(payload?.issueKey);
    const services = createRuntimeServices(context);

    if (issueKey) {
      const analysis = await services.intelligence.analyzeIssue(issueKey);
      return {
        ok: true,
        tool: "recommend-next-action",
        data: {
          projectKey,
          issueKey,
          recommendations: analysis.recommendations,
          limitations: analysis.limitations,
          readOnlyNotice: "Recommendations do not execute mutations automatically. Approval is required in the ShipSense Action Center."
        }
      };
    }

    const snapshot = await services.intelligence.getProjectSnapshot(projectKey);
    return {
      ok: true,
      tool: "recommend-next-action",
      data: {
        projectKey,
        recommendations: snapshot.recommendations,
        limitations: snapshot.limitations,
        readOnlyNotice: "Recommendations do not execute mutations automatically. Approval is required in the ShipSense Action Center."
      }
    };
  } catch (err) {
    return { ok: false, tool: "recommend-next-action", error: sanitizeErrorMessage(err) };
  }
}
