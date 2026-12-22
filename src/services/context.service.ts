import type {
  ConfluenceDecision,
  IntegrationStatus,
  JiraUserRef,
  NormalizedIssue,
  ProjectSummary,
  TeamworkGraphResult
} from "../types";
import { ConfluenceService } from "./confluence.service";
import { JiraService } from "./jira.service";
import { TeamworkGraphService } from "./teamworkGraph.service";

export interface CollectedProjectContext {
  projects: ProjectSummary[];
  selectedProject: ProjectSummary | null;
  currentUser: JiraUserRef | null;
  issues: NormalizedIssue[];
  decisions: ConfluenceDecision[];
  teamworkGraph: TeamworkGraphResult;
  integrations: IntegrationStatus[];
  limitations: string[];
}

export class ContextService {
  constructor(
    private readonly jira: JiraService,
    private readonly confluence: ConfluenceService,
    private readonly teamworkGraph: TeamworkGraphService
  ) {}

  async collectProjectContext(requestedProjectKey?: string): Promise<CollectedProjectContext> {
    const now = new Date().toISOString();
    const limitations: string[] = [];
    const integrations: IntegrationStatus[] = [];

    let currentUser: JiraUserRef | null = null;
    let projects: ProjectSummary[] = [];
    let selectedProject: ProjectSummary | null = null;
    let issues: NormalizedIssue[] = [];

    // 1. Jira Context
    try {
      const [userRes, projectsRes] = await Promise.allSettled([
        this.jira.getCurrentUser(),
        this.jira.getProjects(50)
      ]);

      if (userRes.status === "fulfilled") {
        currentUser = userRes.value;
      }

      if (projectsRes.status === "fulfilled") {
        projects = projectsRes.value;
        if (requestedProjectKey) {
          selectedProject = projects.find((p) => p.key === requestedProjectKey) ?? null;
          if (!selectedProject) {
            limitations.push(`Project ${requestedProjectKey} was not found or is not accessible to the current user.`);
          }
        } else {
          selectedProject = projects[0] ?? null;
        }

        if (selectedProject) {
          issues = await this.jira.getProjectIssues(selectedProject.key, 100);
        }

        integrations.push({
          id: "jira",
          name: "Jira Cloud REST API v3",
          status: "connected",
          detail: selectedProject
            ? `Connected. Loaded ${issues.length} issue(s) from ${selectedProject.key} (${projects.length} accessible project(s)).`
            : `Connected. ${projects.length} accessible project(s) found.`,
          lastCheckedAt: now,
          scopes: ["read:jira-work", "read:jira-user", "write:jira-work"]
        });
      } else {
        const msg = projectsRes.reason instanceof Error ? projectsRes.reason.message : "Jira access unavailable.";
        limitations.push(`Jira integration error: ${msg}`);
        integrations.push({
          id: "jira",
          name: "Jira Cloud REST API v3",
          status: "unavailable",
          detail: msg,
          setupHint: "Verify Forge installation, `read:jira-work` scope approval, and user Jira permissions.",
          lastCheckedAt: now,
          scopes: ["read:jira-work", "read:jira-user", "write:jira-work"]
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unexpected Jira API error.";
      limitations.push(`Jira integration error: ${msg}`);
      integrations.push({
        id: "jira",
        name: "Jira Cloud REST API v3",
        status: "unavailable",
        detail: msg,
        setupHint: "Ensure ShipSense AI is deployed to an Atlassian Cloud site and scopes are approved.",
        lastCheckedAt: now,
        scopes: ["read:jira-work", "read:jira-user", "write:jira-work"]
      });
    }

    // 2. Confluence Context (search using project key/name)
    let decisions: ConfluenceDecision[] = [];
    const confluenceQuery = selectedProject ? `${selectedProject.key} ${selectedProject.name}` : "decision architecture";
    try {
      decisions = await this.confluence.searchDecisions(confluenceQuery, 15);
      integrations.push({
        id: "confluence",
        name: "Confluence REST API v2 & CQL Search",
        status: "connected",
        detail: `Connected. Retrieved ${decisions.length} relevant page(s) for query "${confluenceQuery}".`,
        lastCheckedAt: now,
        scopes: ["read:page:confluence", "read:space:confluence", "read:content-details:confluence", "search:confluence"]
      });
      if (decisions.length === 0) {
        limitations.push(`No Confluence pages matched "${confluenceQuery}". Decision memory may be incomplete.`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Confluence access unavailable.";
      limitations.push(`Confluence integration unavailable: ${msg}`);
      integrations.push({
        id: "confluence",
        name: "Confluence REST API v2 & CQL Search",
        status: "restricted",
        detail: msg,
        setupHint: "Ensure Confluence is active on this site and `search:confluence` / `read:page:confluence` scopes are granted.",
        lastCheckedAt: now,
        scopes: ["read:page:confluence", "read:space:confluence", "read:content-details:confluence", "search:confluence"]
      });
    }

    // 3. Teamwork Graph Context
    const teamworkGraph = await this.teamworkGraph.fetchContextRelationships(15);
    integrations.push({
      id: "teamwork_graph",
      name: "Atlassian Teamwork Graph API",
      status: teamworkGraph.status,
      detail: teamworkGraph.message,
      setupHint:
        teamworkGraph.status === "connected"
          ? undefined
          : "Approve granular scopes (`read:graph:user:atlassian`, `read:graph:issue:jira`, `read:graph:page:confluence`) in Atlassian Administration.",
      lastCheckedAt: teamworkGraph.retrievedAt,
      scopes: ["read:graph:user:atlassian", "read:graph:issue:jira", "read:graph:page:confluence"]
    });
    if (teamworkGraph.status !== "connected") {
      limitations.push(teamworkGraph.message);
    }

    // 4. Rovo Agent & MCP Server declarations (verified by manifest modules)
    integrations.push({
      id: "rovo_agent",
      name: "Rovo Agent (shipsense-intelligence-agent)",
      status: "connected",
      detail: "Declared in manifest.yml with 5 read-only intelligence actions. Available in Rovo after Forge deployment.",
      lastCheckedAt: now,
      scopes: ["read:jira-work", "read:page:confluence"]
    });
    integrations.push({
      id: "mcp_server",
      name: "Forge MCP Server (rovo:mcp)",
      status: "connected",
      detail: "Declared in manifest.yml under `rovo:mcp` exposing 5 validated tools with `app.rovo` metadata. Enable in Connected Apps for external MCP clients.",
      lastCheckedAt: now,
      scopes: ["read:jira-work", "read:page:confluence"]
    });

    return {
      projects,
      selectedProject,
      currentUser,
      issues,
      decisions,
      teamworkGraph,
      integrations,
      limitations
    };
  }
}
