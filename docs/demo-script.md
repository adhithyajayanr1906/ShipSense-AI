# Codegeist 2026 Demo Script (3–4 Minutes)

## Opening (20s)
"Modern engineering teams don't fail because Jira lacks tickets—they fail because delivery context is scattered across blockers, Confluence ADRs, and cross-team dependencies. **ShipSense AI** answers *what should the team do next, and why?*—with verifiable evidence behind every claim."

## Walkthrough

1. **Home Dashboard (`/` — 40s)**
   - Show the live/sandbox mode badge (transparency first).
   - Point out the project risk summary, Blocked/Overdue KPIs, progress chart, and team workload.
   - Highlight the **Top Intelligence Insights** where every finding shows its epistemic badge (`Verified Fact` vs `Rule Observation`) and clickable source chips.

2. **Dependency Intelligence (`/dependencies` — 45s)**
   - Open the interactive React Flow graph.
   - Click the root blocking issue (`PAY-104` in sample data, or your live root issue).
   - Show how upstream/downstream edges highlight, blocking links animate in red, and Confluence ADR nodes connect strictly via explicit issue-key mentions.
   - Click an edge to show its exact `origin` and supporting evidence.

3. **Decision Memory (`/decisions` — 30s)**
   - Search by issue key or topic.
   - Show how ADR/RFC/Postmortem pages link directly back to active Jira issues with source links.

4. **Rovo Agent Console (`/agent` — 35s)**
   - Ask: *"Why is this project experiencing delivery risk right now?"*
   - Point out the invoked tool badges (`get-delivery-risks`, `explain-dependencies`, `find-related-work`) and strict 4-layer separation: Verified Facts, Rule Observations, AI Interpretations, Recommended Actions, plus Data Limitations.

5. **Action Center (`/actions` — 30s)**
   - Click **Review & Approve Action** on the top blocker recommendation.
   - Show the editable comment confirmation modal—demonstrating that ShipSense never mutates Jira silently.
   - Execute and point to the recorded Execution Audit Trail.

6. **MCP Tools & Connections (`/mcp` & `/settings` — 20s)**
   - Show the 5 read-only `rovo:mcp` tools and honest integration health cards including Teamwork Graph scope requirements.
