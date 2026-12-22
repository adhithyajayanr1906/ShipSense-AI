# ShipSense AI — Architecture

> **Understand the work. Connect the context. Ship with confidence.**

## 1. Platform Overview

ShipSense AI is a **Forge-native Atlassian application** with zero external databases, zero Express servers, and zero secret-leaking frontend tokens.

```
┌──────────────────────────────────────────────────────────────────────┐
│                      Atlassian Cloud Platform                        │
│  ┌─────────────────────┐  ┌──────────────────┐  ┌─────────────────┐  │
│  │  Jira Global Page   │  │    Rovo Agent    │  │  Forge MCP      │  │
│  │  (Custom UI iframe) │  │  (rovo:agent)    │  │  (rovo:mcp)     │  │
│  └──────────┬──────────┘  └────────┬─────────┘  └────────┬────────┘  │
└─────────────┼──────────────────────┼─────────────────────┼───────────┘
              │ @forge/bridge        │ action modules      │ MCP tools
              ▼                      ▼                     ▼
┌──────────────────────────────────────────────────────────────────────┐
│                    Forge Functions (nodejs22.x)                      │
│  Resolvers (`src/resolvers/*`)  |  Actions (`src/actions/*`)         │
│  Validation · Permission Checks · Error Sanitization · TTL Cache     │
├──────────────────────────────────────────────────────────────────────┤
│                    Intelligence Engine (`src/engines/*`)             │
│  • Evidence Engine     (sourceType, sourceId, sourceUrl, timestamp)  │
│  • Relationship Engine (verified links, mentions, graph edges)       │
│  • Risk Engine         (deterministic rules; zero fake scores)       │
│  • Recommendation Engine (approval-gated, evidence-backed actions)   │
├──────────────────────────────────────────────────────────────────────┤
│                    Service Layer (`src/services/*`)                  │
│  • JiraService          (REST API v3, POST /search/jql pagination)   │
│  • ConfluenceService    (CQL search + REST API v2 fallback)          │
│  • TeamworkGraphService (requestTeamworkGraph + granular scopes)     │
│  • StorageService       (Forge Storage audit trail & dismissals)     │
└──────────────────────────────────────────────────────────────────────┘
```

## 2. Epistemological Separation

Every insight and Rovo Agent answer explicitly separates four layers:
1. **Verified Fact** — Direct data returned by Jira, Confluence, or Teamwork Graph.
2. **Rule Observation** — Transparent deterministic findings (e.g., unresolved outward `blocks` links).
3. **AI Interpretation** — Clearly labeled analytical reasoning based on collected evidence.
4. **Recommended Action** — Proposed next steps specifying whether explicit human approval is required.

## 3. Data Mode Transparency

ShipSense AI uses `dataMode: "live" | "demo" | "unavailable"`:
- **`live`**: Running inside an installed Atlassian Forge site with real authorized API responses.
- **`demo`**: Running outside Forge (standalone browser preview) using clearly labeled **Sample Dataset** fixtures. Displays a persistent warning banner.
- **`unavailable`**: Running inside Forge or preview when Jira/Confluence access fails or no accessible project exists.
