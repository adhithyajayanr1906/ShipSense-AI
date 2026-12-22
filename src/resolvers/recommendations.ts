import { AppError } from "../utils/errors";
import { assertAuthenticatedUser, extractRequestContext } from "../utils/permissions";
import { assertIssueKey, assertSafeCommentText, sanitizeSearchQuery } from "../utils/validation";
import { createRuntimeServices, wrapResolver } from "./runtime";

export async function executeRecommendationResolver(req: {
  payload?: Record<string, unknown>;
  context?: unknown;
}) {
  return wrapResolver(async () => {
    const reqCtx = extractRequestContext(req.context);
    const actorAccountId = assertAuthenticatedUser(reqCtx);
    const recommendationId = sanitizeSearchQuery(req.payload?.recommendationId, 120);
    const actionType = req.payload?.actionType;
    const confirmed = req.payload?.confirmed === true;

    if (!confirmed) {
      throw new AppError(
        "APPROVAL_REQUIRED",
        "Explicit user confirmation is required before executing a Jira write action.",
        { statusCode: 400 }
      );
    }

    if (!recommendationId) {
      throw new AppError("INVALID_INPUT", "Recommendation ID is required.");
    }

    const services = createRuntimeServices(req.context);

    if (actionType === "add_jira_comment") {
      const issueKey = assertIssueKey(req.payload?.issueKey);
      const commentBody = assertSafeCommentText(req.payload?.commentBody);
      const result = await services.jira.addComment(issueKey, commentBody);

      const entry = {
        id: `audit-${Date.now()}`,
        recommendationId,
        actionType: "add_jira_comment" as const,
        issueKey: result.issueKey,
        actorAccountId,
        status: "executed" as const,
        message: `Posted comment ${result.id} on ${result.issueKey}.`,
        timestamp: new Date().toISOString()
      };
      await services.storage.appendAuditLog(entry);
      return entry;
    }

    throw new AppError(
      "UNSUPPORTED_ACTION",
      "Only user-approved Jira comment actions are currently executable automatically."
    );
  });
}

export async function dismissRecommendationResolver(req: {
  payload?: Record<string, unknown>;
  context?: unknown;
}) {
  return wrapResolver(async () => {
    const reqCtx = extractRequestContext(req.context);
    const recommendationId = sanitizeSearchQuery(req.payload?.recommendationId, 120);
    if (!recommendationId) {
      throw new AppError("INVALID_INPUT", "Recommendation ID is required.");
    }
    const services = createRuntimeServices(req.context);
    await services.storage.markDismissed(recommendationId);
    const entry = {
      id: `audit-${Date.now()}`,
      recommendationId,
      actionType: "manual_review" as const,
      actorAccountId: reqCtx.accountId,
      status: "dismissed" as const,
      message: "Recommendation dismissed by user.",
      timestamp: new Date().toISOString()
    };
    await services.storage.appendAuditLog(entry);
    return entry;
  });
}

export async function getAuditLogResolver(req: { context?: unknown }) {
  return wrapResolver(async () => {
    const services = createRuntimeServices(req.context);
    return services.storage.getAuditLog();
  });
}
