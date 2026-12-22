import { kvs } from "@forge/kvs";
import type { AuditLogEntry } from "../types";

const AUDIT_LOG_KEY = "shipsense:audit-log";
const DISMISSED_KEY = "shipsense:dismissed-recommendations";
const MAX_AUDIT_ENTRIES = 100;

export class StorageService {
  private memoryAudit: AuditLogEntry[] = [];
  private memoryDismissed = new Set<string>();

  async appendAuditLog(entry: AuditLogEntry): Promise<AuditLogEntry[]> {
    try {
      const existing = (await kvs.get<AuditLogEntry[]>(AUDIT_LOG_KEY)) ?? [];
      const next = [entry, ...existing].slice(0, MAX_AUDIT_ENTRIES);
      await kvs.set(AUDIT_LOG_KEY, next);
      return next;
    } catch {
      this.memoryAudit = [entry, ...this.memoryAudit].slice(0, MAX_AUDIT_ENTRIES);
      return this.memoryAudit;
    }
  }

  async getAuditLog(): Promise<AuditLogEntry[]> {
    try {
      return (await kvs.get<AuditLogEntry[]>(AUDIT_LOG_KEY)) ?? [];
    } catch {
      return this.memoryAudit;
    }
  }

  async markDismissed(recommendationId: string): Promise<void> {
    try {
      const list = (await kvs.get<string[]>(DISMISSED_KEY)) ?? [];
      if (!list.includes(recommendationId)) {
        await kvs.set(DISMISSED_KEY, [...list, recommendationId].slice(-200));
      }
    } catch {
      this.memoryDismissed.add(recommendationId);
    }
  }

  async getDismissedIds(): Promise<Set<string>> {
    try {
      const list = (await kvs.get<string[]>(DISMISSED_KEY)) ?? [];
      return new Set(list);
    } catch {
      return new Set(this.memoryDismissed);
    }
  }
}
