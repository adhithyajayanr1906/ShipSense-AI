import api from "@forge/api";
import type { GraphNode, RelationshipRecord, TeamworkGraphResult } from "../types";

export interface TeamworkGraphResponseLike {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}

export interface TeamworkGraphClient {
  requestTeamworkGraph?(query: string, variables?: Record<string, unknown>): Promise<TeamworkGraphResponseLike>;
}

const defaultGraphClient: TeamworkGraphClient = {
  requestTeamworkGraph: undefined
};

function resolveRuntimeGraphClient(customClient?: TeamworkGraphClient): TeamworkGraphClient {
  if (customClient) return customClient;
  const userApi = api.asUser();
  if (typeof userApi.requestTeamworkGraph === "function") {
    return {
      requestTeamworkGraph: (query, variables) => userApi.requestTeamworkGraph(query, variables)
    };
  }
  return defaultGraphClient;
}

const USER_WORK_GRAPH_QUERY = `
  query ShipSenseContextGraph($first: Int!) {
    atlassianUserAssignedJiraWorkItems(first: $first) {
      edges {
        node {
          id
          title
          url
        }
      }
    }
  }
`;

export class TeamworkGraphService {
  private readonly customClient?: TeamworkGraphClient;

  constructor(client?: TeamworkGraphClient) {
    this.customClient = client;
  }

  async fetchContextRelationships(first = 15): Promise<TeamworkGraphResult> {
    const retrievedAt = new Date().toISOString();
    const client = resolveRuntimeGraphClient(this.customClient);

    if (!client.requestTeamworkGraph) {
      return {
        status: "not_configured",
        message:
          "Teamwork Graph API client (`api.asUser().requestTeamworkGraph`) is unavailable in this runtime. Ensure @forge/api supports Teamwork Graph and org-admin approval is granted for `read:graph:*` scopes.",
        relationships: [],
        nodes: [],
        retrievedAt
      };
    }

    try {
      const response = await client.requestTeamworkGraph(USER_WORK_GRAPH_QUERY, {
        first: Math.min(Math.max(first, 1), 25)
      });

      if (response.status === 403 || response.status === 401) {
        return {
          status: "restricted",
          message:
            "Teamwork Graph access denied. Organization administrator approval is required for granular `read:graph:user:atlassian`, `read:graph:issue:jira`, and `read:graph:page:confluence` scopes.",
          relationships: [],
          nodes: [],
          retrievedAt
        };
      }

      if (!response.ok) {
        return {
          status: "unavailable",
          message: `Teamwork Graph API returned HTTP ${response.status}. Continuing with verified Jira and Confluence API relationships.`,
          relationships: [],
          nodes: [],
          retrievedAt
        };
      }

      const payload = (await response.json()) as {
        data?: {
          atlassianUserAssignedJiraWorkItems?: {
            edges?: { node?: { id?: string; title?: string; url?: string } }[];
          };
        };
        errors?: { message?: string }[];
      };

      if (Array.isArray(payload.errors) && payload.errors.length > 0) {
        return {
          status: "restricted",
          message: `Teamwork Graph returned errors: ${payload.errors[0]?.message ?? "Unknown GraphQL error"}`,
          relationships: [],
          nodes: [],
          retrievedAt
        };
      }

      const edges = payload.data?.atlassianUserAssignedJiraWorkItems?.edges ?? [];
      const nodes: GraphNode[] = [];
      const relationships: RelationshipRecord[] = [];

      for (const edge of edges) {
        const node = edge.node;
        if (!node?.id || !node?.title) continue;
        nodes.push({
          id: `twg:${node.id}`,
          label: node.title,
          nodeType: "activity",
          url: node.url,
          metadata: { origin: "teamwork_graph" }
        });
        relationships.push({
          id: `twg-rel:${node.id}`,
          sourceId: "twg:current-user",
          targetId: `twg:${node.id}`,
          sourceType: "person",
          targetType: "activity",
          relation: "graph_link",
          label: "assigned in graph",
          explanation: "Verified via Atlassian Teamwork Graph query `atlassianUserAssignedJiraWorkItems`.",
          origin: "teamwork_graph",
          evidence: [
            {
              sourceType: "teamwork_graph",
              sourceId: node.id,
              title: node.title,
              sourceUrl: node.url,
              retrievedAt
            }
          ]
        });
      }

      return {
        status: "connected",
        message: `Connected to Teamwork Graph. Retrieved ${nodes.length} authorized graph node(s).`,
        relationships,
        nodes,
        retrievedAt
      };
    } catch (err) {
      return {
        status: "unavailable",
        message:
          err instanceof Error
            ? `Teamwork Graph query failed: ${err.message}`
            : "Teamwork Graph query failed unexpectedly.",
        relationships: [],
        nodes: [],
        retrievedAt
      };
    }
  }
}
