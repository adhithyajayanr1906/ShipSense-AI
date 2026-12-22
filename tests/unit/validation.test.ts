import { describe, expect, it } from 'vitest';
import {
  assertIssueKey,
  assertProjectKey,
  assertSafeCommentText,
  escapeCqlString,
  escapeJqlString,
  sanitizeSearchQuery
} from '../../src/utils/validation';
import { sanitizeErrorMessage, AppError } from '../../src/utils/errors';

describe('validation utilities', () => {
  it('validates and normalizes Jira project keys', () => {
    expect(assertProjectKey('pay')).toBe('PAY');
    expect(assertProjectKey('  core_2 ')).toBe('CORE_2');
    expect(() => assertProjectKey('1BAD')).toThrow(AppError);
    expect(() => assertProjectKey('a')).toThrow(AppError);
    expect(() => assertProjectKey('PAY; DROP TABLE')).toThrow(AppError);
  });

  it('validates and normalizes Jira issue keys', () => {
    expect(assertIssueKey('pay-104')).toBe('PAY-104');
    expect(assertIssueKey('IDP_1-99')).toBe('IDP_1-99');
    expect(() => assertIssueKey('PAY')).toThrow(AppError);
    expect(() => assertIssueKey('PAY-abc')).toThrow(AppError);
  });

  it('sanitizes search queries and escapes JQL/CQL strings', () => {
    expect(sanitizeSearchQuery('  hello\n\tworld  ')).toBe('hello world');
    expect(escapeJqlString('foo "bar" \\ baz')).toBe('foo \\"bar\\" \\\\ baz');
    expect(escapeCqlString('test "adr"')).toBe('test \\"adr\\"');
  });

  it('validates comment text and rejects empty or oversized input', () => {
    expect(assertSafeCommentText('  Follow up on blocker  ')).toBe('Follow up on blocker');
    expect(() => assertSafeCommentText('   ')).toThrow(AppError);
    expect(() => assertSafeCommentText('a'.repeat(1600))).toThrow(AppError);
  });

  it('redacts Bearer tokens from sanitized error messages', () => {
    const cleaned = sanitizeErrorMessage(new Error('Failed with Bearer secret-token-123'));
    expect(cleaned.message).toContain('[REDACTED]');
    expect(cleaned.message).not.toContain('secret-token-123');
  });
});
