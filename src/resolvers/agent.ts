import { AppError } from "../utils/errors";
import { assertOptionalProjectKey, sanitizeSearchQuery } from "../utils/validation";
import { MCP_TOOL_CATALOG } from "../services/intelligence.service";
import { createRuntimeServices, wrapResolver } from "./runtime";

export async function askAgentResolver(req: { payload?: Record<string, unknown>; context?: unknown }) {
  return wrapResolver(async () => {
    const query = sanitizeSearchQuery(req.payload?.query, 400);
    if (!query) {
      throw new AppError("INVALID_INPUT", "Please enter a question for ShipSense AI.");
    }
    const projectKey = assertOptionalProjectKey(req.payload?.projectKey);
    const services = createRuntimeServices(req.context);
    return services.intelligence.answerAgentQuery(query, projectKey);
  });
}

export async function getMcpCatalogResolver() {
  return wrapResolver(async () => MCP_TOOL_CATALOG);
}
