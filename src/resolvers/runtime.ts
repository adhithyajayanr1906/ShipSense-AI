import { ConfluenceService } from "../services/confluence.service";
import { ContextService } from "../services/context.service";
import { IntelligenceService } from "../services/intelligence.service";
import { JiraService } from "../services/jira.service";
import { StorageService } from "../services/storage.service";
import { TeamworkGraphService } from "../services/teamworkGraph.service";
import type { ResolverResponse } from "../types";
import { sanitizeErrorMessage } from "../utils/errors";
import { extractRequestContext } from "../utils/permissions";

export interface RuntimeServices {
  jira: JiraService;
  confluence: ConfluenceService;
  teamworkGraph: TeamworkGraphService;
  context: ContextService;
  storage: StorageService;
  intelligence: IntelligenceService;
  siteUrl?: string;
}

export function createRuntimeServices(context?: unknown): RuntimeServices {
  const reqCtx = extractRequestContext(context);
  const siteUrl = reqCtx.siteUrl;
  const jira = new JiraService(undefined, siteUrl);
  const confluence = new ConfluenceService(undefined, siteUrl);
  const teamworkGraph = new TeamworkGraphService();
  const contextService = new ContextService(jira, confluence, teamworkGraph);
  const storage = new StorageService();
  const intelligence = new IntelligenceService(contextService, jira, confluence, storage, siteUrl);

  return {
    jira,
    confluence,
    teamworkGraph,
    context: contextService,
    storage,
    intelligence,
    siteUrl
  };
}

export async function wrapResolver<T>(fn: () => Promise<T>): Promise<ResolverResponse<T>> {
  try {
    const data = await fn();
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: sanitizeErrorMessage(err) };
  }
}
