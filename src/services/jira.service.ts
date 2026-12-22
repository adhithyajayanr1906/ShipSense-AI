import api, { assumeTrustedRoute } from "@forge/api";
import type { IssueLinkRef, JiraUserRef, NormalizedIssue, ProjectSummary } from "../types";
import { AppError } from "../utils/errors";
import { mapHttpPermissionError } from "../utils/permissions";
import { assertIssueKey, assertProjectKey, assertSafeCommentText, escapeJqlString, isValidHttpUrl } from "../utils/validation";
import { readCache } from "../utils/cache";

export interface HttpResponseLike {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}

export interface JiraHttpClient {
  request(path: string, init?: { method?: string; headers?: Record<string, string>; body?: string }): Promise<HttpResponseLike>;
}

const defaultJiraClient: JiraHttpClient = {
  async request(path, init) {
    // Only validated, relative Jira REST paths are passed into assumeTrustedRoute.
    const url = path.startsWith("/") ? path : `/${path}`;
    return api.asUser().requestJira(assumeTrustedRoute(url), {
      method: init?.method ?? "GET",
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(init?.headers ?? {})
      },
      body: init?.body
    });
  }
};

function extractAdfText(node: unknown, depth = 0): string {
  if (depth > 8 || node === null || node === undefined) {
    return "";
  }
  if (typeof node === "string") {
    return node;
  }
  if (Array.isArray(node)) {
    return node.map((item) => extractAdfText(item, depth + 1)).filter(Boolean).join(" ");
  }
  if (typeof node === "object") {
    const rec = node as Record<string, unknown>;
    if (typeof rec.text === "string") {
      return rec.text;
    }
    if (Array.isArray(rec.content)) {
      const sep = rec.type === "paragraph" || rec.type === "heading" || rec.type === "listItem" ? "\n" : " ";
      return rec.content.map((child) => extractAdfText(child, depth + 1)).filter(Boolean).join(sep);
    }
  }
  return "";
}

function daysBetween(isoDate: string | undefined, nowMs: number): number {
  if (!isoDate) return 0;
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return 0;
  return Math.max(0, Math.floor((nowMs - parsed) / (1000 * 60 * 60 * 24)));
}

function isBlockingRelation(label: string): boolean {
  const lower = label.toLowerCase();
  return lower.includes("block") || lower.includes("depend") || lower.includes("prerequisite");
}

function normalizeStatusCategory(name?: string): NormalizedIssue["statusCategory"] {
  const lower = (name ?? "").toLowerCase();
  if (lower.includes("done") || lower.includes("complete")) return "Done";
  if (lower.includes("progress") || lower.includes("indeterminate") || lower.includes("review")) return "In Progress";
  if (lower.includes("to do") || lower.includes("new") || lower.includes("open")) return "To Do";
  return "Unknown";
}

function buildBrowseUrl(siteUrl: string | undefined, path: string): string | undefined {
  if (!siteUrl || !isValidHttpUrl(siteUrl)) return undefined;
  return `${siteUrl.replace(/\/+$/, "")}${path}`;
}

export function normalizeRawIssue(
  raw: Record<string, unknown>,
  siteUrl?: string,
  nowMs: number = Date.now()
): NormalizedIssue {
  const fields = (raw.fields && typeof raw.fields === "object" ? raw.fields : {}) as Record<string, unknown>;
  const key = typeof raw.key === "string" ? raw.key : "UNKNOWN-0";
  const projectObj = (fields.project && typeof fields.project === "object" ? fields.project : {}) as Record<string, unknown>;
  const projectKey = typeof projectObj.key === "string" ? projectObj.key : key.split("-")[0];

  const statusObj = (fields.status && typeof fields.status === "object" ? fields.status : {}) as Record<string, unknown>;
  const statusCatObj = (statusObj.statusCategory && typeof statusObj.statusCategory === "object"
    ? statusObj.statusCategory
    : {}) as Record<string, unknown>;
  const statusName = typeof statusObj.name === "string" ? statusObj.name : "Unknown";
  const statusCategory = normalizeStatusCategory(typeof statusCatObj.name === "string" ? statusCatObj.name : statusName);

  const issueTypeObj = (fields.issuetype && typeof fields.issuetype === "object"
    ? fields.issuetype
    : {}) as Record<string, unknown>;
  const priorityObj = (fields.priority && typeof fields.priority === "object"
    ? fields.priority
    : {}) as Record<string, unknown>;

  const mapUser = (u: unknown): JiraUserRef | undefined => {
    if (!u || typeof u !== "object") return undefined;
    const rec = u as Record<string, unknown>;
    if (typeof rec.accountId !== "string" && typeof rec.displayName !== "string") return undefined;
    const avatars = (rec.avatarUrls && typeof rec.avatarUrls === "object" ? rec.avatarUrls : {}) as Record<string, unknown>;
    return {
      accountId: typeof rec.accountId === "string" ? rec.accountId : "unknown",
      displayName: typeof rec.displayName === "string" ? rec.displayName : "Unknown User",
      avatarUrl: typeof avatars["48x48"] === "string" ? avatars["48x48"] : undefined
    };
  };

  const rawLinks = Array.isArray(fields.issuelinks) ? fields.issuelinks : [];
  const links: IssueLinkRef[] = [];
  for (const item of rawLinks) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const typeObj = (rec.type && typeof rec.type === "object" ? rec.type : {}) as Record<string, unknown>;
    const inward = rec.inwardIssue && typeof rec.inwardIssue === "object" ? (rec.inwardIssue as Record<string, unknown>) : null;
    const outward = rec.outwardIssue && typeof rec.outwardIssue === "object" ? (rec.outwardIssue as Record<string, unknown>) : null;
    const target = inward ?? outward;
    if (!target || typeof target.key !== "string") continue;

    const direction: "inward" | "outward" = inward ? "inward" : "outward";
    const relationLabel =
      direction === "inward"
        ? typeof typeObj.inward === "string"
          ? typeObj.inward
          : "linked from"
        : typeof typeObj.outward === "string"
          ? typeObj.outward
          : "links to";
    const targetFields = (target.fields && typeof target.fields === "object" ? target.fields : {}) as Record<string, unknown>;
    const targetStatus = (targetFields.status && typeof targetFields.status === "object"
      ? targetFields.status
      : {}) as Record<string, unknown>;
    const targetStatusCat = (targetStatus.statusCategory && typeof targetStatus.statusCategory === "object"
      ? targetStatus.statusCategory
      : {}) as Record<string, unknown>;
    const targetPriority = (targetFields.priority && typeof targetFields.priority === "object"
      ? targetFields.priority
      : {}) as Record<string, unknown>;

    const targetStatusCatName = typeof targetStatusCat.name === "string" ? targetStatusCat.name : "Unknown";
    links.push({
      id: typeof rec.id === "string" ? rec.id : `${key}-${target.key}-${direction}`,
      type: typeof typeObj.name === "string" ? typeObj.name : "Relates",
      direction,
      relationLabel,
      linkedIssueKey: target.key,
      linkedIssueSummary: typeof targetFields.summary === "string" ? targetFields.summary : target.key,
      linkedIssueStatus: typeof targetStatus.name === "string" ? targetStatus.name : "Unknown",
      linkedIssueStatusCategory: normalizeStatusCategory(targetStatusCatName),
      linkedIssuePriority: typeof targetPriority.name === "string" ? targetPriority.name : undefined,
      linkedIssueUrl: buildBrowseUrl(siteUrl, `/browse/${encodeURIComponent(target.key)}`),
      isBlocker: isBlockingRelation(relationLabel)
    });
  }

  const rawComments = (fields.comment && typeof fields.comment === "object" ? fields.comment : {}) as Record<string, unknown>;
  const labels = Array.isArray(fields.labels)
    ? fields.labels.filter((l): l is string => typeof l === "string")
    : [];
  const components = Array.isArray(fields.components)
    ? fields.components
        .map((c) => (c && typeof c === "object" ? (c as Record<string, unknown>).name : undefined))
        .filter((n): n is string => typeof n === "string")
    : [];

  // Jira Flagged field (customfield_10021) or status/label heuristic
  const rawFlagged = fields.customfield_10021;
  const flagged =
    Array.isArray(rawFlagged) &&
    rawFlagged.some((v) => v && typeof v === "object" && (v as Record<string, unknown>).value === "Impediment");

  const dueDate = typeof fields.duedate === "string" ? fields.duedate : undefined;
  const resolvedAt = typeof fields.resolutiondate === "string" ? fields.resolutiondate : undefined;
  const isDone = statusCategory === "Done";

  const hasOpenInwardBlocker = links.some(
    (link) =>
      link.direction === "inward" &&
      link.relationLabel.toLowerCase().includes("blocked by") &&
      link.linkedIssueStatusCategory !== "Done"
  );
  const statusIndicatesBlocked = statusName.toLowerCase().includes("block");
  const labelIndicatesBlocked = labels.some((l) => l.toLowerCase() === "blocked");
  const isBlocked = !isDone && (flagged || hasOpenInwardBlocker || statusIndicatesBlocked || labelIndicatesBlocked);

  const dueMs = dueDate ? Date.parse(`${dueDate}T23:59:59Z`) : NaN;
  const isOverdue = !isDone && !Number.isNaN(dueMs) && nowMs > dueMs;

  const created = typeof fields.created === "string" ? fields.created : new Date(nowMs).toISOString();
  const updated = typeof fields.updated === "string" ? fields.updated : created;

  return {
    id: typeof raw.id === "string" ? raw.id : key,
    key,
    projectKey,
    summary: typeof fields.summary === "string" ? fields.summary : key,
    description: fields.description ? extractAdfText(fields.description).trim().slice(0, 1800) : undefined,
    status: statusName,
    statusCategory,
    issueType: typeof issueTypeObj.name === "string" ? issueTypeObj.name : "Task",
    priority: typeof priorityObj.name === "string" ? priorityObj.name : "Medium",
    assignee: mapUser(fields.assignee),
    reporter: mapUser(fields.reporter),
    labels,
    components,
    created,
    updated,
    dueDate,
    resolvedAt,
    url: buildBrowseUrl(siteUrl, `/browse/${encodeURIComponent(key)}`),
    links,
    commentCount: typeof rawComments.total === "number" ? rawComments.total : 0,
    flagged,
    isBlocked,
    isOverdue,
    daysSinceUpdate: daysBetween(updated, nowMs),
    daysOpen: daysBetween(created, nowMs)
  };
}

export class JiraService {
  private readonly client: JiraHttpClient;
  private readonly defaultSiteUrl?: string;

  constructor(client: JiraHttpClient = defaultJiraClient, siteUrl?: string) {
    this.client = client;
    this.defaultSiteUrl = siteUrl;
  }

  private async fetchJson<T>(
    path: string,
    init?: { method?: string; body?: string }
  ): Promise<T> {
    const res = await this.client.request(path, init);
    if (!res.ok) {
      throw mapHttpPermissionError(res.status, "Jira REST API");
    }
    if (res.status === 204) {
      return {} as T;
    }
    return (await res.json()) as T;
  }

  async getCurrentUser(): Promise<JiraUserRef> {
    const cached = readCache.get<JiraUserRef>("jira:myself");
    if (cached) return cached;

    const data = await this.fetchJson<Record<string, unknown>>("/rest/api/3/myself");
    const avatars = (data.avatarUrls && typeof data.avatarUrls === "object" ? data.avatarUrls : {}) as Record<string, unknown>;
    const user: JiraUserRef = {
      accountId: typeof data.accountId === "string" ? data.accountId : "unknown",
      displayName: typeof data.displayName === "string" ? data.displayName : "Atlassian User",
      avatarUrl: typeof avatars["48x48"] === "string" ? avatars["48x48"] : undefined
    };
    readCache.set("jira:myself", user, 5 * 60 * 1000);
    return user;
  }

  async getProjects(maxResults = 50): Promise<ProjectSummary[]> {
    const cacheKey = `jira:projects:${maxResults}`;
    const cached = readCache.get<ProjectSummary[]>(cacheKey);
    if (cached) return cached;

    const data = await this.fetchJson<{ values?: Record<string, unknown>[] }>(
      `/rest/api/3/project/search?maxResults=${Math.min(maxResults, 100)}&expand=lead`
    );
    const values = Array.isArray(data.values) ? data.values : [];
    const projects: ProjectSummary[] = values
      .filter((p) => typeof p.key === "string")
      .map((p) => {
        const lead = (p.lead && typeof p.lead === "object" ? p.lead : {}) as Record<string, unknown>;
        const avatars = (p.avatarUrls && typeof p.avatarUrls === "object" ? p.avatarUrls : {}) as Record<string, unknown>;
        return {
          id: typeof p.id === "string" ? p.id : String(p.key),
          key: String(p.key),
          name: typeof p.name === "string" ? p.name : String(p.key),
          projectTypeKey: typeof p.projectTypeKey === "string" ? p.projectTypeKey : "software",
          leadName: typeof lead.displayName === "string" ? lead.displayName : undefined,
          leadAccountId: typeof lead.accountId === "string" ? lead.accountId : undefined,
          avatarUrl: typeof avatars["48x48"] === "string" ? avatars["48x48"] : undefined,
          url: buildBrowseUrl(this.defaultSiteUrl, `/jira/software/projects/${encodeURIComponent(String(p.key))}/boards`)
        };
      });

    readCache.set(cacheKey, projects, 2 * 60 * 1000);
    return projects;
  }

  async searchIssuesByJql(jql: string, maxTotal = 100): Promise<NormalizedIssue[]> {
    const pageSize = Math.min(50, Math.max(1, maxTotal));
    const fields = [
      "summary",
      "description",
      "status",
      "issuetype",
      "priority",
      "assignee",
      "reporter",
      "labels",
      "components",
      "created",
      "updated",
      "duedate",
      "resolutiondate",
      "issuelinks",
      "comment",
      "project",
      "customfield_10021"
    ];

    const collected: NormalizedIssue[] = [];
    let nextPageToken: string | undefined;
    let safetyPages = 0;

    while (collected.length < maxTotal && safetyPages < 4) {
      safetyPages += 1;
      const bodyPayload: Record<string, unknown> = {
        jql,
        maxResults: pageSize,
        fields
      };
      if (nextPageToken) {
        bodyPayload.nextPageToken = nextPageToken;
      }

      const data = await this.fetchJson<{
        issues?: Record<string, unknown>[];
        nextPageToken?: string;
        isLast?: boolean;
      }>("/rest/api/3/search/jql", {
        method: "POST",
        body: JSON.stringify(bodyPayload)
      });

      const issues = Array.isArray(data.issues) ? data.issues : [];
      for (const raw of issues) {
        if (collected.length >= maxTotal) break;
        collected.push(normalizeRawIssue(raw, this.defaultSiteUrl));
      }

      if (data.isLast || !data.nextPageToken || issues.length === 0) {
        break;
      }
      nextPageToken = data.nextPageToken;
    }

    return collected;
  }

  async getProjectIssues(projectKey: string, maxTotal = 100): Promise<NormalizedIssue[]> {
    const safeKey = assertProjectKey(projectKey);
    const cacheKey = `jira:issues:${safeKey}:${maxTotal}`;
    const cached = readCache.get<NormalizedIssue[]>(cacheKey);
    if (cached) return cached;

    const jql = `project = "${escapeJqlString(safeKey)}" ORDER BY updated DESC`;
    const issues = await this.searchIssuesByJql(jql, maxTotal);
    readCache.set(cacheKey, issues, 45 * 1000);
    return issues;
  }

  async getIssue(issueKey: string): Promise<NormalizedIssue> {
    const safeKey = assertIssueKey(issueKey);
    const fields =
      "summary,description,status,issuetype,priority,assignee,reporter,labels,components,created,updated,duedate,resolutiondate,issuelinks,comment,project,customfield_10021";
    const data = await this.fetchJson<Record<string, unknown>>(
      `/rest/api/3/issue/${encodeURIComponent(safeKey)}?fields=${fields}`
    );
    return normalizeRawIssue(data, this.defaultSiteUrl);
  }

  async addComment(issueKey: string, commentText: string): Promise<{ id: string; issueKey: string }> {
    const safeKey = assertIssueKey(issueKey);
    const safeBody = assertSafeCommentText(commentText);

    const adf = {
      body: {
        type: "doc",
        version: 1,
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: safeBody }]
          }
        ]
      }
    };

    const result = await this.fetchJson<{ id?: string }>(
      `/rest/api/3/issue/${encodeURIComponent(safeKey)}/comment`,
      {
        method: "POST",
        body: JSON.stringify(adf)
      }
    );

    if (!result || typeof result.id !== "string") {
      throw new AppError("COMMENT_FAILED", "Jira accepted the request but did not return a comment identifier.");
    }

    readCache.invalidatePrefix("jira:issues:");
    return { id: result.id, issueKey: safeKey };
  }
}
