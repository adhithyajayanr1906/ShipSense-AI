import { AppError } from "./errors";

const PROJECT_KEY_PATTERN = /^[A-Z][A-Z0-9_]{1,15}$/;
const ISSUE_KEY_PATTERN = /^[A-Z][A-Z0-9_]{1,15}-\d{1,7}$/;
const ACCOUNT_ID_PATTERN = /^[A-Za-z0-9:_-]{4,128}$/;

export function assertProjectKey(value: unknown): string {
  if (typeof value !== "string") {
    throw new AppError("INVALID_INPUT", "Project key must be a string.");
  }
  const normalized = value.trim().toUpperCase();
  if (!PROJECT_KEY_PATTERN.test(normalized)) {
    throw new AppError(
      "INVALID_PROJECT_KEY",
      "Project key format is invalid. Expected 2-16 uppercase letters, digits, or underscores starting with a letter."
    );
  }
  return normalized;
}

export function assertOptionalProjectKey(value: unknown): string | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }
  return assertProjectKey(value);
}

export function assertIssueKey(value: unknown): string {
  if (typeof value !== "string") {
    throw new AppError("INVALID_INPUT", "Issue key must be a string.");
  }
  const normalized = value.trim().toUpperCase();
  if (!ISSUE_KEY_PATTERN.test(normalized)) {
    throw new AppError(
      "INVALID_ISSUE_KEY",
      "Issue key format is invalid. Expected format like PAY-142."
    );
  }
  return normalized;
}

export function assertOptionalIssueKey(value: unknown): string | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }
  return assertIssueKey(value);
}

export function sanitizeSearchQuery(value: unknown, maxLength = 120): string {
  if (typeof value !== "string") {
    return "";
  }
  // Strip control characters and excessive whitespace
  return value
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

export function escapeCqlString(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

export function escapeJqlString(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

export function assertSafeCommentText(value: unknown, maxLength = 1500): string {
  if (typeof value !== "string") {
    throw new AppError("INVALID_INPUT", "Comment body must be a string.");
  }
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
  if (!cleaned) {
    throw new AppError("INVALID_INPUT", "Comment body cannot be empty.");
  }
  if (cleaned.length > maxLength) {
    throw new AppError("INVALID_INPUT", `Comment body exceeds maximum length of ${maxLength} characters.`);
  }
  return cleaned;
}

export function assertSafeAccountId(value: unknown): string | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }
  if (typeof value !== "string" || !ACCOUNT_ID_PATTERN.test(value.trim())) {
    throw new AppError("INVALID_ACCOUNT_ID", "Account identifier format is invalid.");
  }
  return value.trim();
}

export function assertSafePositiveInt(value: unknown, fallback: number, min: number, max: number): number {
  if (value === undefined || value === null) {
    return fallback;
  }
  const num = Number(value);
  if (!Number.isFinite(num) || !Number.isInteger(num)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, num));
}

export function isValidHttpUrl(value: unknown): value is string {
  if (typeof value !== "string") {
    return false;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
