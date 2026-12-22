import React, { Suspense, lazy } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AppShell } from './layouts/AppShell';
import { LoadingOrb } from './assets/BrandAssets';
import { ErrorBoundary } from './assets/ErrorBoundary';

const HomeDashboardPage = lazy(() =>
  import('./pages/HomeDashboardPage').then((m) => ({ default: m.HomeDashboardPage }))
);
const ProjectIntelligencePage = lazy(() =>
  import('./pages/ProjectIntelligencePage').then((m) => ({ default: m.ProjectIntelligencePage }))
);
const DependencyIntelligencePage = lazy(() =>
  import('./pages/DependencyIntelligencePage').then((m) => ({ default: m.DependencyIntelligencePage }))
);
const DecisionMemoryPage = lazy(() =>
  import('./pages/DecisionMemoryPage').then((m) => ({ default: m.DecisionMemoryPage }))
);
const RovoAgentPage = lazy(() =>
  import('./pages/RovoAgentPage').then((m) => ({ default: m.RovoAgentPage }))
);
const McpToolsPage = lazy(() =>
  import('./pages/McpToolsPage').then((m) => ({ default: m.McpToolsPage }))
);
const ActionCenterPage = lazy(() =>
  import('./pages/ActionCenterPage').then((m) => ({ default: m.ActionCenterPage }))
);
const RelatedWorkPage = lazy(() =>
  import('./pages/RelatedWorkPage').then((m) => ({ default: m.RelatedWorkPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

export function App() {
  return (
    <ErrorBoundary>
      <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppProvider>
          <AppShell>
            <Suspense fallback={<LoadingOrb label="Loading module..." />}>
              <Routes>
                <Route path="/" element={<HomeDashboardPage />} />
                <Route path="/intelligence" element={<ProjectIntelligencePage />} />
                <Route path="/dependencies" element={<DependencyIntelligencePage />} />
                <Route path="/decisions" element={<DecisionMemoryPage />} />
                <Route path="/agent" element={<RovoAgentPage />} />
                <Route path="/mcp" element={<McpToolsPage />} />
                <Route path="/actions" element={<ActionCenterPage />} />
                <Route path="/related-work" element={<RelatedWorkPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </AppShell>
        </AppProvider>
      </HashRouter>
    </ErrorBoundary>
  );
}

export default App;
