# Permissions & Security Model

ShipSense AI follows **least-privilege Atlassian Forge scopes** and respects the calling user's product permissions (`api.asUser()`).

## Declared Scopes (`manifest.yml`)

| Scope | Purpose | Product Area |
| --- | --- | --- |
| `read:jira-work` | Read projects, issues, links, comments, JQL search (`/rest/api/3/search/jql`) | Jira REST v3 |
| `read:jira-user` | Resolve current user and assignee display names | Jira REST v3 |
| `write:jira-work` | Post user-approved comments from the Action Center ONLY | Jira REST v3 |
| `read:page:confluence` | Read Confluence page metadata (v2 fallback) | Confluence v2 |
| `read:space:confluence` | Read space metadata for decision cards | Confluence v2 |
| `read:content-details:confluence` | Read Confluence search content details | Confluence |
| `search:confluence` | CQL decision discovery via `/wiki/rest/api/search` | Confluence |
| `storage:app` | Persist approved action audit trail and dismissed recommendations | Forge Storage |
| `read:graph:user:atlassian` | Teamwork Graph user node traversal (requires org admin approval) | Teamwork Graph |
| `read:graph:issue:jira` | Teamwork Graph Jira issue traversal (requires org admin approval) | Teamwork Graph |
| `read:graph:page:confluence` | Teamwork Graph Confluence page traversal (requires org admin approval) | Teamwork Graph |

## Security Safeguards

1. **No `asApp()` bypasses**: All Jira, Confluence, and Teamwork Graph calls run strictly via `api.asUser()`.
2. **Input validation**: Project keys, issue keys, account IDs, search queries, and comment text are validated in `src/utils/validation.ts` before constructing JQL/CQL or API requests.
3. **Approval gating**: Write actions (`executeRecommendation`) require both an authenticated `accountId` and explicit `confirmed: true` from the user confirmation modal.
4. **Error redaction**: `sanitizeErrorMessage()` strips `Bearer` / `Basic` tokens and truncates unexpected errors before returning them to clients.
5. **Safe rendering**: Confluence excerpts strip HTML tags server-side and are rendered as plain React text nodes (no `dangerouslySetInnerHTML`).
6. **Read-only Rovo & MCP tools**: All 5 declared `action` modules use `actionVerb: GET`.
