import { describe, expect, it } from 'vitest';
import { executeRecommendationResolver } from '../../src/resolvers/recommendations';
import { getMcpCatalogResolver } from '../../src/resolvers/agent';

describe('resolver security and contract enforcement', () => {
  it('blocks execution without explicit authenticated user context', async () => {
    const res = await executeRecommendationResolver({
      payload: {
        recommendationId: 'rec-1',
        actionType: 'add_jira_comment',
        issueKey: 'PAY-104',
        commentBody: 'Test',
        confirmed: true
      },
      context: {}
    });
    expect(res.ok).toBe(false);
    expect(res.error?.code).toBe('UNAUTHENTICATED');
  });

  it('blocks execution when explicit confirmation flag is false', async () => {
    const res = await executeRecommendationResolver({
      payload: {
        recommendationId: 'rec-1',
        actionType: 'add_jira_comment',
        issueKey: 'PAY-104',
        commentBody: 'Test',
        confirmed: false
      },
      context: { accountId: '557058:test-user' }
    });
    expect(res.ok).toBe(false);
    expect(res.error?.code).toBe('APPROVAL_REQUIRED');
  });

  it('returns strictly read-only MCP tool catalog', async () => {
    const res = await getMcpCatalogResolver();
    expect(res.ok).toBe(true);
    expect(res.data).toHaveLength(5);
    expect(res.data?.every((t) => t.actionVerb === 'GET')).toBe(true);
  });
});
