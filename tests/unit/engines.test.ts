import { describe, expect, it } from 'vitest';
import { evaluateProjectRisks, evaluateSingleIssueRisk } from '../../src/engines/risk.engine';
import { buildDependencyGraph } from '../../src/engines/relationship.engine';
import { generateRecommendations } from '../../src/engines/recommendation.engine';
import type { ConfluenceDecision, NormalizedIssue } from '../../src/types';

function makeIssue(overrides: Partial<NormalizedIssue> & { key: string }): NormalizedIssue {
  return {
    id: overrides.key,
    projectKey: overrides.key.split('-')[0],
    summary: `Summary for ${overrides.key}`,
    status: 'In Progress',
    statusCategory: 'In Progress',
    issueType: 'Task',
    priority: 'Medium',
    labels: [],
    components: [],
    created: '2026-12-01T00:00:00Z',
    updated: '2026-12-21T00:00:00Z',
    links: [],
    commentCount: 0,
    flagged: false,
    isBlocked: false,
    isOverdue: false,
    daysSinceUpdate: 1,
    daysOpen: 21,
    ...overrides
  };
}

describe('intelligence engines', () => {
  it('returns unknown risk level when no issues are available', () => {
    const result = evaluateProjectRisks([]);
    expect(result.overallRisk).toBe('unknown');
    expect(result.findings).toHaveLength(0);
    expect(result.summary.toLowerCase()).toContain('insufficient evidence');
  });

  it('detects blocked, overdue, stale, unassigned critical, and downstream impact rules', () => {
    const root = makeIssue({
      key: 'PAY-1',
      priority: 'Critical',
      isOverdue: true,
      dueDate: '2026-12-10',
      daysSinceUpdate: 12,
      links: [
        {
          id: 'l1',
          type: 'Blocks',
          direction: 'outward',
          relationLabel: 'blocks',
          linkedIssueKey: 'PAY-2',
          linkedIssueSummary: 'Downstream task',
          linkedIssueStatus: 'Blocked',
          linkedIssueStatusCategory: 'To Do',
          isBlocker: true
        }
      ]
    });
    const blocked = makeIssue({
      key: 'PAY-2',
      status: 'Blocked',
      statusCategory: 'To Do',
      priority: 'High',
      isBlocked: true,
      assignee: undefined
    });

    const evalResult = evaluateProjectRisks([root, blocked]);
    expect(evalResult.overallRisk).toBe('high');
    expect(evalResult.findings.some((f) => f.ruleId === 'RULE_BLOCKED_ACTIVE')).toBe(true);
    expect(evalResult.findings.some((f) => f.ruleId === 'RULE_OVERDUE_WORK')).toBe(true);
    expect(evalResult.findings.some((f) => f.ruleId === 'RULE_DOWNSTREAM_BLAST_RADIUS')).toBe(true);
    expect(evalResult.findings.some((f) => f.ruleId === 'RULE_STALE_ACTIVE_WORK')).toBe(true);
    expect(evalResult.findings.some((f) => f.ruleId === 'RULE_UNASSIGNED_HIGH_PRIORITY')).toBe(true);
  });

  it('evaluates single issue risk deterministically', () => {
    const done = makeIssue({ key: 'PAY-9', statusCategory: 'Done', status: 'Done', isBlocked: false });
    expect(evaluateSingleIssueRisk(done).riskLevel).toBe('low');

    const hot = makeIssue({ key: 'PAY-10', priority: 'Critical', isBlocked: true, isOverdue: true, dueDate: '2026-12-01' });
    expect(evaluateSingleIssueRisk(hot).riskLevel).toBe('high');
  });

  it('builds dependency graph only from verified links and explicit Confluence issue mentions', () => {
    const issueA = makeIssue({
      key: 'PAY-10',
      links: [
        {
          id: 'l-10-11',
          type: 'Blocks',
          direction: 'outward',
          relationLabel: 'blocks',
          linkedIssueKey: 'PAY-11',
          linkedIssueSummary: 'Webhook cutover',
          linkedIssueStatus: 'Blocked',
          linkedIssueStatusCategory: 'To Do',
          isBlocker: true
        }
      ]
    });
    const issueB = makeIssue({ key: 'PAY-11', isBlocked: true, status: 'Blocked', statusCategory: 'To Do' });
    const docLinked: ConfluenceDecision = {
      id: 'd1',
      title: 'ADR-1: Idempotency Keys',
      excerpt: 'Covers PAY-10',
      labels: ['adr'],
      decisionType: 'adr',
      relatedIssueKeys: ['PAY-10'],
      evidence: { sourceType: 'confluence_page', sourceId: 'd1', title: 'ADR-1: Idempotency Keys', retrievedAt: '2026-12-22T00:00:00Z' }
    };
    const docUnrelated: ConfluenceDecision = {
      id: 'd2',
      title: 'Unrelated HR Policy',
      excerpt: 'No issue keys',
      labels: [],
      decisionType: 'documentation',
      relatedIssueKeys: [],
      evidence: { sourceType: 'confluence_page', sourceId: 'd2', title: 'Unrelated HR Policy', retrievedAt: '2026-12-22T00:00:00Z' }
    };

    const graph = buildDependencyGraph({
      project: { id: 'p1', key: 'PAY', name: 'Payments', projectTypeKey: 'software' },
      issues: [issueA, issueB],
      decisions: [docLinked, docUnrelated],
      dataMode: 'live'
    });

    expect(graph.nodes.some((n) => n.id === 'doc:d1')).toBe(true);
    expect(graph.nodes.some((n) => n.id === 'doc:d2')).toBe(false);
    expect(graph.edges.some((e) => e.source === 'issue:PAY-10' && e.target === 'issue:PAY-11' && e.isBlocking)).toBe(true);

    const recs = generateRecommendations([issueA, issueB], [docLinked], evaluateProjectRisks([issueA, issueB]).findings);
    expect(recs.length).toBeGreaterThan(0);
    expect(recs[0].requiresApproval).toBe(true);
    expect(recs[0].evidence.length).toBeGreaterThan(0);
  });
});
