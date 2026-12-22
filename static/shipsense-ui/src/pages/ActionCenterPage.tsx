import React, { useState } from 'react';
import { CheckCircle2, ShieldCheck, XCircle, History } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import type { RecommendationItem } from '../types';
import { EvidenceChipList, Modal, PriorityBadge, StatusPill } from '../components/ui';
import { EmptyStateIllustration, SuccessStateIllustration } from '../assets/BrandAssets';

export function ActionCenterPage() {
  const { snapshot, auditLog, approveAndExecute, dismissRecommendation, isDemoPreview } = useAppContext();
  const [selectedRec, setSelectedRec] = useState<RecommendationItem | null>(null);
  const [editedComment, setEditedComment] = useState('');
  const [executing, setExecuting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const openApprovalModal = (rec: RecommendationItem) => {
    setSelectedRec(rec);
    setEditedComment(rec.proposedPayload?.commentBody ?? '');
    setFeedback(null);
  };

  const confirmExecute = async () => {
    if (!selectedRec?.proposedPayload?.issueKey) return;
    setExecuting(true);
    const result = await approveAndExecute(
      selectedRec.id,
      selectedRec.proposedPayload.issueKey,
      editedComment
    );
    setFeedback(result);
    setExecuting(false);
    if (result.ok) {
      setTimeout(() => setSelectedRec(null), 900);
    }
  };

  const recs = snapshot?.recommendations ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-100">Action Center</h1>
        <p className="text-sm text-slate-400 mt-1">
          Review, approve, or dismiss evidence-backed recommendations. Write actions never execute without explicit human confirmation.
        </p>
      </div>

      {recs.length === 0 ? (
        <div className="ss-card p-10 flex flex-col items-center text-center gap-3">
          <EmptyStateIllustration />
          <h3 className="text-base font-semibold text-slate-200">No pending actions</h3>
          <p className="text-xs text-slate-400">ShipSense AI found no active recommendations requiring intervention.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {recs.map((rec) => (
            <div key={rec.id} className="ss-card p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <PriorityBadge priority={rec.priority} />
                  <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                    {rec.requiresApproval ? 'Explicit Approval Required' : 'Advisory / Manual Review'}
                  </span>
                </div>
                <StatusPill status={rec.status} />
              </div>

              <h2 className="text-base font-semibold text-slate-100">{rec.title}</h2>
              <p className="text-xs text-slate-300 leading-relaxed">{rec.reason}</p>
              {rec.expectedBenefit && (
                <p className="text-xs text-emerald-300/90">
                  <strong>Expected benefit:</strong> {rec.expectedBenefit}
                </p>
              )}

              <EvidenceChipList evidence={rec.evidence} />

              {rec.executionMessage && (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
                  {rec.executionMessage}
                </div>
              )}

              {rec.status === 'pending' && (
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
                  {rec.canExecuteInJira && rec.proposedPayload ? (
                    <button
                      type="button"
                      onClick={() => openApprovalModal(rec)}
                      className="ss-btn-primary px-4 py-1.5 text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Review & Approve Action
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400 px-1">Complete manually in Jira / Confluence</span>
                  )}
                  <button
                    type="button"
                    onClick={() => void dismissRecommendation(rec.id)}
                    className="ss-btn-ghost px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Audit Trail */}
      <section className="ss-card p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <History className="w-4 h-4 text-blue-400" />
          Execution Audit Trail
        </div>
        {auditLog.length === 0 ? (
          <p className="text-xs text-slate-400 py-3">No actions executed or dismissed during this session.</p>
        ) : (
          <div className="space-y-2">
            {auditLog.map((entry) => (
              <div key={entry.id} className="rounded-lg border border-slate-800 bg-[#0B1428]/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-mono text-blue-300 mr-2">{entry.issueKey ?? 'SYSTEM'}</span>
                  <span className="text-slate-200">{entry.message}</span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {new Date(entry.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Approval Confirmation Modal */}
      <Modal
        open={Boolean(selectedRec)}
        title="Confirm Approved Jira Action"
        onClose={() => setSelectedRec(null)}
      >
        {selectedRec && (
          <div className="space-y-4">
            {feedback?.ok ? (
              <div className="flex flex-col items-center text-center py-4 gap-2">
                <SuccessStateIllustration />
                <p className="text-sm font-medium text-emerald-300">{feedback.message}</p>
              </div>
            ) : (
              <>
                <p className="text-xs text-slate-300 leading-relaxed">
                  You are about to post a comment on{' '}
                  <code className="text-blue-300 font-mono">{selectedRec.proposedPayload?.issueKey}</code>.
                  {isDemoPreview && (
                    <span className="block mt-1 text-amber-300">
                      Sandbox Preview Mode: this will simulate approval locally and will NOT modify any real Jira site.
                    </span>
                  )}
                </p>

                <div>
                  <label htmlFor="comment-preview" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Comment text (editable before posting)
                  </label>
                  <textarea
                    id="comment-preview"
                    rows={4}
                    value={editedComment}
                    onChange={(e) => setEditedComment(e.target.value)}
                    className="ss-input w-full p-3 text-xs leading-relaxed"
                  />
                </div>

                {feedback && !feedback.ok && (
                  <div className="rounded-lg border border-red-500/35 bg-red-500/10 p-2.5 text-xs text-red-200">
                    {feedback.message}
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                  <button type="button" onClick={() => setSelectedRec(null)} className="ss-btn-ghost px-4 py-2 text-xs">
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={executing || !editedComment.trim()}
                    onClick={() => void confirmExecute()}
                    className="ss-btn-primary px-4 py-2 text-xs font-medium disabled:opacity-50"
                  >
                    {executing ? 'Executing...' : 'Confirm & Execute'}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
