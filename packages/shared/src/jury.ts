import type { AdminUser, JuryMemberRecord } from './types.js';

export const SEEDED_JURY_IDS = new Set(['u3', 'u4', 'u5', 'u6', 'u7', 'u8']);

export const JURY_ST: Record<string, [string, string]> = {
  pending: ['Pending review', 'soon'],
  approved: ['Approved', 'open'],
  rejected: ['Rejected', 'bad'],
};

export const JURY_REJ = [
  'Domain expertise not aligned with the hackathon',
  'Credentials or ID documents could not be verified',
  'Conflict of interest with participating teams',
  'Incomplete jury application',
  'Other',
] as const;

export function findJuryRecordForUser(
  user: AdminUser | null | undefined,
  juryMembers: JuryMemberRecord[] = []
): JuryMemberRecord | undefined {
  if (!user || user.role !== 'jury') return undefined;
  const cleanEmail = user.email.trim().toLowerCase();
  return juryMembers.find(
    (j) =>
      (user.juryId && j.id === user.juryId) ||
      j.email.trim().toLowerCase() === cleanEmail
  );
}

export function isJuryAccountVerified(
  user: AdminUser | null | undefined,
  juryMembers: JuryMemberRecord[] = []
): boolean {
  if (!user || user.role !== 'jury') return true;
  const record = findJuryRecordForUser(user, juryMembers);
  if (record) {
    return record.status === 'approved';
  }
  return (
    SEEDED_JURY_IDS.has(user.id) &&
    user.email.trim().toLowerCase().endsWith('@hiive.demo')
  );
}
