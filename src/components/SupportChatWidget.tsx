import { useCallback, useEffect, useRef, useState } from 'react';
import { Cloud, ImagePlus, Minimize2, Send, X } from 'lucide-react';
import { apiFetch } from '../api.ts';
import { AuthUser, SupportMessage } from '../types.ts';

interface SupportChatWidgetProps {
  user: AuthUser | null;
  forceOpen?: boolean;
  onForceOpenConsumed?: () => void;
  refreshSignal: number;
}

const GUEST_THREAD_STORAGE_KEY = 'paeegf_support_thread_key';

function getOrCreateGuestThreadKey(): string {
  try {
    const existing = window.localStorage.getItem(GUEST_THREAD_STORAGE_KEY);
    if (existing && existing.trim()) return existing;
    const generated = `guest-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(GUEST_THREAD_STORAGE_KEY, generated);
    return generated;
  } catch {
    return 'guest-session';
  }
}

export function SupportChatWidget({
  user,
  forceOpen,
  onForceOpenConsumed,
  refreshSignal,
}: SupportChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const [threadKey, setThreadKey] = useState<string>(() =>
    user ? `user:${user.id}` : getOrCreateGuestThreadKey()
  );
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [unreadForUser, setUnreadForUser] = useState(0);
  const [draftText, setDraftText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  const loadMessages = useCallback(async () => {
    try {
      const keyParam = user ? `user:${user.id}` : getOrCreateGuestThreadKey();
      const res = await apiFetch<{
        threadKey: string;
        messages: SupportMessage[];
        collapsed: boolean;
        unreadForUser: number;
      }>(`/api/chat/messages?threadKey=${encodeURIComponent(keyParam)}`, {
        headers: { 'x-chat-thread': keyParam },
      });
      if (res.threadKey) setThreadKey(res.threadKey);
      setMessages(res.messages || []);
      setUnreadForUser(res.unreadForUser || 0);
    } catch {
      // keep silent on background poll
    }
  }, [user]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages, refreshSignal]);

  useEffect(() => {
    if (forceOpen) {
      setOpen(true);
      onForceOpenConsumed?.();
    }
  }, [forceOpen, onForceOpenConsumed]);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      if (unreadForUser > 0) {
        apiFetch('/api/chat/collapse', {
          method: 'PATCH',
          body: JSON.stringify({ threadKey, collapsed: false, markRead: true }),
        })
          .then(() => setUnreadForUser(0))
          .catch(() => {});
      }
    }
  }, [open, messages.length, unreadForUser, threadKey]);

  // Admins reply inside Admin Dashboard rather than this applicant widget
  if (user?.role === 'SUPER_ADMIN') return null;

  async function handleCollapse() {
    setOpen(false);
    try {
      await apiFetch('/api/chat/collapse', {
        method: 'PATCH',
        body: JSON.stringify({ threadKey, collapsed: true, markRead: true }),
      });
      setUnreadForUser(0);
    } catch {
      // non-blocking
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!draftText.trim() || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await apiFetch<{ threadKey: string; message: SupportMessage }>('/api/chat/messages', {
        method: 'POST',
        body: JSON.stringify({
          threadKey,
          messageText: draftText.trim(),
          senderLabel: user?.email || 'Grant Applicant',
        }),
      });
      if (res.threadKey) setThreadKey(res.threadKey);
      setMessages((prev) => [...prev, res.message]);
      setDraftText('');
    } catch (err: any) {
      setError(err.message || 'Unable to send message.');
    } finally {
      setSending(false);
    }
  }

  async function handleAttachImage(file: File) {
    setError(null);
    setSending(true);
    try {
      const reader = new FileReader();
      const dataUrl: string = await new Promise((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });
      const res = await apiFetch<{ threadKey: string; message: SupportMessage }>('/api/chat/messages', {
        method: 'POST',
        body: JSON.stringify({
          threadKey,
          messageText: draftText.trim() || `Attached screenshot: ${file.name}`,
          senderLabel: user?.email || 'Grant Applicant',
          fileName: file.name,
          mimeType: file.type,
          base64Data: dataUrl,
        }),
      });
      if (res.threadKey) setThreadKey(res.threadKey);
      setMessages((prev) => [...prev, res.message]);
      setDraftText('');
    } catch (err: any) {
      setError(err.message || 'Unable to attach screenshot.');
    } finally {
      setSending(false);
    }
  }

  const hasUnreadAlert = unreadForUser > 0;

  return (
    <div className="no-print fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {open ? (
        <div className="w-[min(22rem,calc(100vw-2rem))] rounded-3xl bento-glass shadow-2xl border border-emerald-950/20 dark:border-emerald-400/25 overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-[#0B5335] dark:bg-emerald-600 text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Cloud className="w-4 h-4 shrink-0" />
              <div className="truncate">
                <div className="text-xs font-semibold truncate">Foundation Support Desk</div>
                <div className="text-[10px] opacity-90 truncate">
                  Direct Admin Team Assistance · Collapses when done
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleCollapse}
                title="Done — Collapse to cloud icon"
                aria-label="Minimize chat"
                className="p-2 rounded-xl hover:bg-white/20 transition-colors cursor-pointer"
              >
                <Minimize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleCollapse}
                aria-label="Close chat"
                className="p-2 rounded-xl hover:bg-white/20 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-3.5 space-y-2.5 max-h-72 overflow-y-auto bg-[#F0F7F4]/92 dark:bg-[#071310]/92">
            {messages.length === 0 ? (
              <div className="rounded-2xl bento-glass-subtle p-3.5 text-xs text-[#2F4942] dark:text-stone-300 space-y-1">
                <p className="font-semibold text-[#0D1B17] dark:text-white">
                  Need help with KYC, Team Entry, or the 15-min Payment Box?
                </p>
                <p>
                  Send a message directly to the Programme Administration team. When resolved, click minimize to collapse back into the cloud icon.
                </p>
              </div>
            ) : (
              messages.map((m) => {
                const isAdmin = m.senderRole === 'SUPER_ADMIN';
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isAdmin ? 'items-start' : 'items-end'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                        isAdmin
                          ? 'bento-glass-subtle text-[#0D1B17] dark:text-stone-100'
                          : 'bg-[#0B5335] dark:bg-emerald-500 text-white dark:text-slate-950'
                      }`}
                    >
                      <div className="text-[10px] opacity-80 mb-0.5 font-medium">
                        {isAdmin ? 'Admin Team' : 'You'}
                      </div>
                      <p className="whitespace-pre-wrap">{m.messageText}</p>
                      {m.attachmentUrl && (
                        <a
                          href={m.attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="block mt-2 underline text-[11px]"
                        >
                          View Attached Image
                        </a>
                      )}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={listEndRef} />
          </div>

          {error && (
            <div className="px-3.5 py-2 text-[11px] bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-200 border-t border-red-400/30">
              {error}
            </div>
          )}

          <form
            onSubmit={handleSend}
            className="p-2.5 border-t border-emerald-950/15 dark:border-white/12 bg-white/95 dark:bg-[#0B1512]/95 flex items-center gap-2"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleAttachImage(f);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Attach screenshot (PNG/JPG)"
              aria-label="Attach screenshot"
              className="btn-secondary !min-h-9 !px-2.5 !py-2 shrink-0"
            >
              <ImagePlus className="w-4 h-4" />
            </button>
            <input
              type="text"
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              placeholder="Message support team..."
              className="flex-1 glass-input rounded-xl px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={sending || !draftText.trim()}
              aria-label="Send message"
              className="btn-primary !min-h-9 !px-3 !py-2 shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={hasUnreadAlert ? 'Unread message from Foundation Support' : 'Open support chat'}
          title={hasUnreadAlert ? 'New support message / alert!' : 'Foundation Support Cloud'}
          className={`relative w-13 h-13 rounded-full flex items-center justify-center shadow-xl border transition-all cursor-pointer ${
            hasUnreadAlert
              ? 'bg-red-600 border-red-400 text-white ring-4 ring-red-500/45 animate-pulse hover:bg-red-700'
              : 'bg-[#0B5335] border-emerald-700/40 dark:bg-emerald-500 dark:border-emerald-300/40 text-white dark:text-slate-950 hover:scale-105'
          }`}
        >
          <Cloud className="w-6 h-6" />
          {hasUnreadAlert && (
            <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-white text-red-700 text-[10px] font-bold flex items-center justify-center shadow">
              {unreadForUser}
            </span>
          )}
        </button>
      )}
    </div>
  );
}
