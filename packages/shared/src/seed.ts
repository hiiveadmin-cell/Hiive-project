import { CRIT, TEAM_SIZE } from './rules.js';
import { buildDefaultRubricsMap } from './scoringMetrics.js';
import type {
  AdminState,
  AdminUser,
  ApplicationRecord,
  EvalRound,
  JuryScoreEntry,
  MentorRecord,
  MentoringSession,
} from './types.js';

export const ADM_USERS0: AdminUser[] = [
  { id: 'u1', name: 'Priya Deshmukh', email: 'superadmin@hiive.demo', role: 'superadmin', hacks: ['*'], active: true },
  { id: 'u2', name: 'Rahul Kulkarni', email: 'admin@hiive.demo', role: 'admin', hacks: ['*'], active: true },
  { id: 'u3', name: 'Dr. Meera Joshi', email: 'jury.legrand@hiive.demo', role: 'jury', hacks: ['biodegradable-packaging'], active: true },
  { id: 'u4', name: 'Anil Patwardhan', email: 'anil.p@hiive.demo', role: 'jury', hacks: ['biodegradable-packaging'], active: true },
  { id: 'u5', name: 'Dr. Sameer Pawar', email: 'jury.health@hiive.demo', role: 'jury', hacks: ['rural-health-ai'], active: true },
  { id: 'u6', name: 'Dr. Kavita Rao', email: 'kavita.r@hiive.demo', role: 'jury', hacks: ['rural-health-ai'], active: true },
  { id: 'u7', name: 'Dr. Nandini Iyer', email: 'nandini.i@hiive.demo', role: 'jury', hacks: ['biodegradable-packaging'], active: true },
  { id: 'u8', name: 'Prof. Vikram Shah', email: 'vikram.s@hiive.demo', role: 'jury', hacks: ['rural-health-ai'], active: true },
  { id: 'u9', name: 'Dr. Ashwini Kale', email: 'mentor.packaging@hiive.demo', role: 'mentor', hacks: ['biodegradable-packaging'], active: true },
  { id: 'u10', name: 'Dr. Rajesh Nair', email: 'mentor.health@hiive.demo', role: 'mentor', hacks: ['rural-health-ai'], active: true },
  { id: 'u11', name: 'Sunil Mehta', email: 'partner.legrand@hiive.demo', role: 'partner', hacks: ['biodegradable-packaging'], active: true },
];

function admRng(seed: number): () => number {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function evYmd(d: Date): string {
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
}

export function evDays(E: Pick<EvalRound, 'from' | 'to'>): string[] {
  const out: string[] = [];
  if (!E.from || !E.to) return out;
  const d = new Date(E.from + 'T00:00:00');
  const t = new Date(E.to + 'T00:00:00');
  while (d <= t && out.length < 14) {
    if (d.getDay() !== 0) out.push(evYmd(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

export function evSlots(E: Pick<EvalRound, 'from' | 'to'>): string[] {
  return evDays(E).flatMap((d) => ['am', 'pm'].map((b) => d + '|' + b));
}

function evSeed(apps: ApplicationRecord[]): Record<string, EvalRound> {
  const T = apps
    .filter((a) => a.hack === 'rural-health-ai' && ['eligible', 'shortlisted', 'waitlisted', 'notselected'].includes(a.status))
    .map((a) => a.ref);
  const half = Math.ceil(T.length / 2);
  const mk = (fill: (i: number, j: number) => 'y' | 'm' | 'n') => {
    const s: Record<string, 'y' | 'm' | 'n'> = {};
    ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27'].forEach((d, i) =>
      ['am', 'pm'].forEach((b, j) => {
        s[d + '|' + b] = fill(i, j);
      })
    );
    return s;
  };
  const R: EvalRound = {
    round: 'Round 1 · Online jury evaluation',
    mode: 'online',
    place: 'Video-call link is sent with the invitation',
    from: '2026-11-23',
    to: '2026-11-27',
    due: '2026-11-09',
    mins: 20,
    asked: { at: '2026-11-02T05:30:00.000Z', by: 'u2' },
    remind: null,
    avail: {
      u5: { s: mk((i, j) => (i === 1 || (i === 2 && j === 1) ? 'y' : i === 4 ? 'n' : 'm')), note: 'Prefer mornings; travelling on Friday.', at: '2026-11-04T09:10:00.000Z' },
      u6: { s: mk((i) => (i < 3 ? 'y' : 'n')), note: '', at: '2026-11-05T12:40:00.000Z' },
      u8: { s: mk((i) => (i === 1 || i === 2 ? 'y' : 'm')), note: 'Any slot works except Thursday afternoon.', at: '2026-11-06T06:05:00.000Z' },
    },
    sessions: [
      { id: 's1', slot: '2026-11-24|am', jury: ['u5', 'u6', 'u8'], teams: T.slice(0, half) },
      { id: 's2', slot: '2026-11-25|pm', jury: ['u5', 'u6', 'u8'], teams: T.slice(half) },
    ],
    notified: {},
    juryNote: {},
    log: [],
  };
  const at = '2026-11-11T07:00:00.000Z';
  R.sessions.forEach((s) =>
    s.teams.forEach((ref, i) => {
      const baseMin = s.slot.split('|')[1] === 'am' ? 600 : 840;
      R.notified[ref] = { at, key: s.slot + '@' + (baseMin + i * 20) };
    })
  );
  ['u5', 'u6', 'u8'].forEach((j) => {
    R.juryNote[j] = { at };
  });
  R.log = [{ at, by: 'u2', ch: ['email', 'sms', 'whatsapp'], n: T.length, j: 3, kind: 'all' }];

  const L: EvalRound = {
    round: 'Round 1 · Online jury evaluation',
    mode: 'online',
    place: 'Video-call link is sent with the invitation',
    from: '2026-12-14',
    to: '2026-12-18',
    due: '2026-11-30',
    mins: 20,
    asked: { at: '2026-11-10T05:30:00.000Z', by: 'u2' },
    remind: null,
    avail: {
      u4: { s: {}, note: 'Not available on Wednesday — plant visit.', at: '2026-11-11T10:15:00.000Z' },
      u7: { s: {}, note: '', at: '2026-11-12T04:50:00.000Z' },
    },
    sessions: [],
    notified: {},
    juryNote: {},
    log: [],
  };
  evSlots(L).forEach((s) => {
    const [d, b] = s.split('|');
    const day = new Date(d + 'T00:00:00').getDay();
    L.avail.u4.s[s] = day === 3 ? 'n' : b === 'am' ? 'y' : 'm';
    L.avail.u7.s[s] = day === 1 || day === 2 || (day === 4 && b === 'am') ? 'y' : day === 5 ? 'n' : 'm';
  });
  return { 'rural-health-ai': R, 'biodegradable-packaging': L };
}

function mnSeed(apps: ApplicationRecord[]): { mentors: MentorRecord[]; sessions: Record<string, MentoringSession[]> } {
  void apps;
  return { mentors: [], sessions: {} };
}

export function createSeedState(): AdminState {
  const apps: ApplicationRecord[] = [];
  const MS = mnSeed(apps);
  return {
    v: 8,
    evals: evSeed(apps),
    apps,
    scores: {},
    mentors: MS.mentors,
    juryMembers: [],
    scoringRubrics: buildDefaultRubricsMap(),
    sessions: {},
    meetings: {},
    mentorChats: {},
    users: ADM_USERS0.map((u) => ({ ...u })),
    results: {},
    audit: [],
  };
}
