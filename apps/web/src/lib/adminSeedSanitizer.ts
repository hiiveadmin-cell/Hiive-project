import type { AdminState } from '@hiive/shared';

export function stripHardcodedSampleMentors(state: AdminState): AdminState {
  const realMentors = (state.mentors || []).filter((m) => !m.sample);
  const validMentorIds = new Set(realMentors.map((m) => m.id));
  const users = (state.users || []).map((u) =>
    u.mentorId && !validMentorIds.has(u.mentorId) ? { ...u, mentorId: undefined } : u
  );
  return {
    ...state,
    mentors: realMentors,
    users,
  };
}
