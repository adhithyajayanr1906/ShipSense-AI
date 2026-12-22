import type {
  ConfluenceDecision,
  DataMode,
  DependencyGraphData,
  GraphEdge,
  GraphNode,
  NormalizedIssue,
  ProjectSummary,
  TeamworkGraphResult
} from "../types";
import { issueEvidence } from "./evidence.engine";

export interface BuildGraphInput {
  project: ProjectSummary | null;
  issues: NormalizedIssue[];
  decisions: ConfluenceDecision[];
  teamworkGraph?: TeamworkGraphResult;
  anchorIssueKey?: string;
  dataMode: DataMode;
}

export function buildDependencyGraph(input: BuildGraphInput): DependencyGraphData {
  const retrievedAt = new Date().toISOString();
  const nodeMap = new Map<string, GraphNode>();
  const edgeMap = new Map<string, GraphEdge>();
  const limitations: string[] = [];

  const issueByKey = new Map<string, NormalizedIssue>();
  for (const issue of input.issues) {
    issueByKey.set(issue.key, issue);
  }

  // Optional project root node
  if (input.project) {
    nodeMap.set(`project:${input.project.key}`, {
      id: `project:${input.project.key}`,
      label: input.project.name,
      subtitle: input.project.key,
      nodeType: "project",
      url: input.project.url,
      metadata: {
        projectKey: input.project.key,
        leadName: input.project.leadName
      }
    });
  }

  // Issue nodes & verified Jira field relationships
  for (const issue of input.issues) {
    const isBlocker = issue.isBlocked;
    nodeMap.set(`issue:${issue.key}`, {
      id: `issue:${issue.key}`,
      label: issue.key,
      subtitle: issue.summary,
      nodeType: isBlocker ? "blocker" : "issue",
      status: issue.status,
      priority: issue.priority,
      riskLevel: issue.isBlocked || (issue.isOverdue && isHighPriority(issue.priority))
        ? "high"
        : issue.isOverdue || issue.daysSinceUpdate >= 7
          ? "medium"
          : "low",
      url: issue.url,
      metadata: {
        issueType: issue.issueType,
        assignee: issue.assignee?.displayName ?? "Unassigned",
        isBlocked: issue.isBlocked,
        isOverdue: issue.isOverdue,
        daysSinceUpdate: issue.daysSinceUpdate,
        dueDate: issue.dueDate
      }
    });

    // Connect issue to project node only if no anchor clutter
    if (input.project && !input.anchorIssueKey && input.issues.length <= 25) {
      const edgeId = `belongs:${issue.key}:${input.project.key}`;
      edgeMap.set(edgeId, {
        id: edgeId,
        source: `project:${input.project.key}`,
        target: `issue:${issue.key}`,
        label: "contains",
        relation: "belongs_to",
        explanation: `Jira issue ${issue.key} belongs to project ${input.project.key}.`,
        origin: "jira_field",
        isBlocking: false,
        evidence: [issueEvidence(issue, retrievedAt)]
      });
    }

    // Assignee node
    if (issue.assignee && issue.assignee.accountId !== "unknown") {
      const personNodeId = `person:${issue.assignee.accountId}`;
      if (!nodeMap.has(personNodeId)) {
        nodeMap.set(personNodeId, {
          id: personNodeId,
          label: issue.assignee.displayName,
          subtitle: "Assignee",
          nodeType: "person",
          metadata: { accountId: issue.assignee.accountId }
        });
      }
      const edgeId = `assigned:${issue.key}:${issue.assignee.accountId}`;
      edgeMap.set(edgeId, {
        id: edgeId,
        source: personNodeId,
        target: `issue:${issue.key}`,
        label: "assigned",
        relation: "assigned_to",
        explanation: `${issue.assignee.displayName} is the current Jira assignee for ${issue.key}.`,
        origin: "jira_field",
        isBlocking: false,
        evidence: [issueEvidence(issue, retrievedAt)]
      });
    }

    // Verified Jira issue links
    for (const link of issue.links) {
      const targetKey = link.linkedIssueKey;
      const targetNodeId = `issue:${targetKey}`;
      if (!nodeMap.has(targetNodeId)) {
        const knownTarget = issueByKey.get(targetKey);
        nodeMap.set(targetNodeId, {
          id: targetNodeId,
          label: targetKey,
          subtitle: knownTarget?.summary ?? link.linkedIssueSummary,
          nodeType: knownTarget?.isBlocked ? "blocker" : "issue",
          status: knownTarget?.status ?? link.linkedIssueStatus,
          priority: knownTarget?.priority ?? link.linkedIssuePriority,
          riskLevel: knownTarget ? undefined : "unknown",
          url: knownTarget?.url ?? link.linkedIssueUrl,
          metadata: {
            externalToProject: !knownTarget
          }
        });
      }

      const lowerLabel = link.relationLabel.toLowerCase();
      let sourceNode = `issue:${issue.key}`;
      let targetNode = targetNodeId;
      let relation: GraphEdge["relation"] = "relates_to";
      let displayLabel = link.relationLabel;

      if (lowerLabel.includes("is blocked by")) {
        sourceNode = targetNodeId;
        targetNode = `issue:${issue.key}`;
        relation = "blocks";
        displayLabel = "blocks";
      } else if (lowerLabel.includes("blocks")) {
        sourceNode = `issue:${issue.key}`;
        targetNode = targetNodeId;
        relation = "blocks";
        displayLabel = "blocks";
      } else if (lowerLabel.includes("depend")) {
        relation = "depends_on";
      }

      const canonicalId = `link:${sourceNode}->${targetNode}:${relation}`;
      if (!edgeMap.has(canonicalId)) {
        edgeMap.set(canonicalId, {
          id: canonicalId,
          source: sourceNode,
          target: targetNode,
          label: displayLabel,
          relation,
          explanation: `Jira issue link (${link.type}): ${issue.key} ${link.relationLabel} ${targetKey}.`,
          origin: "jira_link",
          isBlocking: relation === "blocks" || link.isBlocker,
          evidence: [issueEvidence(issue, retrievedAt, `Issue link type "${link.type}": ${link.relationLabel} ${targetKey}`)]
        });
      }
    }
  }

  // Confluence decision & documentation nodes linked strictly by explicit issue key mentions
  for (const decision of input.decisions) {
    const matchedKeys = decision.relatedIssueKeys.filter((k) => nodeMap.has(`issue:${k}`));
    if (matchedKeys.length === 0) continue;

    const docNodeId = `doc:${decision.id}`;
    nodeMap.set(docNodeId, {
      id: docNodeId,
      label: decision.title.length > 36 ? `${decision.title.slice(0, 33)}...` : decision.title,
      subtitle: decision.spaceKey ? `Space ${decision.spaceKey}` : decision.decisionType.toUpperCase(),
      nodeType: decision.decisionType === "adr" || decision.decisionType === "spec" ? "decision" : "document",
      status: decision.status,
      url: decision.url,
      metadata: {
        decisionType: decision.decisionType,
        fullTitle: decision.title,
        lastModified: decision.lastModified,
        authorName: decision.authorName
      }
    });

    for (const issueKey of matchedKeys) {
      const edgeId = `doc-mention:${decision.id}:${issueKey}`;
      edgeMap.set(edgeId, {
        id: edgeId,
        source: docNodeId,
        target: `issue:${issueKey}`,
        label: decision.decisionType === "adr" ? "decision for" : "documents",
        relation: decision.decisionType === "adr" ? "decided_in" : "documented_in",
        explanation: `Confluence page "${decision.title}" explicitly references Jira key ${issueKey}.`,
        origin: "confluence_mention",
        isBlocking: false,
        evidence: [decision.evidence]
      });
    }
  }

  // Teamwork Graph nodes/edges if truly connected
  if (input.teamworkGraph) {
    if (input.teamworkGraph.status === "connected") {
      for (const n of input.teamworkGraph.nodes) {
        nodeMap.set(n.id, n);
      }
      for (const r of input.teamworkGraph.relationships) {
        edgeMap.set(r.id, {
          id: r.id,
          source: r.sourceId,
          target: r.targetId,
          label: r.label,
          relation: r.relation,
          explanation: r.explanation,
          origin: r.origin,
          isBlocking: false,
          evidence: r.evidence
        });
      }
    } else {
      limitations.push(input.teamworkGraph.message);
    }
  }

  // Optional anchor issue subgraph filtering (1-hop & 2-hop neighbors)
  let nodes = Array.from(nodeMap.values());
  let edges = Array.from(edgeMap.values());

  if (input.anchorIssueKey && nodeMap.has(`issue:${input.anchorIssueKey}`)) {
    const keepIds = new Set<string>([`issue:${input.anchorIssueKey}`]);
    for (let hop = 0; hop < 2; hop++) {
      const snapshot = Array.from(keepIds);
      for (const edge of edges) {
        if (snapshot.includes(edge.source)) keepIds.add(edge.target);
        if (snapshot.includes(edge.target)) keepIds.add(edge.source);
      }
    }
    nodes = nodes.filter((n) => keepIds.has(n.id));
    edges = edges.filter((e) => keepIds.has(e.source) && keepIds.has(e.target));
  }

  if (nodes.length === 0) {
    limitations.push("No verified Jira issues or relationships were available to construct a graph.");
  }

  return {
    projectKey: input.project?.key,
    anchorIssueKey: input.anchorIssueKey,
    nodes,
    edges,
    limitations,
    generatedAt: retrievedAt,
    dataMode: input.dataMode
  };
}

function isHighPriority(priority: string): boolean {
  const lower = priority.toLowerCase();
  return lower.includes("highest") || lower.includes("critical") || lower.includes("blocker") || lower.includes("high");
}
