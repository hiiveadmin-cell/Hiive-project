import { Router } from 'express';
import {
  buildAutoSessionFromMeeting,
  canPostMentorChat,
  inScope,
  isSameAutoSession,
  sortMentorMeetings,
  validateFutureIsoTimestamp,
  validateMeetLink,
  type MentorChatMessage,
  type MentorMeeting,
} from '@hiive/shared';
import { dataStore } from '../services/dataStore.js';
import { persistMentoringSessionInSupabase } from '../services/mentorAssignmentStore.js';
import {
  createChatId,
  createMeetingId,
  persistMentorChatInSupabase,
  persistMentorMeetingInSupabase,
  removeAutoLoggedSessionInSupabase,
  updateMentorMeetingStatusInSupabase,
} from '../services/mentorMeetingStore.js';

export const mentorMeetingsRouter = Router();

const param = (v: string | string[] | undefined): string => (Array.isArray(v) ? v[0] || '' : v || '');

mentorMeetingsRouter.post('/apps/:ref/meetings', async (req, res) => {
  const u = req.user!;
  if (u.role !== 'mentor' && u.role !== 'admin' && u.role !== 'superadmin') {
    res.status(403).json({ error: 'Only mentors or admins can schedule mentoring meetings.' });
    return;
  }

  const ref = param(req.params.ref);
  await dataStore.syncApplicationsFromSupabase();
  const state = dataStore.getState();
  const app = state.apps.find((a) => a.ref === ref);
  if (!app || !inScope(app, u)) {
    res.status(404).json({ error: 'Application not found or out of scope.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const title = String(body.title || '').trim();
  if (title.length < 2 || title.length > 140) {
    res.status(400).json({ error: 'Enter a meeting title between 2 and 140 characters.' });
    return;
  }

  const linkRes = validateMeetLink(String(body.meetLink || ''));
  if (!linkRes.ok) {
    res.status(400).json({ error: linkRes.error });
    return;
  }

  const timeRes = validateFutureIsoTimestamp(String(body.scheduledAt || ''));
  if (!timeRes.ok) {
    res.status(400).json({ error: timeRes.error });
    return;
  }

  const durationMins = Math.min(480, Math.max(10, Math.round(Number(body.durationMins) || 45)));
  const agenda = String(body.agenda || '').trim().slice(0, 1000);

  const meeting: MentorMeeting = {
    id: createMeetingId(),
    ref: app.ref,
    mid: u.mentorId || app.mentors?.[0]?.id || u.id,
    by: u.id,
    byName: u.name || u.email,
    title,
    meetLink: linkRes.url,
    scheduledAt: timeRes.iso,
    durationMins,
    agenda,
    status: 'scheduled',
    createdAt: new Date().toISOString(),
  };

  try {
    await persistMentorMeetingInSupabase(meeting, u);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to schedule meeting.' });
    return;
  }

  const autoSession = buildAutoSessionFromMeeting(meeting);
  try {
    await persistMentoringSessionInSupabase(app.ref, autoSession, u);
  } catch {
    void 0;
  }

  state.meetings = state.meetings || {};
  state.meetings[app.ref] = sortMentorMeetings([meeting, ...(state.meetings[app.ref] || [])]);
  state.sessions[app.ref] = state.sessions[app.ref] || [];
  if (!state.sessions[app.ref].some((s) => isSameAutoSession(s, meeting))) {
    state.sessions[app.ref].unshift(autoSession);
    state.sessions[app.ref].sort((x, y) => y.date.localeCompare(x.date));
  }
  dataStore.logAudit(u.id, 'Scheduled mentor meeting', `${app.ref} · ${title} (${timeRes.iso})`);
  res.status(201).json({
    meeting,
    meetings: state.meetings[app.ref],
    sessions: state.sessions[app.ref],
  });
});

mentorMeetingsRouter.patch('/apps/:ref/meetings/:meetingId', async (req, res) => {
  const u = req.user!;
  if (u.role !== 'mentor' && u.role !== 'admin' && u.role !== 'superadmin') {
    res.status(403).json({ error: 'Only mentors or admins can update meetings.' });
    return;
  }

  const ref = param(req.params.ref);
  const meetingId = param(req.params.meetingId);
  const nextStatus = String((req.body || {}).status || '');
  if (nextStatus !== 'completed' && nextStatus !== 'cancelled' && nextStatus !== 'scheduled') {
    res.status(400).json({ error: 'Invalid meeting status.' });
    return;
  }

  await dataStore.syncApplicationsFromSupabase();
  const state = dataStore.getState();
  const app = state.apps.find((a) => a.ref === ref);
  if (!app || !inScope(app, u)) {
    res.status(404).json({ error: 'Application not found or out of scope.' });
    return;
  }

  state.meetings = state.meetings || {};
  const list = state.meetings[app.ref] || [];
  const meeting = list.find((m) => m.id === meetingId);
  if (!meeting) {
    res.status(404).json({ error: 'Meeting not found.' });
    return;
  }

  try {
    await updateMentorMeetingStatusInSupabase(meetingId, nextStatus);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update meeting.' });
    return;
  }

  meeting.status = nextStatus;
  state.meetings[app.ref] = sortMentorMeetings(list);
  state.sessions[app.ref] = state.sessions[app.ref] || [];
  if (nextStatus === 'cancelled') {
    state.sessions[app.ref] = state.sessions[app.ref].filter((s) => !isSameAutoSession(s, meeting));
    await removeAutoLoggedSessionInSupabase(app.ref, meeting);
  } else if (!state.sessions[app.ref].some((s) => isSameAutoSession(s, meeting))) {
    const autoSession = buildAutoSessionFromMeeting(meeting);
    state.sessions[app.ref].unshift(autoSession);
    state.sessions[app.ref].sort((x, y) => y.date.localeCompare(x.date));
    try {
      await persistMentoringSessionInSupabase(app.ref, autoSession, u);
    } catch {
      void 0;
    }
  }
  dataStore.logAudit(u.id, `Marked mentor meeting ${nextStatus}`, `${app.ref} · ${meeting.title}`);
  res.json({
    meeting,
    meetings: state.meetings[app.ref],
    sessions: state.sessions[app.ref],
  });
});

mentorMeetingsRouter.post('/apps/:ref/mentor-chats', async (req, res) => {
  const u = req.user!;
  const ref = param(req.params.ref);

  await dataStore.syncApplicationsFromSupabase();
  const state = dataStore.getState();
  const app = state.apps.find((a) => a.ref === ref);
  if (!app) {
    res.status(404).json({ error: 'Application not found.' });
    return;
  }
  if (!canPostMentorChat(u.role, app, u.email, u.mentorId)) {
    res.status(403).json({ error: 'You are not permitted to post follow-ups for this team.' });
    return;
  }

  const message = String((req.body || {}).message || '').trim();
  if (!message || message.length > 2000) {
    res.status(400).json({ error: 'Enter a message between 1 and 2000 characters.' });
    return;
  }

  const chat: MentorChatMessage = {
    id: createChatId(),
    ref: app.ref,
    senderId: u.id,
    senderName: u.name || u.email,
    senderRole: u.role,
    message,
    createdAt: new Date().toISOString(),
  };

  try {
    await persistMentorChatInSupabase(chat, u);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save message.' });
    return;
  }

  state.mentorChats = state.mentorChats || {};
  state.mentorChats[app.ref] = [...(state.mentorChats[app.ref] || []), chat];
  dataStore.logAudit(u.id, 'Posted mentor follow-up', `${app.ref} · ${u.role}`);
  res.status(201).json({ chat, mentorChats: state.mentorChats[app.ref] });
});
