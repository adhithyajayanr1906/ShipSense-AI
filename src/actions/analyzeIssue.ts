import { createRuntimeServices } from "../resolvers/runtime";
import { sanitizeErrorMessage } from "../utils/errors";
import { assertIssueKey } from "../utils/validation";

export async function analyzeIssueAction(payload: Record<string, unknown>, context?: unknown) {
  try {
    const issueKey = assertIssueKey(payload?.issueKey);
    const services = createRuntimeServices(context);
    const analysis = await services.intelligence.analyzeIssue(issueKey);
    return { ok: true, tool: "analyze-issue", data: analysis };
  } catch (err) {
    return { ok: false, tool: "analyze-issue", error: sanitizeErrorMessage(err) };
  }
}
