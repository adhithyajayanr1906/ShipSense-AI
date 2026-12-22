import api, { assumeTrustedRoute } from "@forge/api";
import type { ConfluenceDecision } from "../types";
import { mapHttpPermissionError } from "../utils/permissions";
import { escapeCqlString, isValidHttpUrl, sanitizeSearchQuery } from "../utils/validation";
import { readCache } from "../utils/cache";

export interface ConfluenceResponseLike {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}

export interface ConfluenceHttpClient {
  request(path: string, init?: { method?: string; headers?: Record<string, string> }): Promise<ConfluenceResponseLike>;
}

const defaultConfluenceClient: ConfluenceHttpClient = {
  async request(path, init) {
    const url = path.startsWith("/") ? path : `/${path}`;
    return api.asUser().requestConfluence(assumeTrustedRoute(url), {
      method: init?.method ?? "GET",
      headers: {
        Accept: "application/json",
        ...(init?.headers ?? {})
      }
    });
  }
};

const ISSUE_KEY_REGEX = /\b([A-Z][A-Z0-9_]{1,15}-\d{1,7})\b/g;

function stripHtmlTags(input: string): string {
  return input
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractIssueKeys(text: string): string[] {
  const matches = new Set<string>();
  ISSUE_KEY_REGEX.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = ISSUE_KEY_REGEX.exec(text)) !== null) {
    matches.add(m[1]);
  }
  return Array.from(matches);
}

export function classifyDecisionType(title: string, labels: string[]): ConfluenceDecision["decisionType"] {
  const hay = `${title} ${labels.join(" ")}`.toLowerCase();
  if (hay.includes("adr") || hay.includes("decision") || hay.includes("architecture")) return "adr";
  if (hay.includes("postmortem") || hay.includes("post-mortem") || hay.includes("incident") || hay.includes("rca")) return "postmortem";
  if (hay.includes("runbook") || hay.includes("playbook") || hay.includes("ops")) return "runbook";
  if (hay.includes("spec") || hay.includes("rfc") || hay.includes("design")) return "spec";
  return "documentation";
}

function buildPageUrl(siteUrl: string | undefined, webui: unknown, baseFallback?: string): string | undefined {
  if (typeof webui === "string" && webui.startsWith("http") && isValidHttpUrl(webui)) {
    return webui;
  }
  const base = siteUrl && isValidHttpUrl(siteUrl) ? siteUrl.replace(/\/+$/, "") : baseFallback;
  if (!base || typeof webui !== "string") return undefined;
  const normalizedPath = webui.startsWith("/wiki") ? webui : `/wiki${webui.startsWith("/") ? "" : "/"}${webui}`;
  return `${base}${normalizedPath}`;
}

export class ConfluenceService {
  private readonly client: ConfluenceHttpClient;
  private readonly siteUrl?: string;

  constructor(client: ConfluenceHttpClient = defaultConfluenceClient, siteUrl?: string) {
    this.client = client;
    this.siteUrl = siteUrl;
  }

  private async fetchJson<T>(path: string): Promise<T> {
    const res = await this.client.request(path);
    if (!res.ok) {
      throw mapHttpPermissionError(res.status, "Confluence API");
    }
    return (await res.json()) as T;
  }

  async searchDecisions(query: string, limit = 15): Promise<ConfluenceDecision[]> {
    const cleaned = sanitizeSearchQuery(query, 80);
    const cacheKey = `confluence:search:${cleaned}:${limit}`;
    const cached = readCache.get<ConfluenceDecision[]>(cacheKey);
    if (cached) return cached;

    const now = new Date().toISOString();
    const safeLimit = Math.min(Math.max(limit, 1), 30);

    const cqlParts = ['type = "page"'];
    if (cleaned) {
      cqlParts.push(`text ~ "${escapeCqlString(cleaned)}"`);
    }
    const cql = cqlParts.join(" AND ");

    try {
      const data = await this.fetchJson<{
        results?: Record<string, unknown>[];
        _links?: { base?: string };
      }>(`/wiki/rest/api/search?cql=${encodeURIComponent(cql)}&limit=${safeLimit}&expand=content.metadata.labels,content.version,content.space`);

      const base = data._links?.base;
      const results = Array.isArray(data.results) ? data.results : [];
      const decisions: ConfluenceDecision[] = results
        .map((item) => {
          const content = (item.content && typeof item.content === "object" ? item.content : item) as Record<string, unknown>;
          const id = typeof content.id === "string" ? content.id : typeof item.id === "string" ? item.id : "";
          const title = typeof content.title === "string" ? content.title : typeof item.title === "string" ? stripHtmlTags(item.title) : "";
          if (!id || !title) return null;

          const excerptRaw = typeof item.excerpt === "string" ? item.excerpt : "";
          const excerpt = stripHtmlTags(excerptRaw).slice(0, 420);

          const meta = (content.metadata && typeof content.metadata === "object" ? content.metadata : {}) as Record<string, unknown>;
          const labelsObj = (meta.labels && typeof meta.labels === "object" ? meta.labels : {}) as Record<string, unknown>;
          const labels = Array.isArray(labelsObj.results)
            ? labelsObj.results
                .map((l) => (l && typeof l === "object" ? (l as Record<string, unknown>).name : undefined))
                .filter((n): n is string => typeof n === "string")
            : [];

          const space = (content.space && typeof content.space === "object" ? content.space : {}) as Record<string, unknown>;
          const version = (content.version && typeof content.version === "object" ? content.version : {}) as Record<string, unknown>;
          const by = (version.by && typeof version.by === "object" ? version.by : {}) as Record<string, unknown>;
          const links = (content._links && typeof content._links === "object" ? content._links : {}) as Record<string, unknown>;
          const url = buildPageUrl(this.siteUrl, links.webui ?? item.url, base);

          const combinedText = `${title} ${excerpt} ${labels.join(" ")}`;
          const relatedIssueKeys = extractIssueKeys(combinedText);

          return {
            id,
            title,
            spaceKey: typeof space.key === "string" ? space.key : undefined,
            excerpt: excerpt || "No excerpt returned by Confluence search.",
            status: typeof content.status === "string" ? content.status : "current",
            version: typeof version.number === "number" ? version.number : undefined,
            lastModified: typeof version.when === "string" ? version.when : undefined,
            authorName: typeof by.displayName === "string" ? by.displayName : undefined,
            url,
            labels,
            decisionType: classifyDecisionType(title, labels),
            relatedIssueKeys,
            evidence: {
              sourceType: "confluence_page" as const,
              sourceId: id,
              title,
              sourceUrl: url,
              retrievedAt: now,
              excerpt: excerpt.slice(0, 180) || undefined
            }
          } as ConfluenceDecision;
        })
        .filter((d): d is ConfluenceDecision => d !== null);

      readCache.set(cacheKey, decisions, 2 * 60 * 1000);
      return decisions;
    } catch {
      // Fallback to Confluence v2 pages endpoint if CQL search scope is unavailable
      return this.listRecentPagesV2(safeLimit);
    }
  }

  async listRecentPagesV2(limit = 15): Promise<ConfluenceDecision[]> {
    const now = new Date().toISOString();
    const safeLimit = Math.min(Math.max(limit, 1), 30);
    const data = await this.fetchJson<{
      results?: Record<string, unknown>[];
      _links?: { base?: string };
    }>(`/wiki/api/v2/pages?limit=${safeLimit}&sort=-modified-date`);

    const base = data._links?.base;
    const results = Array.isArray(data.results) ? data.results : [];
    return results
      .map((page) => {
        const id = typeof page.id === "string" ? page.id : "";
        const title = typeof page.title === "string" ? page.title : "";
        if (!id || !title) return null;
        const version = (page.version && typeof page.version === "object" ? page.version : {}) as Record<string, unknown>;
        const links = (page._links && typeof page._links === "object" ? page._links : {}) as Record<string, unknown>;
        const url = buildPageUrl(this.siteUrl, links.webui, base);
        return {
          id,
          title,
          spaceId: typeof page.spaceId === "string" ? page.spaceId : undefined,
          excerpt: "Retrieved via Confluence REST API v2 page index. Open source page for full content.",
          status: typeof page.status === "string" ? page.status : "current",
          version: typeof version.number === "number" ? version.number : undefined,
          lastModified: typeof version.createdAt === "string" ? version.createdAt : undefined,
          url,
          labels: [],
          decisionType: classifyDecisionType(title, []),
          relatedIssueKeys: extractIssueKeys(title),
          evidence: {
            sourceType: "confluence_page" as const,
            sourceId: id,
            title,
            sourceUrl: url,
            retrievedAt: now
          }
        } as ConfluenceDecision;
      })
      .filter((d): d is ConfluenceDecision => d !== null);
  }
}
