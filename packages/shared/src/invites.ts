import { teamSizeRange } from './rules.js';
import type { ApplicationRecord, InviteStatus, TeamMember } from './types.js';

export type InviteDecision = 'accepted' | 'declined';

export interface TeamInviteSummary {
  total: number;
  accepted: number;
  pending: number;
  declined: number;
  minMembers: number;
  maxMembers: number;
  sizeValid: boolean;
  status: 'pending' | 'complete' | 'declined';
}

export interface PendingTeamInvite {
  app: ApplicationRecord;
  member: TeamMember;
  memberIndex: number;
  lead: TeamMember | undefined;
}

export interface NewTeamMemberInput {
  name: string;
  email: string;
  mobile?: string;
  org?: string;
  role?: string;
}

export function normalizeInviteEmail(email: string): string {
  return String(email || '').trim().toLowerCase();
}

export function getMemberInviteStatus(
  member: TeamMember,
  app?: Pick<ApplicationRecord, 'inviteCompletion'>
): InviteStatus {
  if (member.lead) return 'accepted';
  if (
    member.inviteStatus === 'accepted' ||
    member.inviteStatus === 'pending' ||
    member.inviteStatus === 'declined'
  ) {
    return member.inviteStatus;
  }
  return app?.inviteCompletion === 'pending' ? 'pending' : 'accepted';
}

export function initializeTeamInvites(
  members: TeamMember[],
  submittedAt = new Date().toISOString()
): TeamMember[] {
  return (members || []).map((member, index) => {
    const isLead = Boolean(member.lead || index === 0);
    if (isLead) {
      return {
        ...member,
        lead: index === 0 ? true : Boolean(member.lead),
        inviteStatus: 'accepted',
        inviteRespondedAt: member.inviteRespondedAt || submittedAt,
      };
    }
    const existingStatus =
      member.inviteStatus === 'accepted' || member.inviteStatus === 'declined'
        ? member.inviteStatus
        : 'pending';
    return {
      ...member,
      lead: false,
      inviteStatus: existingStatus,
      ...(member.inviteRespondedAt ? { inviteRespondedAt: member.inviteRespondedAt } : {}),
    };
  });
}

export function getTeamInviteSummary(
  app: Pick<ApplicationRecord, 'members' | 'inviteCompletion'> & { hack?: string; cat?: string }
): TeamInviteSummary {
  const members = app.members || [];
  let accepted = 0;
  let pending = 0;
  let declined = 0;

  for (const member of members) {
    const status = getMemberInviteStatus(member, app);
    if (status === 'accepted') accepted += 1;
    else if (status === 'declined') declined += 1;
    else pending += 1;
  }

  const [minMembers, maxMembers] = app.hack
    ? teamSizeRange(app.hack, app.cat)
    : [1, Math.max(4, members.length || 4)];
  const sizeValid = !app.hack || (members.length >= minMembers && members.length <= maxMembers);

  let status: 'pending' | 'complete' | 'declined' = 'complete';
  if (declined > 0) status = 'declined';
  else if (pending > 0 || !sizeValid || app.inviteCompletion === 'pending') status = 'pending';

  return {
    total: members.length,
    accepted,
    pending,
    declined,
    minMembers,
    maxMembers,
    sizeValid,
    status,
  };
}

export function isRegistrationComplete(
  app: Pick<ApplicationRecord, 'members' | 'inviteCompletion'> & { hack?: string; cat?: string }
): boolean {
  return getTeamInviteSummary(app).status === 'complete';
}

export function isTeamLeadUser(
  app: Pick<ApplicationRecord, 'members'>,
  email: string
): boolean {
  const target = normalizeInviteEmail(email);
  if (!target) return false;
  const members = app.members || [];
  const lead = members.find((m) => m.lead) || members[0];
  return Boolean(lead && normalizeInviteEmail(lead.email) === target);
}

export function canModifyApplicationMembers(
  app: Pick<ApplicationRecord, 'members' | 'inviteCompletion' | 'status'> & { hack?: string; cat?: string },
  email: string
): boolean {
  return isTeamLeadUser(app, email) && app.status === 'submitted' && !isRegistrationComplete(app);
}

export function hasDeclinedInviteInApplication(
  app: Pick<ApplicationRecord, 'members' | 'inviteCompletion'>,
  email: string
): boolean {
  const target = normalizeInviteEmail(email);
  if (!target) return false;
  return (app.members || []).some(
    (m) =>
      !m.lead &&
      normalizeInviteEmail(m.email) === target &&
      getMemberInviteStatus(m, app) === 'declined'
  );
}

export function hasActiveMembershipInApplication(
  app: Pick<ApplicationRecord, 'members' | 'inviteCompletion'>,
  email: string
): boolean {
  const target = normalizeInviteEmail(email);
  if (!target) return false;
  return (app.members || []).some(
    (m) =>
      normalizeInviteEmail(m.email) === target &&
      (Boolean(m.lead) || getMemberInviteStatus(m, app) !== 'declined')
  );
}

export function hasActiveMembershipInHackathon(
  apps: ApplicationRecord[],
  hackId: string,
  email: string
): boolean {
  const target = normalizeInviteEmail(email);
  if (!target) return false;
  return apps.some(
    (app) =>
      app.hack === hackId &&
      !app.sample &&
      hasActiveMembershipInApplication(app, target)
  );
}

export function findHackathonAppForUser(
  apps: ApplicationRecord[],
  hackId: string,
  email: string
): { activeApp?: ApplicationRecord; declinedApp?: ApplicationRecord } {
  const target = normalizeInviteEmail(email);
  if (!target) return {};
  let activeApp: ApplicationRecord | undefined;
  let declinedApp: ApplicationRecord | undefined;

  for (const app of apps) {
    if (app.hack !== hackId || app.sample) continue;
    if (!activeApp && hasActiveMembershipInApplication(app, target)) {
      activeApp = app;
    }
    if (!declinedApp && hasDeclinedInviteInApplication(app, target)) {
      declinedApp = app;
    }
  }

  return { activeApp, declinedApp };
}

export function getPendingInvitesForUser(
  email: string,
  apps: ApplicationRecord[]
): PendingTeamInvite[] {
  const target = normalizeInviteEmail(email);
  if (!target) return [];

  const result: PendingTeamInvite[] = [];
  for (const app of apps) {
    const members = app.members || [];
    const lead = members.find((m) => m.lead) || members[0];
    members.forEach((member, memberIndex) => {
      if (member.lead) return;
      if (normalizeInviteEmail(member.email) !== target) return;
      if (getMemberInviteStatus(member, app) === 'pending') {
        result.push({ app, member, memberIndex, lead });
      }
    });
  }
  return result;
}

export function applyInviteResponse(
  app: ApplicationRecord,
  email: string,
  decision: InviteDecision,
  respondedAt = new Date().toISOString()
): { updatedApp: ApplicationRecord; memberIndex: number; changed: boolean } {
  const target = normalizeInviteEmail(email);
  const members = app.members || [];
  let memberIndex = members.findIndex(
    (m) =>
      !m.lead &&
      normalizeInviteEmail(m.email) === target &&
      getMemberInviteStatus(m, app) === 'pending'
  );
  if (memberIndex === -1) {
    memberIndex = members.findIndex(
      (m) => !m.lead && normalizeInviteEmail(m.email) === target
    );
  }
  if (memberIndex === -1) {
    return { updatedApp: app, memberIndex: -1, changed: false };
  }

  const nextMembers = members.map((member, index) => {
    const resolvedStatus = index === memberIndex ? decision : getMemberInviteStatus(member, app);
    return {
      ...member,
      inviteStatus: resolvedStatus,
      ...(index === memberIndex
        ? { inviteRespondedAt: respondedAt }
        : member.inviteRespondedAt
          ? { inviteRespondedAt: member.inviteRespondedAt }
          : {}),
    };
  });

  const complete = isRegistrationComplete({
    hack: app.hack,
    cat: app.cat,
    members: nextMembers,
  });
  const updatedApp: ApplicationRecord = {
    ...app,
    members: nextMembers,
    inviteCompletion: complete ? 'complete' : 'pending',
  };

  return { updatedApp, memberIndex, changed: true };
}

export function addTeamMemberToApplication(
  app: ApplicationRecord,
  input: NewTeamMemberInput
): { ok: true; updatedApp: ApplicationRecord; addedMember: TeamMember } | { ok: false; error: string } {
  if (app.status !== 'submitted' || isRegistrationComplete(app)) {
    return {
      ok: false,
      error: 'All team members have already verified. Registration is marked Final Submission and locked.',
    };
  }

  const name = String(input.name || '').trim();
  const email = String(input.email || '').trim();
  if (!name) {
    return { ok: false, error: 'Please enter the team member name.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  const [, maxMembers] = teamSizeRange(app.hack, app.cat);
  const currentMembers = (app.members || []).map((m) => ({
    ...m,
    inviteStatus: getMemberInviteStatus(m, app),
  }));
  if (currentMembers.length >= maxMembers) {
    return {
      ok: false,
      error: `Maximum team size (${maxMembers} members) reached.`,
    };
  }

  const normEmail = normalizeInviteEmail(email);
  if (currentMembers.some((m) => normalizeInviteEmail(m.email) === normEmail)) {
    return {
      ok: false,
      error: 'A team member with this email already exists on the team.',
    };
  }

  const addedMember: TeamMember = {
    name,
    email,
    mobile: String(input.mobile || '').trim(),
    org: String(input.org || '').trim(),
    role: String(input.role || '').trim(),
    lead: false,
    cv: '',
    cvt: '',
    li: '',
    idt: '',
    idf: '',
    addr: '',
    inviteStatus: 'pending',
  };

  const updatedApp: ApplicationRecord = {
    ...app,
    members: [...currentMembers, addedMember],
    inviteCompletion: 'pending',
  };

  return { ok: true, updatedApp, addedMember };
}

export function removeTeamMemberFromApplication(
  app: ApplicationRecord,
  memberIndex: number
): { ok: true; updatedApp: ApplicationRecord; removedMember: TeamMember } | { ok: false; error: string } {
  if (app.status !== 'submitted' || isRegistrationComplete(app)) {
    return {
      ok: false,
      error: 'All team members have already verified. Registration is marked Final Submission and locked.',
    };
  }

  const currentMembers = (app.members || []).map((m) => ({
    ...m,
    inviteStatus: getMemberInviteStatus(m, app),
  }));
  if (!Number.isInteger(memberIndex) || memberIndex < 0 || memberIndex >= currentMembers.length) {
    return { ok: false, error: 'Selected team member was not found.' };
  }

  const target = currentMembers[memberIndex];
  if (target.lead || memberIndex === 0) {
    return { ok: false, error: 'The Team Lead cannot be removed.' };
  }

  const nextMembers = currentMembers.filter((_, idx) => idx !== memberIndex);
  const complete = isRegistrationComplete({
    hack: app.hack,
    cat: app.cat,
    members: nextMembers,
  });

  const updatedApp: ApplicationRecord = {
    ...app,
    members: nextMembers,
    inviteCompletion: complete ? 'complete' : 'pending',
  };

  return { ok: true, updatedApp, removedMember: target };
}
