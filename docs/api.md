# API & MCP Tools Reference

## Forge Custom UI Resolvers (`src/index.ts`)

| Resolver Key | Input | Output | Purpose |
| --- | --- | --- | --- |
| `getDashboard` | `{ projectKey?: string }` | `ResolverResponse<ProjectIntelligenceSnapshot>` | Full project context, risks, graph, workload, decisions, recommendations |
| `listProjects` | `{}` | `ResolverResponse<ProjectSummary[]>` | Accessible Jira projects |
| `analyzeIssue` | `{ issueKey: string }` | `ResolverResponse<IssueAnalysis>` | Single-issue deep context & blocker analysis |
| `getDependencies` | `{ projectKey?: string, issueKey?: string }` | `ResolverResponse<DependencyGraphData>` | Full or 2-hop anchored dependency graph |
| `searchDecisions` | `{ query?: string, limit?: number }` | `ResolverResponse<ConfluenceDecision[]>` | CQL + v2 Confluence decision discovery |
| `askAgent` | `{ query: string, projectKey?: string }` | `ResolverResponse<AgentQueryResponse>` | Grounded query separated into facts, observations, interpretations, recommendations |
| `getMcpCatalog` | `{}` | `ResolverResponse<McpToolSpec[]>` | Catalog of declared `rovo:mcp` tools |
| `executeRecommendation` | `{ recommendationId, actionType, issueKey, commentBody, confirmed: true }` | `ResolverResponse<AuditLogEntry>` | Executes user-approved Jira comment and records audit entry |
| `dismissRecommendation` | `{ recommendationId: string }` | `ResolverResponse<AuditLogEntry>` | Marks recommendation dismissed in Forge Storage |
| `getAuditLog` | `{}` | `ResolverResponse<AuditLogEntry[]>` | Recent executed/dismissed actions |

## Rovo Actions & MCP Tools (`rovo:mcp`)

All 5 actions are declared with `actionVerb: GET` (strictly read-only):

1. `analyze-issue` — Input: `{ issueKey }` (required)
2. `find-related-work` — Input: `{ issueKey?, query?, projectKey? }`
3. `explain-dependencies` — Input: `{ issueKey?, projectKey? }`
4. `get-delivery-risks` — Input: `{ projectKey }` (required)
5. `recommend-next-action` — Input: `{ projectKey (required), issueKey? }`
