import type {
  AgentQueryResponse,
  ConfluenceDecision,
  GraphEdge,
  GraphNode,
  McpToolSpec,
  NormalizedIssue,
  ProjectIntelligenceSnapshot,
  ProjectSummary
} from '../types';

/**
 * Sample workspace fixture used ONLY when running outside Atlassian Forge
 * or when a user explicitly opens the clearly-labeled Sandbox Preview mode.
 * Never presented as live connected Atlassian data.
 */
export const DEMO_PROJECTS: ProjectSummary[] = [
  {
    id: 'demo-proj-pay',
    key: 'PAY',
    name: 'Payments Core Platform (Sample)',
    projectTypeKey: 'software',
    leadName: 'Sample Engineering Lead'
  },
  {
    id: 'demo-proj-idp',
    key: 'IDP',
    name: 'Identity & SSO Service (Sample)',
    projectTypeKey: 'software',
    leadName: 'Sample Security Lead'
  }
];

export const DEMO_MCP_TOOLS: McpToolSpec[] = [
  {
    key: 'analyze-issue',
    name: 'Analyze Issue Context',
    description:
      'Analyzes a single Jira issue with links, blockers, overdue status, related Confluence decisions, and Teamwork Graph context.',
    actionVerb: 'GET',
    requiresApproval: false,
    inputs: [
      { name: 'issueKey', title: 'Issue Key', type: 'string', required: true, description: 'Jira issue key such as PAY-142.' }
    ],
    exampleOutput: '{ "issueKey": "PAY-142", "riskLevel": "high", "findings": [...], "limitations": [...] }',
    requiredScopes: ['read:jira-work', 'search:confluence']
  },
  {
    key: 'find-related-work',
    name: 'Find Related Work',
    description:
      'Finds Jira issues, blockers, dependent work items, and matching Confluence pages related to an issue or search query.',
    actionVerb: 'GET',
    requiresApproval: false,
    inputs: [
      { name: 'issueKey', title: 'Issue Key', type: 'string', required: false, description: 'Optional anchor Jira issue key.' },
      { name: 'query', title: 'Search Query', type: 'string', required: false, description: 'Optional keyword or topic.' },
      { name: 'projectKey', title: 'Project Key', type: 'string', required: false, description: 'Optional Jira project key.' }
    ],
    exampleOutput: '{ "issues": [...], "decisions": [...], "limitations": [...] }',
    requiredScopes: ['read:jira-work', 'search:confluence']
  },
  {
    key: 'explain-dependencies',
    name: 'Explain Dependencies',
    description:
      'Traverses verified upstream blockers and downstream impacted issues, returning graph nodes, edges, and evidence.',
    actionVerb: 'GET',
    requiresApproval: false,
    inputs: [
      { name: 'issueKey', title: 'Issue Key', type: 'string', required: false, description: 'Optional anchor Jira issue key.' },
      { name: 'projectKey', title: 'Project Key', type: 'string', required: false, description: 'Optional Jira project key.' }
    ],
    exampleOutput: '{ "nodes": [...], "edges": [...], "limitations": [...] }',
    requiredScopes: ['read:jira-work', 'read:graph:issue:jira']
  },
  {
    key: 'get-delivery-risks',
    name: 'Get Delivery Risks',
    description:
      'Evaluates a Jira project using transparent deterministic risk rules (blocked, overdue, downstream blast radius, stale work).',
    actionVerb: 'GET',
    requiresApproval: false,
    inputs: [
      { name: 'projectKey', title: 'Project Key', type: 'string', required: true, description: 'Jira project key to evaluate.' }
    ],
    exampleOutput: '{ "riskLevel": "high", "findings": [...], "counts": {...} }',
    requiredScopes: ['read:jira-work']
  },
  {
    key: 'recommend-next-action',
    name: 'Recommend Next Actions',
    description:
      'Generates prioritized, evidence-backed next-action recommendations without executing any mutations.',
    actionVerb: 'GET',
    requiresApproval: false,
    inputs: [
      { name: 'projectKey', title: 'Project Key', type: 'string', required: true, description: 'Jira project key.' },
      { name: 'issueKey', title: 'Issue Key', type: 'string', required: false, description: 'Optional Jira issue key.' }
    ],
    exampleOutput: '{ "recommendations": [{ "title": "...", "requiresApproval": true, "evidence": [...] }] }',
    requiredScopes: ['read:jira-work', 'search:confluence']
  }
];

function createSampleIssues(projectKey: string, now: string): NormalizedIssue[] {
  if (projectKey === 'IDP') {
    return [
      {
        id: 'idp-1',
        key: 'IDP-41',
        projectKey: 'IDP',
        summary: 'Migrate SAML assertion validator to Node 22 crypto module',
        status: 'In Progress',
        statusCategory: 'In Progress',
        issueType: 'Task',
        priority: 'High',
        assignee: { accountId: 'sample-maya', displayName: 'Maya Nair (Sample)' },
        labels: ['security', 'migration'],
        components: ['sso'],
        created: '2026-12-01T10:00:00Z',
        updated: '2026-12-10T10:00:00Z',
        dueDate: '2026-12-18',
        links: [
          {
            id: 'l-idp-1',
            type: 'Blocks',
            direction: 'outward',
            relationLabel: 'blocks',
            linkedIssueKey: 'IDP-48',
            linkedIssueSummary: 'Enable enterprise SCIM provisioning rollout',
            linkedIssueStatus: 'Blocked',
            linkedIssueStatusCategory: 'To Do',
            linkedIssuePriority: 'High',
            isBlocker: true
          }
        ],
        commentCount: 4,
        flagged: false,
        isBlocked: false,
        isOverdue: true,
        daysSinceUpdate: 12,
        daysOpen: 21
      },
      {
        id: 'idp-2',
        key: 'IDP-48',
        projectKey: 'IDP',
        summary: 'Enable enterprise SCIM provisioning rollout',
        status: 'Blocked',
        statusCategory: 'To Do',
        issueType: 'Story',
        priority: 'High',
        assignee: { accountId: 'sample-arjun', displayName: 'Arjun Menon (Sample)' },
        labels: ['blocked', 'enterprise'],
        components: ['scim'],
        created: '2026-12-05T09:00:00Z',
        updated: now,
        dueDate: '2026-12-26',
        links: [
          {
            id: 'l-idp-2',
            type: 'Blocks',
            direction: 'inward',
            relationLabel: 'is blocked by',
            linkedIssueKey: 'IDP-41',
            linkedIssueSummary: 'Migrate SAML assertion validator to Node 22 crypto module',
            linkedIssueStatus: 'In Progress',
            linkedIssueStatusCategory: 'In Progress',
            linkedIssuePriority: 'High',
            isBlocker: true
          }
        ],
        commentCount: 2,
        flagged: true,
        isBlocked: true,
        isOverdue: false,
        daysSinceUpdate: 0,
        daysOpen: 17
      },
      {
        id: 'idp-3',
        key: 'IDP-52',
        projectKey: 'IDP',
        summary: 'Publish OAuth token rotation audit checklist',
        status: 'Done',
        statusCategory: 'Done',
        issueType: 'Task',
        priority: 'Medium',
        assignee: { accountId: 'sample-elena', displayName: 'Elena Park (Sample)' },
        labels: ['compliance'],
        components: ['audit'],
        created: '2026-11-28T09:00:00Z',
        updated: '2026-12-14T16:00:00Z',
        resolvedAt: '2026-12-14T16:00:00Z',
        links: [],
        commentCount: 3,
        flagged: false,
        isBlocked: false,
        isOverdue: false,
        daysSinceUpdate: 8,
        daysOpen: 24
      }
    ];
  }

  return [
    {
      id: 'pay-1',
      key: 'PAY-104',
      projectKey: 'PAY',
      summary: 'Idempotency key storage migration for retry-safe settlement',
      status: 'In Progress',
      statusCategory: 'In Progress',
      issueType: 'Story',
      priority: 'Critical',
      assignee: { accountId: 'sample-maya', displayName: 'Maya Nair (Sample)' },
      labels: ['payments', 'architecture'],
      components: ['ledger'],
      created: '2026-11-29T08:00:00Z',
      updated: '2026-12-11T14:00:00Z',
      dueDate: '2026-12-19',
      links: [
        {
          id: 'l-104-112',
          type: 'Blocks',
          direction: 'outward',
          relationLabel: 'blocks',
          linkedIssueKey: 'PAY-112',
          linkedIssueSummary: 'Webhook replay engine cutover for EU merchants',
          linkedIssueStatus: 'Blocked',
          linkedIssueStatusCategory: 'To Do',
          linkedIssuePriority: 'High',
          isBlocker: true
        },
        {
          id: 'l-104-119',
          type: 'Blocks',
          direction: 'outward',
          relationLabel: 'blocks',
          linkedIssueKey: 'PAY-119',
          linkedIssueSummary: 'Load test multi-region failover under peak checkout traffic',
          linkedIssueStatus: 'To Do',
          linkedIssueStatusCategory: 'To Do',
          linkedIssuePriority: 'High',
          isBlocker: true
        }
      ],
      commentCount: 9,
      flagged: false,
      isBlocked: false,
      isOverdue: true,
      daysSinceUpdate: 11,
      daysOpen: 23
    },
    {
      id: 'pay-2',
      key: 'PAY-112',
      projectKey: 'PAY',
      summary: 'Webhook replay engine cutover for EU merchants',
      status: 'Blocked',
      statusCategory: 'To Do',
      issueType: 'Task',
      priority: 'High',
      assignee: { accountId: 'sample-arjun', displayName: 'Arjun Menon (Sample)' },
      labels: ['blocked', 'eu'],
      components: ['webhooks'],
      created: '2026-12-03T09:00:00Z',
      updated: '2026-12-21T10:00:00Z',
      dueDate: '2026-12-24',
      links: [
        {
          id: 'l-112-104',
          type: 'Blocks',
          direction: 'inward',
          relationLabel: 'is blocked by',
          linkedIssueKey: 'PAY-104',
          linkedIssueSummary: 'Idempotency key storage migration for retry-safe settlement',
          linkedIssueStatus: 'In Progress',
          linkedIssueStatusCategory: 'In Progress',
          linkedIssuePriority: 'Critical',
          isBlocker: true
        }
      ],
      commentCount: 5,
      flagged: true,
      isBlocked: true,
      isOverdue: false,
      daysSinceUpdate: 1,
      daysOpen: 19
    },
    {
      id: 'pay-3',
      key: 'PAY-119',
      projectKey: 'PAY',
      summary: 'Load test multi-region failover under peak checkout traffic',
      status: 'To Do',
      statusCategory: 'To Do',
      issueType: 'Task',
      priority: 'High',
      labels: ['perf', 'reliability'],
      components: ['infra'],
      created: '2026-12-08T10:00:00Z',
      updated: '2026-12-19T10:00:00Z',
      dueDate: '2026-12-28',
      links: [
        {
          id: 'l-119-104',
          type: 'Blocks',
          direction: 'inward',
          relationLabel: 'is blocked by',
          linkedIssueKey: 'PAY-104',
          linkedIssueSummary: 'Idempotency key storage migration for retry-safe settlement',
          linkedIssueStatus: 'In Progress',
          linkedIssueStatusCategory: 'In Progress',
          linkedIssuePriority: 'Critical',
          isBlocker: true
        }
      ],
      commentCount: 2,
      flagged: false,
      isBlocked: true,
      isOverdue: false,
      daysSinceUpdate: 3,
      daysOpen: 14
    },
    {
      id: 'pay-4',
      key: 'PAY-125',
      projectKey: 'PAY',
      summary: 'Surface decline reason codes in merchant telemetry panel',
      status: 'In Progress',
      statusCategory: 'In Progress',
      issueType: 'Story',
      priority: 'Medium',
      assignee: { accountId: 'sample-elena', displayName: 'Elena Park (Sample)' },
      labels: ['observability'],
      components: ['dashboard'],
      created: '2026-12-12T08:00:00Z',
      updated: '2026-12-21T16:00:00Z',
      dueDate: '2026-12-30',
      links: [],
      commentCount: 4,
      flagged: false,
      isBlocked: false,
      isOverdue: false,
      daysSinceUpdate: 1,
      daysOpen: 10
    },
    {
      id: 'pay-5',
      key: 'PAY-098',
      projectKey: 'PAY',
      summary: 'Complete PCI-DSS token vault schema review',
      status: 'Done',
      statusCategory: 'Done',
      issueType: 'Task',
      priority: 'High',
      assignee: { accountId: 'sample-elena', displayName: 'Elena Park (Sample)' },
      labels: ['security', 'compliance'],
      components: ['vault'],
      created: '2026-11-20T09:00:00Z',
      updated: '2026-12-10T17:00:00Z',
      resolvedAt: '2026-12-10T17:00:00Z',
      links: [],
      commentCount: 7,
      flagged: false,
      isBlocked: false,
      isOverdue: false,
      daysSinceUpdate: 12,
      daysOpen: 32
    },
    {
      id: 'pay-6',
      key: 'PAY-099',
      projectKey: 'PAY',
      summary: 'Automate settlement reconciliation alerts in Jira',
      status: 'Done',
      statusCategory: 'Done',
      issueType: 'Task',
      priority: 'Medium',
      assignee: { accountId: 'sample-arjun', displayName: 'Arjun Menon (Sample)' },
      labels: ['automation'],
      components: ['ledger'],
      created: '2026-11-22T09:00:00Z',
      updated: '2026-12-13T12:00:00Z',
      resolvedAt: '2026-12-13T12:00:00Z',
      links: [],
      commentCount: 3,
      flagged: false,
      isBlocked: false,
      isOverdue: false,
      daysSinceUpdate: 9,
      daysOpen: 30
    }
  ];
}

function createSampleDecisions(projectKey: string, now: string): ConfluenceDecision[] {
  if (projectKey === 'IDP') {
    return [
      {
        id: 'doc-idp-1',
        title: 'ADR-019: Node 22 WebCrypto Adoption for SAML Assertions',
        spaceKey: 'SEC',
        excerpt: 'Documents migration constraints and regression test matrix required for IDP-41 before enabling SCIM rollout (IDP-48).',
        status: 'current',
        version: 3,
        lastModified: '2026-12-09T11:30:00Z',
        authorName: 'Sample Security Architect',
        labels: ['adr', 'security'],
        decisionType: 'adr',
        relatedIssueKeys: ['IDP-41', 'IDP-48'],
        evidence: {
          sourceType: 'confluence_page',
          sourceId: 'doc-idp-1',
          title: 'ADR-019: Node 22 WebCrypto Adoption for SAML Assertions',
          retrievedAt: now,
          excerpt: 'Sample Confluence ADR referenced in sandbox preview.'
        }
      }
    ];
  }

  return [
    {
      id: 'doc-pay-1',
      title: 'ADR-042: Exactly-Once Settlement Idempotency Storage',
      spaceKey: 'ENG',
      excerpt: 'Defines TTL retention, dual-write cutover criteria, and rollback triggers for PAY-104 and webhook replay dependency PAY-112.',
      status: 'current',
      version: 5,
      lastModified: '2026-12-12T15:00:00Z',
      authorName: 'Sample Principal Architect',
      labels: ['adr', 'payments', 'idempotency'],
      decisionType: 'adr',
      relatedIssueKeys: ['PAY-104', 'PAY-112'],
      evidence: {
        sourceType: 'confluence_page',
        sourceId: 'doc-pay-1',
        title: 'ADR-042: Exactly-Once Settlement Idempotency Storage',
        retrievedAt: now,
        excerpt: 'Dual-write validation must pass before PAY-112 cutover.'
      }
    },
    {
      id: 'doc-pay-2',
      title: 'RFC-18: Peak Checkout Multi-Region Failover Plan',
      spaceKey: 'SRE',
      excerpt: 'Specifies target load profile and chaos-testing checklist tied to PAY-119 once PAY-104 ledger migration lands.',
      status: 'current',
      version: 2,
      lastModified: '2026-12-16T09:15:00Z',
      authorName: 'Sample SRE Lead',
      labels: ['spec', 'failover'],
      decisionType: 'spec',
      relatedIssueKeys: ['PAY-119', 'PAY-104'],
      evidence: {
        sourceType: 'confluence_page',
        sourceId: 'doc-pay-2',
        title: 'RFC-18: Peak Checkout Multi-Region Failover Plan',
        retrievedAt: now,
        excerpt: 'Failover soak testing depends on new idempotency storage.'
      }
    },
    {
      id: 'doc-pay-3',
      title: 'Postmortem: Q3 Duplicate Webhook Delivery Incident',
      spaceKey: 'OPS',
      excerpt: 'Root-cause review motivating strict idempotency guarantees and replay safeguards in PAY-112.',
      status: 'current',
      version: 4,
      lastModified: '2026-10-08T18:00:00Z',
      authorName: 'Sample Incident Commander',
      labels: ['postmortem', 'incident'],
      decisionType: 'postmortem',
      relatedIssueKeys: ['PAY-112'],
      evidence: {
        sourceType: 'confluence_page',
        sourceId: 'doc-pay-3',
        title: 'Postmortem: Q3 Duplicate Webhook Delivery Incident',
        retrievedAt: now,
        excerpt: 'Duplicate retries caused merchant reconciliation drift.'
      }
    }
  ];
}

export function buildDemoSnapshot(requestedProjectKey?: string): ProjectIntelligenceSnapshot {
  const now = new Date().toISOString();
  const project =
    DEMO_PROJECTS.find((p) => p.key === requestedProjectKey) ?? DEMO_PROJECTS[0];
  const issues = createSampleIssues(project.key, now);
  const decisions = createSampleDecisions(project.key, now);

  const nodes: GraphNode[] = [
    {
      id: `project:${project.key}`,
      label: project.name.replace(' (Sample)', ''),
      subtitle: project.key,
      nodeType: 'project',
      metadata: { sample: true }
    }
  ];
  const edges: GraphEdge[] = [];

  for (const issue of issues) {
    nodes.push({
      id: `issue:${issue.key}`,
      label: issue.key,
      subtitle: issue.summary,
      nodeType: issue.isBlocked ? 'blocker' : 'issue',
      status: issue.status,
      priority: issue.priority,
      riskLevel: issue.isBlocked || issue.isOverdue ? 'high' : 'low',
      metadata: {
        assignee: issue.assignee?.displayName ?? 'Unassigned',
        issueType: issue.issueType,
        isBlocked: issue.isBlocked,
        isOverdue: issue.isOverdue,
        daysSinceUpdate: issue.daysSinceUpdate
      }
    });
    edges.push({
      id: `proj-${issue.key}`,
      source: `project:${project.key}`,
      target: `issue:${issue.key}`,
      label: 'contains',
      relation: 'belongs_to',
      explanation: `Sample issue ${issue.key} belongs to project ${project.key}.`,
      origin: 'jira_field',
      isBlocking: false,
      evidence: [
        {
          sourceType: 'jira_issue',
          sourceId: issue.key,
          title: `${issue.key}: ${issue.summary}`,
          retrievedAt: now
        }
      ]
    });

    if (issue.assignee) {
      const pid = `person:${issue.assignee.accountId}`;
      if (!nodes.some((n) => n.id === pid)) {
        nodes.push({
          id: pid,
          label: issue.assignee.displayName,
          subtitle: 'Assignee',
          nodeType: 'person',
          metadata: { accountId: issue.assignee.accountId }
        });
      }
      edges.push({
        id: `assign-${issue.key}`,
        source: pid,
        target: `issue:${issue.key}`,
        label: 'assigned',
        relation: 'assigned_to',
        explanation: `${issue.assignee.displayName} owns ${issue.key} in the sample dataset.`,
        origin: 'jira_field',
        isBlocking: false,
        evidence: [
          { sourceType: 'jira_issue', sourceId: issue.key, title: issue.key, retrievedAt: now }
        ]
      });
    }

    for (const link of issue.links) {
      if (link.direction === 'outward' && link.isBlocker) {
        edges.push({
          id: `block-${issue.key}-${link.linkedIssueKey}`,
          source: `issue:${issue.key}`,
          target: `issue:${link.linkedIssueKey}`,
          label: 'blocks',
          relation: 'blocks',
          explanation: `Verified Jira link pattern: ${issue.key} blocks ${link.linkedIssueKey}.`,
          origin: 'jira_link',
          isBlocking: true,
          evidence: [
            {
              sourceType: 'jira_issue',
              sourceId: issue.key,
              title: `${issue.key} blocks ${link.linkedIssueKey}`,
              retrievedAt: now
            }
          ]
        });
      }
    }
  }

  for (const doc of decisions) {
    nodes.push({
      id: `doc:${doc.id}`,
      label: doc.title.length > 34 ? `${doc.title.slice(0, 31)}...` : doc.title,
      subtitle: doc.spaceKey ? `Space ${doc.spaceKey}` : doc.decisionType.toUpperCase(),
      nodeType: doc.decisionType === 'adr' || doc.decisionType === 'spec' ? 'decision' : 'document',
      metadata: { fullTitle: doc.title, decisionType: doc.decisionType, authorName: doc.authorName }
    });
    for (const key of doc.relatedIssueKeys) {
      if (nodes.some((n) => n.id === `issue:${key}`)) {
        edges.push({
          id: `doc-${doc.id}-${key}`,
          source: `doc:${doc.id}`,
          target: `issue:${key}`,
          label: doc.decisionType === 'adr' ? 'decision for' : 'documents',
          relation: doc.decisionType === 'adr' ? 'decided_in' : 'documented_in',
          explanation: `Sample Confluence page "${doc.title}" references ${key}.`,
          origin: 'confluence_mention',
          isBlocking: false,
          evidence: [doc.evidence]
        });
      }
    }
  }

  const rootIssue = issues[0];
  const blockedIssues = issues.filter((i) => i.isBlocked);
  const overdueIssues = issues.filter((i) => i.isOverdue);
  const doneIssues = issues.filter((i) => i.statusCategory === 'Done');
  const inProgressIssues = issues.filter((i) => i.statusCategory === 'In Progress');
  const todoIssues = issues.filter((i) => i.statusCategory === 'To Do');
  const unassignedHigh = issues.filter((i) => !i.assignee && ['High', 'Critical'].includes(i.priority));

  const findings = [
    {
      id: `demo-finding-blocked-${project.key}`,
      ruleId: 'RULE_BLOCKED_ACTIVE',
      title: `${blockedIssues.length} active issue${blockedIssues.length === 1 ? ' is' : 's are'} currently blocked`,
      severity: 'high' as const,
      epistemicLayer: 'fact' as const,
      explanation: 'Blocked status is detected from Jira Impediment flags, blocked labels/status, or open "is blocked by" links.',
      affectedIssueKeys: blockedIssues.map((i) => i.key),
      evidence: blockedIssues.map((i) => ({
        sourceType: 'jira_issue' as const,
        sourceId: i.key,
        title: `${i.key}: ${i.summary}`,
        retrievedAt: now,
        excerpt: `Status: ${i.status} · Priority: ${i.priority}`
      }))
    },
    {
      id: `demo-finding-root-${project.key}`,
      ruleId: 'RULE_DOWNSTREAM_BLAST_RADIUS',
      title: `${rootIssue.key} blocks ${rootIssue.links.filter((l) => l.direction === 'outward').length} unresolved downstream issue(s)`,
      severity: 'high' as const,
      epistemicLayer: 'observation' as const,
      explanation: `${rootIssue.key} is overdue and sits at the root of the active dependency chain.`,
      affectedIssueKeys: [rootIssue.key, ...rootIssue.links.map((l) => l.linkedIssueKey)],
      evidence: [
        {
          sourceType: 'jira_issue' as const,
          sourceId: rootIssue.key,
          title: `${rootIssue.key}: ${rootIssue.summary}`,
          retrievedAt: now,
          excerpt: `Due ${rootIssue.dueDate} · Last updated ${rootIssue.daysSinceUpdate} day(s) ago`
        },
        ...decisions.slice(0, 1).map((d) => d.evidence)
      ]
    }
  ];

  const recommendations = [
    {
      id: `demo-rec-unblock-${rootIssue.key}`,
      title: `Post blocker alignment comment on ${rootIssue.key}`,
      priority: 'critical' as const,
      reason: `${rootIssue.key} is past due (${rootIssue.dueDate}) and directly blocks ${rootIssue.links.map((l) => l.linkedIssueKey).join(', ')}. Relevant ADR: "${decisions[0]?.title}".`,
      expectedBenefit: 'Aligns upstream and downstream owners around the single highest-impact bottleneck.',
      actionType: 'add_jira_comment' as const,
      requiresApproval: true,
      canExecuteInJira: true,
      proposedPayload: {
        issueKey: rootIssue.key,
        commentBody: `[ShipSense AI] Dependency check: ${rootIssue.key} blocks unresolved work (${rootIssue.links.map((l) => l.linkedIssueKey).join(', ')}). Referenced ADR: "${decisions[0]?.title}". Can we confirm next steps and updated target handoff?`
      },
      affectedIssueKeys: [rootIssue.key, ...rootIssue.links.map((l) => l.linkedIssueKey)],
      evidence: findings[1].evidence,
      status: 'pending' as const
    },
    ...(unassignedHigh.length > 0
      ? [
          {
            id: `demo-rec-assign-${unassignedHigh[0].key}`,
            title: `Assign owner to high-priority ${unassignedHigh[0].key}`,
            priority: 'high' as const,
            reason: `${unassignedHigh[0].key} is High priority and currently has no assigned owner while waiting on ${rootIssue.key}.`,
            expectedBenefit: 'Ensures downstream load-test preparation starts immediately upon unblocking.',
            actionType: 'manual_review' as const,
            requiresApproval: false,
            canExecuteInJira: false,
            affectedIssueKeys: [unassignedHigh[0].key],
            evidence: [
              {
                sourceType: 'jira_issue' as const,
                sourceId: unassignedHigh[0].key,
                title: `${unassignedHigh[0].key}: ${unassignedHigh[0].summary}`,
                retrievedAt: now,
                excerpt: 'Priority High · Unassigned'
              }
            ],
            status: 'pending' as const
          }
        ]
      : []),
    {
      id: `demo-rec-adr-${decisions[0].id}`,
      title: `Review linked decision "${decisions[0].title}"`,
      priority: 'medium' as const,
      reason: `Confluence ADR explicitly references active work (${decisions[0].relatedIssueKeys.join(', ')}).`,
      expectedBenefit: 'Prevents rework by validating active implementation against prior architectural choices.',
      actionType: 'link_decision' as const,
      requiresApproval: false,
      canExecuteInJira: false,
      affectedIssueKeys: decisions[0].relatedIssueKeys,
      evidence: [decisions[0].evidence],
      status: 'pending' as const
    }
  ];

  const byOwner = new Map<string, { accountId: string; displayName: string; activeIssues: number; blockedIssues: number; overdueIssues: number; doneIssues: number }>();
  for (const issue of issues) {
    const id = issue.assignee?.accountId ?? 'unassigned';
    const name = issue.assignee?.displayName ?? 'Unassigned';
    const cur = byOwner.get(id) ?? { accountId: id, displayName: name, activeIssues: 0, blockedIssues: 0, overdueIssues: 0, doneIssues: 0 };
    if (issue.statusCategory === 'Done') cur.doneIssues += 1;
    else {
      cur.activeIssues += 1;
      if (issue.isBlocked) cur.blockedIssues += 1;
      if (issue.isOverdue) cur.overdueIssues += 1;
    }
    byOwner.set(id, cur);
  }

  return {
    project,
    projects: DEMO_PROJECTS,
    currentUser: { accountId: 'demo-preview-user', displayName: 'Preview Mode (Local)' },
    dataMode: 'demo',
    riskLevel: 'high',
    riskSummary: `Sample preview: 2 high-severity signals detected around ${rootIssue.key} and ${blockedIssues.length} blocked downstream item(s).`,
    counts: {
      totalIssues: issues.length,
      todoIssues: todoIssues.length,
      inProgressIssues: inProgressIssues.length,
      doneIssues: doneIssues.length,
      blockedIssues: blockedIssues.length,
      overdueIssues: overdueIssues.length,
      unresolvedDependencies: blockedIssues.length,
      highRiskIssues: 1 + blockedIssues.length,
      decisionsFound: decisions.length,
      openRecommendations: recommendations.length
    },
    issues,
    decisions,
    graph: {
      projectKey: project.key,
      nodes,
      edges,
      limitations: [
        'Running in local Sandbox Preview Mode with clearly labeled sample records. Deploy to Atlassian Forge for live Jira, Confluence, and Teamwork Graph queries.'
      ],
      generatedAt: now,
      dataMode: 'demo'
    },
    findings,
    insights: findings.map((f) => ({
      id: `ins-${f.id}`,
      title: f.title,
      severity: f.severity,
      epistemicLayer: f.epistemicLayer,
      summary: f.explanation,
      whyItMatters:
        f.ruleId === 'RULE_DOWNSTREAM_BLAST_RADIUS'
          ? 'Resolving the single root bottleneck unlocks downstream delivery immediately.'
          : 'Blocked items stall sprint throughput and tie up team capacity.',
      affectedIssueKeys: f.affectedIssueKeys,
      evidence: f.evidence
    })),
    recommendations,
    teamWorkload: Array.from(byOwner.values()),
    integrations: [
      {
        id: 'jira',
        name: 'Jira Cloud REST API v3',
        status: 'not_configured',
        detail: 'Standalone browser preview active. Live Jira REST v3 JQL search runs inside Atlassian Forge.',
        setupHint: 'Run `forge register`, `forge deploy`, and `forge install` against your Jira Cloud dev site.',
        lastCheckedAt: now,
        scopes: ['read:jira-work', 'read:jira-user', 'write:jira-work']
      },
      {
        id: 'confluence',
        name: 'Confluence REST API v2 & CQL Search',
        status: 'not_configured',
        detail: 'Standalone browser preview active. Live CQL & v2 page indexing runs inside Atlassian Forge.',
        setupHint: 'Approve `read:page:confluence` and `search:confluence` scopes on install.',
        lastCheckedAt: now,
        scopes: ['read:page:confluence', 'read:space:confluence', 'read:content-details:confluence', 'search:confluence']
      },
      {
        id: 'teamwork_graph',
        name: 'Atlassian Teamwork Graph API',
        status: 'not_configured',
        detail: 'Requires Forge runtime + org-admin approval for granular `read:graph:*` scopes.',
        setupHint: 'Grant `read:graph:user:atlassian`, `read:graph:issue:jira`, and `read:graph:page:confluence` in Atlassian Admin.',
        lastCheckedAt: now,
        scopes: ['read:graph:user:atlassian', 'read:graph:issue:jira', 'read:graph:page:confluence']
      },
      {
        id: 'rovo_agent',
        name: 'Rovo Agent (shipsense-intelligence-agent)',
        status: 'connected',
        detail: 'Declared in `manifest.yml` with 5 read-only intelligence actions.',
        lastCheckedAt: now,
        scopes: ['read:jira-work', 'read:page:confluence']
      },
      {
        id: 'mcp_server',
        name: 'Forge MCP Server (rovo:mcp)',
        status: 'connected',
        detail: 'Declared in `manifest.yml` under `rovo:mcp` with required `app.rovo` metadata.',
        lastCheckedAt: now,
        scopes: ['read:jira-work', 'read:page:confluence']
      }
    ],
    limitations: [
      'Displaying clearly labeled SAMPLE DATA because this UI is running outside an installed Atlassian Forge iframe.',
      'Teamwork Graph live traversal requires org-admin approval for granular `read:graph:*` scopes in Atlassian Administration.'
    ],
    generatedAt: now
  };
}

export function buildDemoAgentAnswer(query: string, projectKey?: string): AgentQueryResponse {
  const snapshot = buildDemoSnapshot(projectKey);
  const root = snapshot.issues[0];
  const blocked = snapshot.issues.filter((i) => i.isBlocked);
  const decision = snapshot.decisions[0];

  return {
    query,
    answeredAt: new Date().toISOString(),
    dataMode: 'demo',
    summary: `[Sample Sandbox Mode] Based on sample project ${snapshot.project?.key}, delivery risk is concentrated on ${root.key}, which is overdue and blocks ${blocked.map((b) => b.key).join(', ')}.`,
    verifiedFacts: [
      {
        text: `${root.key} ("${root.summary}") is in status "${root.status}", priority ${root.priority}, due ${root.dueDate}, last updated ${root.daysSinceUpdate} days ago.`,
        evidence: [{ sourceType: 'jira_issue', sourceId: root.key, title: root.key, retrievedAt: snapshot.generatedAt }]
      },
      {
        text: `Confluence ADR "${decision.title}" explicitly references ${decision.relatedIssueKeys.join(', ')}.`,
        evidence: [decision.evidence]
      }
    ],
    derivedObservations: [
      {
        text: `Resolving ${root.key} directly removes the active blocker link from ${blocked.length} downstream item(s): ${blocked.map((b) => b.key).join(', ')}.`,
        evidence: blocked.map((b) => ({ sourceType: 'jira_issue', sourceId: b.key, title: b.key, retrievedAt: snapshot.generatedAt }))
      }
    ],
    interpretations: [
      'This sample scenario indicates a classic dependency funnel where one stalled upstream migration delays downstream validation and rollout.'
    ],
    recommendedActions: snapshot.recommendations.slice(0, 3),
    limitations: snapshot.limitations,
    invokedTools: ['get-delivery-risks', 'explain-dependencies', 'find-related-work', 'recommend-next-action']
  };
}
