import { describe, expect, it, vi } from 'vitest';
import { JiraService, normalizeRawIssue } from '../../src/services/jira.service';
import { ConfluenceService, classifyDecisionType, extractIssueKeys } from '../../src/services/confluence.service';
import { TeamworkGraphService } from '../../src/services/teamworkGraph.service';
import { readCache } from '../../src/utils/cache';

describe('Atlassian integration services', () => {
  it('normalizes Jira ADF description, links, and overdue/blocked state', () => {
    const raw = {
      id: '1001',
      key: 'PAY-42',
      fields: {
        project: { key: 'PAY' },
        summary: 'Settle retries safely',
        description: {
          type: 'doc',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Requires idempotency key' }] }]
        },
        status: { name: 'Blocked', statusCategory: { name: 'To Do' } },
        issuetype: { name: 'Story' },
        priority: { name: 'High' },
        duedate: '2026-12-01',
        created: '2026-11-20T00:00:00Z',
        updated: '2026-12-10T00:00:00Z',
        issuelinks: [
          {
            id: 'link-1',
            type: { name: 'Blocks', inward: 'is blocked by', outward: 'blocks' },
            inwardIssue: {
              key: 'PAY-10',
              fields: { summary: 'Upstream migration', status: { name: 'In Progress', statusCategory: { name: 'In Progress' } } }
            }
          }
        ]
      }
    };

    const normalized = normalizeRawIssue(raw, 'https://demo.atlassian.net', Date.parse('2026-12-22T00:00:00Z'));
    expect(normalized.description).toBe('Requires idempotency key');
    expect(normalized.isBlocked).toBe(true);
    expect(normalized.isOverdue).toBe(true);
    expect(normalized.url).toBe('https://demo.atlassian.net/browse/PAY-42');
    expect(normalized.links[0].linkedIssueKey).toBe('PAY-10');
  });

  it('paginates Jira POST /rest/api/3/search/jql using nextPageToken', async () => {
    readCache.clear();
    const request = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            issues: [{ id: '1', key: 'PAY-1', fields: { summary: 'First', status: { name: 'To Do', statusCategory: { name: 'To Do' } } } }],
            nextPageToken: 'tok-2',
            isLast: false
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            issues: [{ id: '2', key: 'PAY-2', fields: { summary: 'Second', status: { name: 'Done', statusCategory: { name: 'Done' } } } }],
            isLast: true
          }),
          { status: 200 }
        )
      );

    const jira = new JiraService({ request }, 'https://demo.atlassian.net');
    const results = await jira.getProjectIssues('PAY', 50);
    expect(results.map((r) => r.key)).toEqual(['PAY-1', 'PAY-2']);
    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.calls[0][0]).toBe('/rest/api/3/search/jql');
  });

  it('maps Jira 403 permission errors cleanly', async () => {
    readCache.clear();
    const request = vi.fn().mockResolvedValueOnce(new Response('Forbidden', { status: 403 }));
    const jira = new JiraService({ request });
    await expect(jira.getProjects()).rejects.toMatchObject({ code: 'FORBIDDEN', statusCode: 403 });
  });

  it('extracts issue keys and classifies Confluence decision types', async () => {
    readCache.clear();
    expect(extractIssueKeys('Covers PAY-104 and IDP-41 plus PAY-104')).toEqual(['PAY-104', 'IDP-41']);
    expect(classifyDecisionType('ADR-042: Storage Choice', ['architecture'])).toBe('adr');
    expect(classifyDecisionType('Postmortem: API Outage', [])).toBe('postmortem');

    const request = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          results: [
            {
              excerpt: '<p>Decision for <b>PAY-104</b></p>',
              content: {
                id: '555',
                title: 'ADR-042: Settlement Storage',
                status: 'current',
                space: { key: 'ENG' },
                version: { number: 3, when: '2026-12-12T00:00:00Z', by: { displayName: 'Architect' } },
                metadata: { labels: { results: [{ name: 'adr' }] } },
                _links: { webui: '/spaces/ENG/pages/555' }
              }
            }
          ]
        }),
        { status: 200 }
      )
    );
    const confluence = new ConfluenceService({ request }, 'https://demo.atlassian.net');
    const docs = await confluence.searchDecisions('PAY-104');
    expect(docs).toHaveLength(1);
    expect(docs[0].relatedIssueKeys).toContain('PAY-104');
    expect(docs[0].excerpt).toBe('Decision for PAY-104');
    expect(docs[0].url).toBe('https://demo.atlassian.net/wiki/spaces/ENG/pages/555');
  });

  it('handles Teamwork Graph restricted (403) and connected responses honestly', async () => {
    const restrictedSvc = new TeamworkGraphService({
      requestTeamworkGraph: vi.fn().mockResolvedValueOnce(new Response('Denied', { status: 403 }))
    });
    const restricted = await restrictedSvc.fetchContextRelationships();
    expect(restricted.status).toBe('restricted');
    expect(restricted.relationships).toHaveLength(0);

    const connectedSvc = new TeamworkGraphService({
      requestTeamworkGraph: vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              atlassianUserAssignedJiraWorkItems: {
                edges: [{ node: { id: 'ari:jira:1', title: 'PAY-104', url: 'https://demo.atlassian.net/browse/PAY-104' } }]
              }
            }
          }),
          { status: 200 }
        )
      )
    });
    const connected = await connectedSvc.fetchContextRelationships();
    expect(connected.status).toBe('connected');
    expect(connected.nodes).toHaveLength(1);
  });
});
