import { useEffect, useRef, useState } from 'react';
import { sortMentorMeetings, type ApplicationRecord } from '@hiive/shared';
import { useApp } from '../context/AppContext';
import {
  formatMeetingDateTime,
  getDefaultFutureDateTime,
  getMeetingDisplayStatus,
  getTodayLocalDate,
  scheduleMentorMeeting,
  updateMentorMeetingStatus,
} from '../lib/mentorMeetings';

export function MentorMeetingSchedulerSection({
  app,
  readOnly = false,
  autoFocus = false,
}: {
  app: ApplicationRecord;
  readOnly?: boolean;
  autoFocus?: boolean;
}) {
  const { user, adm, updateAdm, logAudit, refreshAdminState } = useApp();
  const defaults = getDefaultFutureDateTime();
  const titleRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [meetLink, setMeetLink] = useState('');
  const [date, setDate] = useState(defaults.date);
  const [time, setTime] = useState(defaults.time);
  const [durationMins, setDurationMins] = useState(45);
  const [agenda, setAgenda] = useState('');
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [err, setErr] = useState('');
  const [okMsg, setOkMsg] = useState('');

  useEffect(() => {
    if (autoFocus) {
      titleRef.current?.focus();
    }
  }, [autoFocus]);

  if (!user) return null;

  const canManage =
    !readOnly && (user.role === 'mentor' || user.role === 'admin' || user.role === 'superadmin');
  const meetings = sortMentorMeetings((adm.meetings || {})[app.ref] || []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setOkMsg('');
    setBusy(true);
    try {
      const res = await scheduleMentorMeeting({
        app,
        title,
        meetLink,
        date,
        time,
        durationMins,
        agenda,
        user,
        updateAdm,
        logAudit,
        refreshAdminState,
      });
      if (!res.ok) {
        setErr(res.error);
        return;
      }
      const nextDefaults = getDefaultFutureDateTime();
      setTitle('');
      setMeetLink('');
      setDate(nextDefaults.date);
      setTime(nextDefaults.time);
      setDurationMins(45);
      setAgenda('');
      setOkMsg('Meeting scheduled and shared with the team.');
    } finally {
      setBusy(false);
    }
  };

  const handleStatusChange = async (
    meetingId: string,
    status: 'completed' | 'cancelled'
  ) => {
    setErr('');
    setOkMsg('');
    setBusyId(meetingId);
    try {
      const res = await updateMentorMeetingStatus({
        app,
        meetingId,
        status,
        updateAdm,
        logAudit,
        refreshAdminState,
      });
      if (!res.ok) {
        setErr(res.error);
      }
    } finally {
      setBusyId('');
    }
  };

  return (
    <section
      data-section="mentor-meeting-scheduler"
      className="rounded-2xl border border-line bg-card p-5 shadow-hiive"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3 className="m-0 font-heading text-lg font-bold text-ink">
          {canManage ? 'Schedule a Meeting' : 'Meeting Schedules'}
        </h3>
        <span className="rounded-full bg-honey-soft px-2.5 py-0.5 text-xs font-bold text-honey-dk">
          {meetings.length}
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

      {okMsg && (
        <div className="mb-3 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800">
          {okMsg}
        </div>
      )}

      {canManage && (
        <form
          data-section="mentor-meeting-create-form"
          onSubmit={(e) => void handleSubmit(e)}
          className="mb-5 space-y-3 border-b border-line pb-5"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-muted">
                Meeting title <span className="text-saffron">*</span>
              </label>
              <input
                ref={titleRef}
                type="text"
                required
                placeholder="e.g. Packaging barrier testing check-in"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-honey focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-muted">
                Meeting link <span className="text-saffron">*</span>
              </label>
              <input
                type="url"
                required
                placeholder="https://meet.google.com/xxx-xxxx-xxx"
                value={meetLink}
                onChange={(e) => setMeetLink(e.target.value)}
                className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-honey focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-muted">
                Date (future) <span className="text-saffron">*</span>
              </label>
              <input
                type="date"
                required
                min={getTodayLocalDate()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-honey focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-muted">
                Time (future) <span className="text-saffron">*</span>
              </label>
              <input
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-honey focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-muted">
                Duration (mins)
              </label>
              <input
                type="number"
                min={10}
                max={480}
                value={durationMins}
                onChange={(e) => setDurationMins(Number(e.target.value) || 45)}
                className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-honey focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-muted">
                Agenda / notes (optional)
              </label>
              <input
                type="text"
                placeholder="Key points to cover"
                value={agenda}
                onChange={(e) => setAgenda(e.target.value)}
                className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-honey focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="cursor-pointer rounded-xl border border-honey bg-gradient-to-br from-honey-2 to-honey px-4 py-2 text-sm font-bold text-navy shadow-sm transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? 'Scheduling...' : 'Create Meeting'}
          </button>
        </form>
      )}

      <div data-section="mentor-scheduled-meetings" className="space-y-3">
        {meetings.length === 0 ? (
          <p className="m-0 text-sm text-muted">No meetings scheduled yet.</p>
        ) : (
          meetings.map((m) => {
            const st = getMeetingDisplayStatus(m);
            const badgeClass =
              st.tone === 'upcoming'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : st.tone === 'completed'
                  ? 'bg-honey-soft text-honey-dk border-honey-3'
                  : st.tone === 'cancelled'
                    ? 'bg-red-50 text-red-700 border-red-200'
                    : 'bg-bg text-muted border-line';
            return (
              <div
                key={m.id}
                className="rounded-xl border border-line bg-bg p-3.5 text-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-heading text-sm font-bold text-ink">{m.title}</div>
                    <div className="mt-0.5 text-xs font-semibold text-muted">
                      {formatMeetingDateTime(m.scheduledAt)} · {m.durationMins} mins · By {m.byName}
                    </div>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badgeClass}`}
                  >
                    {st.label}
                  </span>
                </div>

                {m.agenda && <p className="mt-2 mb-0 text-xs text-ink">{m.agenda}</p>}

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {m.status !== 'cancelled' && (
                    <a
                      href={m.meetLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-honey bg-gradient-to-br from-honey-2 to-honey px-3 py-1.5 text-xs font-bold text-navy no-underline transition-transform hover:-translate-y-0.5"
                    >
                      Join Meeting ↗
                    </a>
                  )}
                  {canManage && m.status === 'scheduled' && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === m.id}
                        onClick={() => void handleStatusChange(m.id, 'completed')}
                        className="cursor-pointer rounded-lg border border-line bg-card px-2.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-honey-soft disabled:opacity-50"
                      >
                        Mark completed
                      </button>
                      <button
                        type="button"
                        disabled={busyId === m.id}
                        onClick={() => void handleStatusChange(m.id, 'cancelled')}
                        className="cursor-pointer rounded-lg border border-line bg-card px-2.5 py-1.5 text-xs font-semibold text-saffron transition-colors hover:border-saffron hover:bg-honey-soft disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
