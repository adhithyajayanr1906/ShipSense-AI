import { AppError } from "./errors";

export interface ForgeRequestContext {
  accountId?: string;
  cloudId?: string;
  localId?: string;
  siteUrl?: string;
}

export function extractRequestContext(context: unknown): ForgeRequestContext {
  if (!context || typeof context !== "object") {
    return {};
  }
  const record = context as Record<string, unknown>;
  return {
    accountId: typeof record.accountId === "string" ? record.accountId : undefined,
    cloudId: typeof record.cloudId === "string" ? record.cloudId : undefined,
    localId: typeof record.localId === "string" ? record.localId : undefined,
    siteUrl: typeof record.siteUrl === "string" ? record.siteUrl : undefined
  };
}

export function assertAuthenticatedUser(ctx: ForgeRequestContext): string {
  if (!ctx.accountId) {
    throw new AppError(
      "UNAUTHENTICATED",
      "An authenticated Atlassian user context is required to perform this action.",
      { statusCode: 401 }
    );
  }
  return ctx.accountId;
}

export function mapHttpPermissionError(status: number, serviceName: string): AppError {
  if (status === 401) {
    return new AppError(
      "UNAUTHORIZED",
      `Authentication failed while accessing ${serviceName}. Verify your Forge session.`,
      { statusCode: 401 }
    );
  }
  if (status === 403) {
    return new AppError(
      "FORBIDDEN",
      `Access denied by ${serviceName}. Ensure the user has product permissions and the app scopes are granted.`,
      { statusCode: 403 }
    );
  }
  if (status === 404) {
    return new AppError(
      "NOT_FOUND",
      `Requested resource was not found in ${serviceName}, or you lack permission to view it.`,
      { statusCode: 404 }
    );
  }
  if (status === 429) {
    return new AppError(
      "RATE_LIMITED",
      `${serviceName} rate limit reached. Please retry after a short delay.`,
      { statusCode: 429 }
    );
  }
  return new AppError(
    "UPSTREAM_ERROR",
    `${serviceName} returned an unexpected error (HTTP ${status}).`,
    { statusCode: status }
  );
}
