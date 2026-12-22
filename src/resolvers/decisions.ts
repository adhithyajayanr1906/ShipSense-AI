import { assertSafePositiveInt, sanitizeSearchQuery } from "../utils/validation";
import { createRuntimeServices, wrapResolver } from "./runtime";

export async function searchDecisionsResolver(req: { payload?: Record<string, unknown>; context?: unknown }) {
  return wrapResolver(async () => {
    const query = sanitizeSearchQuery(req.payload?.query, 80);
    const limit = assertSafePositiveInt(req.payload?.limit, 15, 1, 30);
    const services = createRuntimeServices(req.context);
    return services.confluence.searchDecisions(query, limit);
  });
}
