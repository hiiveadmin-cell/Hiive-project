import { useState } from 'react';
import { canPostMentorChat, ROLES, type ApplicationRecord } from '@hiive/shared';
import { useApp } from '../context/AppContext';
import { formatMeetingDateTime, postMentorChatMessage } from '../lib/mentorMeetings';

export function MentorFollowupChatSection({
  app,
  title = 'Follow-ups & Chat',
  emptyText = 'No follow-ups or chat messages yet.',
  placeholder = 'Write a follow-up, note, or question...',
}: {
  app: ApplicationRecord;
  title?: string;
  emptyText?: string;
  placeholder?: string;
}) {
  const { user, adm, updateAdm, logAudit, refreshAdminState } = useApp();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  if (!user) return null;

  const chats = (adm.mentorChats || {})[app.ref] || [];
  const canPost = canPostMentorChat(user.role, app, user.email, user.mentorId);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const res = await postMentorChatMessage({
        app,
        message,
        user,
        updateAdm,
        logAudit,
        refreshAdminState,
      });
      if (!res.ok) {
        setErr(res.error);
        return;
      }
      setMessage('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      data-section="mentor-followup-chat"
      className="rounded-2xl border border-line bg-card p-5 shadow-hiive"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3 className="m-0 font-heading text-lg font-bold text-ink">{title}</h3>
        <span className="rounded-full bg-honey-soft px-2.5 py-0.5 text-xs font-bold text-honey-dk">
          {chats.length}
        </span>
      </div>

      {err && (
        <div
          role="alert"
          className="mb-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700"
        >
          {err}
        </div>
      )}

      <div className="mb-4 max-h-80 space-y-2.5 overflow-y-auto pr-1">
        {chats.length === 0 ? (
          <p className="m-0 text-sm text-muted">{emptyText}</p>
        ) : (
          chats.map((c) => {
            const isMine = c.senderId === user.id;
            return (
              <div
                key={c.id}
                className={`rounded-xl border p-3 text-sm ${
                  isMine
                    ? 'border-honey-3 bg-honey-soft'
                    : 'border-line bg-bg'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <strong className="font-heading text-xs font-bold text-ink">
                      {c.senderName}
                    </strong>
                    <span className="rounded-full border border-line bg-card px-2 py-0.5 text-[10px] font-bold text-muted">
                      {ROLES[c.senderRole] || c.senderRole}
                    </span>
                  </div>
                  <span className="text-[11px] text-muted">
                    {formatMeetingDateTime(c.createdAt)}
                  </span>
                </div>
                <p className="mt-1.5 mb-0 whitespace-pre-wrap text-ink">{c.message}</p>
              </div>
            );
          })
        )}
      </div>

      {canPost && (
        <form onSubmit={(e) => void handleSend(e)} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            placeholder={placeholder}
            value={message}
            maxLength={2000}
            onChange={(e) => setMessage(e.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-honey focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || !message.trim()}
            className="shrink-0 cursor-pointer rounded-xl border border-honey bg-gradient-to-br from-honey-2 to-honey px-4 py-2 text-sm font-bold text-navy shadow-sm transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? 'Sending...' : 'Send'}
          </button>
        </form>
      )}
    </section>
  );
}
