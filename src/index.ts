import Resolver from "@forge/resolver";
import { analyzeIssueAction } from "./actions/analyzeIssue";
import { explainDependenciesAction } from "./actions/explainDependencies";
import { findRelatedWorkAction } from "./actions/findRelatedWork";
import { getDeliveryRisksAction } from "./actions/getDeliveryRisks";
import { recommendNextAction } from "./actions/recommendNextAction";
import { askAgentResolver, getMcpCatalogResolver } from "./resolvers/agent";
import { getDashboardResolver, listProjectsResolver } from "./resolvers/dashboard";
import { searchDecisionsResolver } from "./resolvers/decisions";
import { getDependenciesResolver } from "./resolvers/dependencies";
import { analyzeIssueResolver } from "./resolvers/issueAnalysis";
import {
  dismissRecommendationResolver,
  executeRecommendationResolver,
  getAuditLogResolver
} from "./resolvers/recommendations";

const resolver = new Resolver();

resolver.define("getDashboard", getDashboardResolver);
resolver.define("listProjects", listProjectsResolver);
resolver.define("analyzeIssue", analyzeIssueResolver);
resolver.define("getDependencies", getDependenciesResolver);
resolver.define("searchDecisions", searchDecisionsResolver);
resolver.define("askAgent", askAgentResolver);
resolver.define("getMcpCatalog", getMcpCatalogResolver);
resolver.define("executeRecommendation", executeRecommendationResolver);
resolver.define("dismissRecommendation", dismissRecommendationResolver);
resolver.define("getAuditLog", getAuditLogResolver);

export const handler = resolver.getDefinitions();

export {
  analyzeIssueAction,
  findRelatedWorkAction,
  explainDependenciesAction,
  getDeliveryRisksAction,
  recommendNextAction as recommendNextActionAction
};
