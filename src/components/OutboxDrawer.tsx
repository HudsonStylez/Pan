import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Check, Copy, Mail, Send, X } from 'lucide-react';
import { apiFetch } from '../api.ts';
import { AuthUser, OutboxMessage } from '../types.ts';
import { FeedbackToast } from './FeedbackToast.tsx';

interface OutboxDrawerProps {
  open: boolean;
  user: AuthUser;
  onClose: () => void;
  onVerifiedFromOutbox?: () => void;
}

export function OutboxDrawer({
  open,
  user,
  onClose,
  onVerifiedFromOutbox,
}: OutboxDrawerProps) {
  const [messages, setMessages] = useState<OutboxMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editSubject, setEditSubject] = useState('');
  const [editBody, setEditBody] = useState('');
  const [editRecipient, setEditRecipient] = useState('');

  const isAdmin = user.role === 'SUPER_ADMIN';

  const loadMessages = useCallback(async () => {
    if (!open) return;
    setLoading(true);
    try {
      const res = await apiFetch<{ messages: OutboxMessage[] }>('/api/outbox');
      setMessages(res.messages);
    } catch (err: any) {
      setFeedback(err.message || 'Unable to load outbox messages.');
    } finally {
      setLoading(false);
    }
  }, [open]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  async function handleVerifyFromOutbox(msg: OutboxMessage) {
    const token = msg.payloadJson?.token;
    if (!token) return;
    setFeedback(null);
    try {
      await apiFetch('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ token }),
      });
      setFeedback('Account email verified via inbox verification link.');
      onVerifiedFromOutbox?.();
      await loadMessages();
    } catch (err: any) {
      setFeedback(err.message || 'Verification failed.');
    }
  }

  function handleCopy(msg: OutboxMessage) {
    const text = `To: ${msg.recipientEmail}\nSubject: ${msg.subject}\n\n${msg.bodyText}${
      msg.actionUrl ? `\nLink: ${msg.actionUrl}` : ''
    }`;
    navigator.clipboard?.writeText(text);
    setCopiedId(msg.id);
    window.setTimeout(() => setCopiedId(null), 1500);
  }

  function startEdit(msg: OutboxMessage) {
    setEditingId(msg.id);
    setEditRecipient(msg.recipientEmail);
    setEditSubject(msg.subject);
    setEditBody(msg.bodyText);
  }

  async function handleSaveEdit(id: number) {
    setFeedback(null);
    try {
      await apiFetch(`/api/admin/outbox/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          recipientEmail: editRecipient,
          subject: editSubject,
          bodyText: editBody,
        }),
      });
      setEditingId(null);
      setFeedback(`Outbox message #${id} saved.`);
      await loadMessages();
    } catch (err: any) {
      setFeedback(err.message);
    }
  }

  async function handleManualDispatch(id: number) {
    setFeedback(null);
    try {
      await apiFetch(`/api/admin/outbox/${id}/dispatch`, { method: 'POST' });
      setFeedback(`Outbox message #${id} manually sent & audit logged.`);
      await loadMessages();
    } catch (err: any) {
      setFeedback(err.message);
    }
  }

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Official Programme Outbox"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-[#EAF3F0]/96 dark:bg-[#071310]/96 backdrop-blur-2xl h-full flex flex-col border-l border-emerald-950/15 dark:border-emerald-400/20"
      >
        <div className="px-6 py-4 bento-glass border-b border-emerald-950/15 dark:border-white/12 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary !min-h-8 !px-2.5 !py-1 !text-xs shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
            <Mail className="w-4 h-4 text-[#0B5335] dark:text-emerald-300 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#0D1B17] dark:text-white truncate">
                {isAdmin ? 'Admin Programme Outbox' : 'Messages & Official Receipts'}
              </h2>
              <div className="text-xs text-[#2F4942] dark:text-stone-300 truncate">
                {isAdmin
                  ? 'Edit, copy, or manually resend verification links, receipts, or notices.'
                  : 'Verification links, payment updates, and official Foundation receipts.'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary !min-h-9 !px-2.5 !py-1.5 shrink-0"
            aria-label="Close Messages Drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <FeedbackToast
          feedback={feedback ? { type: 'info', text: feedback } : null}
          onDismiss={() => setFeedback(null)}
        />

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {loading ? (
            <div className="text-xs text-[#2F4942] dark:text-stone-300">
              Loading your messages and receipts...
            </div>
          ) : messages.length === 0 ? (
            <div className="bento-glass rounded-2xl p-6 text-xs text-[#2F4942] dark:text-stone-300">
              No messages or official receipts have been sent to your account yet.
            </div>
          ) : (
            messages.map((msg) => {
              const isEditing = editingId === msg.id;
              return (
                <div key={msg.id} className="bento-glass rounded-2xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#2F4942] dark:text-stone-400 border-b border-emerald-950/12 dark:border-white/10 pb-2">
                    <span>
                      #{msg.id} · {msg.category} · {msg.recipientEmail}
                    </span>
                    <span
                      className={
                        msg.status === 'DISPATCHED'
                          ? 'text-[#0B5335] dark:text-emerald-300 font-semibold'
                          : 'text-[#92400E] dark:text-amber-300 font-semibold'
                      }
                    >
                      {msg.status} · {new Date(msg.createdAt).toLocaleString()}
                    </span>
                  </div>

                  {isEditing ? (
                    <div className="space-y-3">
                      <input
                        value={editRecipient}
                        onChange={(e) => setEditRecipient(e.target.value)}
                        className="w-full glass-input rounded-xl px-3 py-1.5 text-xs font-mono"
                      />
                      <input
                        value={editSubject}
                        onChange={(e) => setEditSubject(e.target.value)}
                        className="w-full glass-input rounded-xl px-3 py-1.5 text-xs font-semibold"
                      />
                      <textarea
                        rows={5}
                        value={editBody}
                        onChange={(e) => setEditBody(e.target.value)}
                        className="w-full glass-input rounded-xl px-3 py-2 text-xs leading-relaxed"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(msg.id)}
                          className="btn-primary !min-h-9 !px-3.5 !py-1.5 !text-xs"
                        >
                          Save Edits
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="btn-secondary !min-h-9 !px-3 !py-1.5 !text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <h3 className="text-sm font-semibold text-[#0D1B17] dark:text-white">
                        {msg.subject}
                      </h3>
                      <pre className="whitespace-pre-wrap font-sans text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed bento-glass-subtle rounded-xl p-3">
                        {msg.bodyText}
                      </pre>
                    </>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {msg.category === 'VERIFICATION' &&
                        msg.payloadJson?.token &&
                        !user.emailVerified &&
                        msg.userId === user.id && (
                          <button
                            type="button"
                            onClick={() => handleVerifyFromOutbox(msg)}
                            className="btn-primary !min-h-9 !px-3.5 !py-1.5 !text-xs"
                          >
                            Verify Email Address
                          </button>
                        )}
                      <button
                        type="button"
                        onClick={() => handleCopy(msg)}
                        className="btn-secondary !min-h-9 !px-3 !py-1.5 !text-xs"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#0B5335] dark:text-emerald-300" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copy Email
                          </>
                        )}
                      </button>
                    </div>

                    {isAdmin && !isEditing && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(msg)}
                          className="btn-secondary !min-h-9 !px-3 !py-1.5 !text-xs"
                        >
                          Edit Text
                        </button>
                        <button
                          type="button"
                          onClick={() => handleManualDispatch(msg.id)}
                          className="btn-amber !min-h-9 !px-3 !py-1.5 !text-xs"
                        >
                          <Send className="w-3 h-3" />
                          Manual Dispatch
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
