import type { AdminUser, ApplicationRecord, JuryScoreEntry, Permission, UserRole } from './types.js';
import { getTeamInviteSummary } from './invites.js';

export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const ADM_IDLE_MS = SESSION_TTL_MS;
export const ADM_REQ_EVAL = 2;
export const ADM_PASS = 'Hiive@2026';

export const ROLES: Record<UserRole, string> = {
  superadmin: 'Super admin',
  admin: 'HiiVE admin',
  jury: 'Jury member',
  partner: 'Industry partner',
  mentor: 'Mentor',
  participant: 'Team member',
};

export const CAN: Record<Permission, UserRole[]> = {
  viewAll: ['superadmin', 'admin'],
  pii: ['superadmin', 'admin'],
  screen: ['superadmin', 'admin'],
  score: ['superadmin', 'admin', 'jury'],
  shortlist: ['superadmin', 'admin'],
  publish: ['superadmin', 'admin'],
  unpublish: ['superadmin'],
  team: ['superadmin'],
  audit: ['superadmin', 'admin'],
  export: ['superadmin', 'admin'],
  reset: ['superadmin'],
  mentors: ['superadmin', 'admin', 'partner'],
  approveMentor: ['superadmin', 'admin'],
  assignMentor: ['superadmin', 'admin', 'partner'],
  availability: ['jury'],
  schedule: ['superadmin', 'admin'],
};

export const EVAL_ST = ['eligible', 'shortlisted', 'waitlisted', 'notselected'] as const;

export const TEAM_SIZE: Record<string, [number, number]> = {
  'biodegradable-packaging': [2, 4],
  'rural-health-ai': [1, 5],
};

export const CRIT: Record<string, { src: string; list: Array<[string, string, number]> }> = {
  'biodegradable-packaging': {
    src: 'Rulebook',
    list: [
      ['A', 'Biodegradability evidence', 25],
      ['B', 'Packaging performance', 20],
      ['C', 'Scalability', 15],
      ['D', 'Commercial viability', 15],
      ['E', 'Innovation and Made in India', 10],
      ['F', 'Regulatory readiness', 10],
      ['G', 'Team and execution', 5],
    ],
  },
  'rural-health-ai': {
    src: 'Proposed — confirm with the jury',
    list: [
      ['A', 'Problem relevance and rural impact', 25],
      ['B', 'Quality of the AI approach', 20],
      ['C', 'Works offline and in Marathi', 15],
      ['D', 'Data privacy and ethics', 15],
      ['E', 'Feasibility and scale', 15],
      ['F', 'Team and execution', 10],
    ],
  },
};

export const RECS = ['Strongly recommend', 'Recommend', 'Hold', 'Do not recommend'] as const;
export const RECOG_FINAL = ['Winner', 'First runner-up', 'Second runner-up', 'Special mention'] as const;
export const INELIG_REASONS = [
  'Team size outside the rules',
  'Missing or invalid ID proof',
  'Not resident in Maharashtra',
  'Incomplete submission',
  'Duplicate registration',
  'Other',
] as const;

export const APP_ST: Record<string, [string, string]> = {
  submitted: ['Submitted', 'soon'],
  eligible: ['Eligible', 'open'],
  ineligible: ['Ineligible', 'bad'],
  shortlisted: ['Shortlisted', 'win'],
  waitlisted: ['Waitlisted', 'soon'],
  notselected: ['Not selected', 'mute'],
};

export const MN_HOURS: Array<[string, string, string, number]> = [
  ['2-4', '2–4 hours a month', 'महिन्याला २–४ तास', 2],
  ['5-8', '5–8 hours a month', 'महिन्याला ५–८ तास', 3],
  ['9-16', '9–16 hours a month', 'महिन्याला ९–१६ तास', 4],
  ['16+', 'More than 16 hours a month', 'महिन्याला १६ तासांपेक्षा जास्त', 5],
];

export function can(p: Permission, u: AdminUser | null | undefined): boolean {
  return !!u && CAN[p].includes(u.role);
}

export function inScope(a: ApplicationRecord, u: AdminUser | null | undefined): boolean {
  if (!u) return false;
  if (u.role === 'mentor') {
    return (a.mentors || []).some((m) => m.id === u.mentorId);
  }
  return u.hacks.includes('*') || u.hacks.includes(a.hack);
}

export function critTotal(hk: string, c: Record<string, number> = {}): number {
  const crit = CRIT[hk];
  if (!crit) return 0;
  const raw = crit.list.reduce((sum, [k, , w]) => sum + ((Number(c[k]) || 0) / 10) * w, 0);
  return Math.round(raw * 10) / 10;
}

export function computeAppScore(
  hk: string,
  appScores: Record<string, JuryScoreEntry> = {}
): { n: number; avg: number | null; spread: number; recs: string[] } {
  const submitted = Object.entries(appScores).filter(
    ([, s]) => s.state === 'submitted' && s.coi !== false
  );
  const totals = submitted.map(([, s]) => critTotal(hk, s.c));
  const avg = totals.length
    ? Math.round((totals.reduce((x, y) => x + y, 0) / totals.length) * 10) / 10
    : null;
  const spread =
    totals.length > 1 ? Math.round((Math.max(...totals) - Math.min(...totals)) * 10) / 10 : 0;
  return { n: totals.length, avg, spread, recs: submitted.map(([, s]) => s.rec) };
}

export function fmtDur(s = 0): string {
  return `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
}

export function teamSizeRange(hackId: string, category?: string): [number, number] {
  const [baseLo, hi] = TEAM_SIZE[hackId] || [2, 4];
  if (category === 'Open category') {
    return [1, hi];
  }
  return [baseLo, hi];
}

export function autoChecks(a: ApplicationRecord): Array<[string, boolean, string]> {
  const [lo, hi] = teamSizeRange(a.hack, a.cat);
  const m = a.members || [];
  const lead = m.find((x) => x.lead) || m[0];
  const inv = getTeamInviteSummary(a);
  return [
    ['Team size within the rules', m.length >= lo && m.length <= hi, `${m.length} member${m.length > 1 ? 's' : ''} · rule ${lo}–${hi}`],
    ['Team invites accepted by all members', inv.status === 'complete', `${inv.accepted}/${inv.total} accepted${inv.declined > 0 ? ` · ${inv.declined} declined` : ''}`],
    ['Government ID for Team Lead', !!lead?.idf, lead?.idf ? 'Uploaded' : 'Missing'],
    ['Address proof wherever PAN is used', m.every((x) => x.idt !== 'pan' || !!x.addr), m.some((x) => x.idt === 'pan') ? 'PAN used' : 'Not applicable'],
    ['Team located in Maharashtra', a.state === 'Maharashtra', a.state],
    ['Solution deck and video (up to 5 min) uploaded', !!(a.deck?.name && a.video?.name) && !(a.video?.sec && a.video.sec > 300), a.video?.sec ? `video ${fmtDur(a.video.sec)}` : '—'],
    ['All questions answered (50+ characters)', (a.answers || []).length >= 6 && a.answers.every((x) => (x || '').length >= 50), `${(a.answers || []).filter((x) => (x || '').length >= 50).length} of 6`],
    ['Citizenship and residency declaration', !!a.citizen, a.citizen ? 'Accepted' : 'Missing'],
  ];
}

export function mentorCapacity(hours: string): number {
  return (MN_HOURS.find((h) => h[0] === hours) || ['', '', '', 2])[3];
}

export const PG_PASS = 70;
export const PG_CRIT = [
  { k: 'A', n: 'Biodegradability evidence', max: 25, min: 18, sub: ['Certified proof of bio-based content, biodegradability or compostability', 'Rate of degradation, as per Indian rules', 'No microplastics or toxic residue'] },
  { k: 'B', n: 'Packaging performance', max: 20, min: 14, sub: ["Legrand's criteria: performance, visibility, packaging information, user-friendliness and ease of opening", 'Strength, moisture resistance, drop and shelf-life fit for Legrand product packs'] },
  { k: 'C', n: 'Commercial viability and scalability', max: 15, sub: ['Unit cost versus current plastic', 'Runs on existing converting lines', 'Indian feedstock available at volume', 'Industry adoption potential'] },
  { k: 'D', n: 'Innovation and Made in India', max: 15, sub: ['Novelty, IP potential, Made-in-India potential, indigenous or agri-waste feedstock'] },
  { k: 'E', n: 'Regulatory and legal compliance', max: 15, sub: ['Right claim (biodegradable vs compostable); CPCB certification plan', 'Legal compliance criteria (to be finalised)'] },
  { k: 'F', n: 'Team and execution', max: 10, sub: ['Prototype quality', 'Monthly milestone progress', 'Q & A'] },
];

export function evaluateGuideScore(values: number[]): {
  total: number;
  gateA: boolean;
  gateB: boolean;
  gateT: boolean;
  qualifies: boolean;
} {
  const total = values.reduce((a, b) => a + b, 0);
  const gateA = (values[0] || 0) >= 18;
  const gateB = (values[1] || 0) >= 14;
  const gateT = total >= PG_PASS;
  return { total, gateA, gateB, gateT, qualifies: gateA && gateB && gateT };
}
