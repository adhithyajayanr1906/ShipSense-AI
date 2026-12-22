import { createRuntimeServices } from "../resolvers/runtime";
import { sanitizeErrorMessage } from "../utils/errors";
import { assertProjectKey } from "../utils/validation";

export async function getDeliveryRisksAction(payload: Record<string, unknown>, context?: unknown) {
  try {
    const projectKey = assertProjectKey(payload?.projectKey);
    const services = createRuntimeServices(context);
    const snapshot = await services.intelligence.getProjectSnapshot(projectKey);

    return {
      ok: true,
      tool: "get-delivery-risks",
      data: {
        projectKey: snapshot.project?.key ?? projectKey,
        riskLevel: snapshot.riskLevel,
        riskSummary: snapshot.riskSummary,
        counts: snapshot.counts,
        findings: snapshot.findings,
        limitations: snapshot.limitations,
        analyzedAt: snapshot.generatedAt
      }
    };
  } catch (err) {
    return { ok: false, tool: "get-delivery-risks", error: sanitizeErrorMessage(err) };
  }
}
