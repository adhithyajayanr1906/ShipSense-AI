import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AuditLogEntry, ProjectIntelligenceSnapshot } from '../types';
import {
  buildEmptyUnavailableSnapshot,
  dismissRecommendationAction,
  executeApprovedRecommendation,
  fetchAuditLog,
  fetchDashboard
} from '../services/bridge';

interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  severity: 'info' | 'warning' | 'error' | 'success';
  timestamp: string;
}

interface AppContextValue {
  snapshot: ProjectIntelligenceSnapshot | null;
  loading: boolean;
  error: string | null;
  isDemoPreview: boolean;
  selectedProjectKey: string | undefined;
  auditLog: AuditLogEntry[];
  notifications: NotificationItem[];
  selectProject: (projectKey: string) => Promise<void>;
  refresh: () => Promise<void>;
  setDemoMode: (useDemo: boolean) => Promise<void>;
  approveAndExecute: (recId: string, issueKey: string, commentBody: string) => Promise<{ ok: boolean; message: string }>;
  dismissRecommendation: (recId: string) => Promise<void>;
  pushNotification: (n: Omit<NotificationItem, 'id' | 'timestamp'>) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<ProjectIntelligenceSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDemoPreview, setIsDemoPreview] = useState(false);
  const [selectedProjectKey, setSelectedProjectKey] = useState<string | undefined>(undefined);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const pushNotification = useCallback((n: Omit<NotificationItem, 'id' | 'timestamp'>) => {
    setNotifications((prev) => [
      { ...n, id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, timestamp: new Date().toISOString() },
      ...prev
    ].slice(0, 12));
  }, []);

  const loadSnapshot = useCallback(async (projectKey?: string, forceDemo?: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchDashboard(projectKey, forceDemo);
      setSnapshot(result.snapshot);
      setIsDemoPreview(result.isDemoPreview);
      setSelectedProjectKey(result.snapshot.project?.key ?? projectKey);
      if (result.error) {
        setError(result.error);
      }
      const logs = await fetchAuditLog(result.isDemoPreview);
      if (logs.length > 0) setAuditLog(logs);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load ShipSense workspace.';
      setError(message);
      setSnapshot(buildEmptyUnavailableSnapshot(message));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSnapshot(undefined, false);
  }, [loadSnapshot]);

  const selectProject = useCallback(
    async (projectKey: string) => {
      setSelectedProjectKey(projectKey);
      await loadSnapshot(projectKey, isDemoPreview);
      pushNotification({
        title: `Switched project to ${projectKey}`,
        detail: 'Updated delivery risks, dependency graph, and evidence findings.',
        severity: 'info'
      });
    },
    [isDemoPreview, loadSnapshot, pushNotification]
  );

  const refresh = useCallback(async () => {
    await loadSnapshot(selectedProjectKey, isDemoPreview);
    pushNotification({
      title: 'Context refreshed',
      detail: 'Re-evaluated Jira issues, Confluence references, and risk rules.',
      severity: 'info'
    });
  }, [isDemoPreview, loadSnapshot, pushNotification, selectedProjectKey]);

  const setDemoMode = useCallback(
    async (useDemo: boolean) => {
      await loadSnapshot(undefined, useDemo);
    },
    [loadSnapshot]
  );

  const approveAndExecute = useCallback(
    async (recId: string, issueKey: string, commentBody: string) => {
      const res = await executeApprovedRecommendation(
        {
          recommendationId: recId,
          actionType: 'add_jira_comment',
          issueKey,
          commentBody,
          confirmed: true
        },
        isDemoPreview
      );

      if (res.entry) {
        setAuditLog((prev) => [res.entry!, ...prev]);
        setSnapshot((prev) => {
          if (!prev) return prev;
          const nextRecs = prev.recommendations.map((r) =>
            r.id === recId
              ? {
                  ...r,
                  status: 'executed' as const,
                  executedAt: res.entry!.timestamp,
                  executionMessage: res.entry!.message
                }
              : r
          );
          return {
            ...prev,
            recommendations: nextRecs,
            counts: {
              ...prev.counts,
              openRecommendations: nextRecs.filter((r) => r.status === 'pending').length
            }
          };
        });
        pushNotification({
          title: `Action executed on ${issueKey}`,
          detail: res.entry.message,
          severity: 'success'
        });
        return { ok: true, message: res.entry.message };
      }

      pushNotification({
        title: `Action failed for ${issueKey}`,
        detail: res.error ?? 'Unknown execution error',
        severity: 'error'
      });
      return { ok: false, message: res.error ?? 'Unknown execution error' };
    },
    [isDemoPreview, pushNotification]
  );

  const dismissRecommendation = useCallback(
    async (recId: string) => {
      const res = await dismissRecommendationAction(recId, isDemoPreview);
      if (res.entry) {
        setAuditLog((prev) => [res.entry!, ...prev]);
      }
      setSnapshot((prev) => {
        if (!prev) return prev;
        const nextRecs = prev.recommendations.map((r) =>
          r.id === recId ? { ...r, status: 'dismissed' as const } : r
        );
        return {
          ...prev,
          recommendations: nextRecs,
          counts: {
            ...prev.counts,
            openRecommendations: nextRecs.filter((r) => r.status === 'pending').length
          }
        };
      });
      pushNotification({
        title: 'Recommendation dismissed',
        detail: 'Recorded in audit trail.',
        severity: 'info'
      });
    },
    [isDemoPreview, pushNotification]
  );

  return (
    <AppContext.Provider
      value={{
        snapshot,
        loading,
        error,
        isDemoPreview,
        selectedProjectKey,
        auditLog,
        notifications,
        selectProject,
        refresh,
        setDemoMode,
        approveAndExecute,
        dismissRecommendation,
        pushNotification
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used inside AppProvider');
  return ctx;
}
