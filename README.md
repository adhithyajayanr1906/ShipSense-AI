# ShipSense AI

> **Understand the work. Connect the context. Ship with confidence.**

ShipSense AI is a Forge-native engineering delivery intelligence platform for Atlassian software teams. It connects Jira issues, blocking dependencies, Confluence technical decisions, and Atlassian Teamwork Graph relationships to surface explainable delivery risks and evidence-backed next actions.

## Key Capabilities

- **Project Intelligence Dashboard**: Consolidated view of risk level, blocked/overdue work, team workload, progress breakdown, context graph preview, and top insights.
- **Interactive Dependency Graph**: React Flow visualization built strictly from verified Jira links, fields, explicit Confluence issue-key mentions, and authorized Teamwork Graph records.
- **Decision Memory**: Search Confluence ADRs, specs/RFCs, postmortems, and runbooks linked to active Jira work.
- **Rovo Agent & Console**: Declared `rovo:agent` with 5 read-only intelligence actions that separate Verified Facts, Rule Observations, Interpretations, and Recommended Actions.
- **Forge MCP Server (`rovo:mcp`)**: Exposes 5 validated, read-only engineering intelligence tools with required `app.rovo` metadata.
- **Action Center**: Human-in-the-loop approval flow for recommended Jira actions with Forge Storage audit logging.
- **Honest Transparency**: Explicitly labels Sandbox Preview Mode vs Live Forge Mode and never invents metrics, probabilities, or relationships.

## Quick Start

```bash
# Install dependencies
npm install
npm --prefix static/shipsense-ui install

# Run checks, tests & frontend build
npm run typecheck
npm --prefix static/shipsense-ui run typecheck
npm test
npm --prefix static/shipsense-ui test
npm run build:ui
```

See [docs/installation.md](docs/installation.md) for Atlassian Forge registration, deployment, and admin scope approval instructions.

## Documentation

- [Architecture](docs/architecture.md)
- [Permissions & Security](docs/permissions.md)
- [Installation Guide](docs/installation.md)
- [API & MCP Reference](docs/api.md)
- [Demo Script](docs/demo-script.md)
- [Known Limitations](docs/known-limitations.md)
