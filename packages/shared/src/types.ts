export type Lang = 'en' | 'mr';
export type FontSize = 'sm' | 'md' | 'lg';
export type UserRole = 'superadmin' | 'admin' | 'jury' | 'partner' | 'mentor' | 'participant';
export type AppStatus = 'submitted' | 'eligible' | 'ineligible' | 'shortlisted' | 'waitlisted' | 'notselected';
export type MentorStatus = 'pending' | 'approved' | 'rejected';
export type JuryStatus = 'pending' | 'approved' | 'rejected';
export type AvailMark = 'y' | 'm' | 'n';

export type Permission =
  | 'viewAll'
  | 'pii'
  | 'screen'
  | 'score'
  | 'shortlist'
  | 'publish'
  | 'unpublish'
  | 'team'
  | 'audit'
  | 'export'
  | 'reset'
  | 'mentors'
  | 'approveMentor'
  | 'assignMentor'
  | 'juryMembers'
  | 'approveJury'
  | 'availability'
  | 'schedule';

export type PartnerSignupCategory = 'Universities' | 'Industry' | 'Community' | 'Government';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  hacks: string[];
  active: boolean;
  mentorId?: string;
  juryId?: string;
  partnerCategory?: PartnerSignupCategory;
  last?: string;
}

export type InviteStatus = 'accepted' | 'pending' | 'declined';

export interface TeamMember {
  name: string;
  email: string;
  mobile: string;
  org: string;
  role: string;
  lead: boolean;
  cv: string;
  cvt: string;
  li: string;
  idt: string;
  idf: string;
  addr: string;
  inviteStatus?: InviteStatus;
  inviteRespondedAt?: string;
}

export interface PreviousWorkItem {
  title: string;
  type: string;
  year: string;
  link: string;
}

export interface AssignedMentorRef {
  id: string;
  by: string;
  at: string;
}

export interface ScreenDecision {
  by: string;
  at: string;
  reason?: string;
  note?: string;
}

export interface ApplicationRecord {
  ref: string;
  hack: string;
  team: string;
  title: string;
  cat: string;
  city: string;
  dist: string;
  state: string;
  pin: string;
  submitted: string;
  sample: boolean;
  stage: string;
  dom: string;
  prob: string;
  sol: string;
  tech: string;
  members: TeamMember[];
  deck: { name?: string; mb?: number; storagePath?: string };
  video: { name?: string; mb?: number; sec?: number; storagePath?: string };
  prod: string;
  prodDet: string;
  pw: PreviousWorkItem[];
  pwFiles: string[];
  answers: string[];
  citizen: boolean;
  mentorMode?: 'assign' | 'choose';
  mentorPref?: string[];
  mentors: AssignedMentorRef[];
  status: AppStatus;
  inviteCompletion?: 'pending' | 'complete';
  screen: ScreenDecision | null;
}

export interface JuryHierarchicalMetricScore {
  label: string;
  score: number;
  maxScore: number;
}

export interface JuryHierarchicalCategoryScore {
  code: string;
  name: string;
  subtotal: number;
  maxScore: number;
  justification: string;
  metrics: Record<string, JuryHierarchicalMetricScore>;
}

export interface JuryScoreEntry {
  c: Record<string, number>;
  comment: string;
  rec: string;
  coi: boolean;
  state: 'draft' | 'submitted' | 'recused';
  at: string;
  note?: string;
  evaluatorRole?: UserRole;
  categoryJustifications?: Record<string, string>;
  hierarchicalScores?: Record<string, JuryHierarchicalCategoryScore>;
  recReason?: string;
  juryNotes?: string;
  submittedAt?: string;
}

export interface MentorEducation {
  deg: string;
  sub: string;
  inst: string;
  year: string;
}

export interface MentorCert {
  name: string;
  body: string;
  year: string;
  cred: string;
}

export interface MentorRecord {
  id: string;
  ref: string;
  sal: string;
  name: string;
  gender: string;
  nat: string;
  email: string;
  mobile: string;
  state: string;
  city: string;
  li: string;
  idt: string;
  idf: string;
  photo: string;
  edu: MentorEducation[];
  certs: MentorCert[];
  certFiles: string[];
  assoc: 'yes' | 'no' | '';
  org: string;
  orgt: string;
  desig: string;
  dept: string;
  orgCity: string;
  orgSince: string;
  orgEmail: string;
  noc: string;
  free: string;
  exp: number;
  prevm: string;
  prevmDet: string;
  doms: string[];
  areas: string[];
  research: string;
  pubs: string;
  pat: string;
  scholar: string;
  bio: string;
  hacks: string[];
  hours: string;
  mode: string;
  langs: string[];
  cv: string;
  status: MentorStatus;
  at: string;
  sample: boolean;
  decided?: ScreenDecision;
  partnerId?: string;
}

export interface JuryMemberRecord {
  id: string;
  ref: string;
  sal: string;
  name: string;
  gender: string;
  nat: string;
  email: string;
  mobile: string;
  state: string;
  city: string;
  li: string;
  idt: string;
  idf: string;
  photo: string;
  edu: MentorEducation[];
  certs: MentorCert[];
  certFiles: string[];
  assoc: 'yes' | 'no' | '';
  org: string;
  orgt: string;
  desig: string;
  dept: string;
  orgCity: string;
  orgSince: string;
  orgEmail: string;
  noc: string;
  free: string;
  exp: number;
  prevEval: string;
  prevEvalDet: string;
  doms: string[];
  areas: string[];
  research: string;
  pubs: string;
  pat: string;
  scholar: string;
  bio: string;
  hacks: string[];
  mode: string;
  langs: string[];
  cv: string;
  status: JuryStatus;
  at: string;
  sample: boolean;
  decided?: ScreenDecision;
  partnerId?: string;
  phone?: string;
  category?: PartnerSignupCategory;
  createdAt?: string;
}

export interface MentoringSession {
  mid: string;
  by: string;
  date: string;
  mins: number;
  mode: 'online' | 'inperson' | 'phone';
  notes: string;
  next: string;
  at: string;
}

export interface MentorMeeting {
  id: string;
  ref: string;
  mid: string;
  by: string;
  byName: string;
  title: string;
  meetLink: string;
  scheduledAt: string;
  durationMins: number;
  agenda: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface MentorChatMessage {
  id: string;
  ref: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  message: string;
  createdAt: string;
}

export interface EvalSession {
  id: string;
  slot: string;
  jury: string[];
  teams: string[];
}

export interface EvalRound {
  round: string;
  mode: 'online' | 'inperson';
  place: string;
  from: string;
  to: string;
  due: string;
  mins: number;
  asked: { at: string; by: string } | null;
  remind: { at: string } | null;
  avail: Record<string, { s: Record<string, AvailMark>; note: string; at: string }>;
  sessions: EvalSession[];
  notified: Record<string, { at: string; key: string }>;
  juryNote: Record<string, { at: string }>;
  draftNote?: string;
  log: Array<{
    at: string;
    by: string;
    ch: string[];
    n: number;
    j: number;
    kind: string;
    note?: string;
  }>;
}

export interface ResultRow {
  rank: number;
  ref: string;
  team: string;
  org: string;
  title: string;
  score: number;
  recog: string;
}

export interface ResultConfig {
  type: 'shortlist' | 'final';
  n: number;
  wait: number;
  minEval: number;
}

export interface HackathonResult {
  status: 'draft' | 'published';
  cfg: ResultConfig;
  rows: ResultRow[];
  wait: ResultRow[];
  at: string;
  by: string;
  pubAt?: string;
  pubBy?: string;
}

export interface AuditEntry {
  at: string;
  by: string;
  act: string;
  det: string;
}

export interface EvaluationSubMetric {
  key: string;
  label: string;
  maxScore: number;
  order: number;
}

export interface EvaluationCategory {
  code: string;
  name: string;
  maxScore: number;
  order: number;
  metrics: EvaluationSubMetric[];
}

export interface HackathonScoringRubric {
  hackathonId: string;
  source: string;
  totalMaxScore: number;
  categories: EvaluationCategory[];
}

export interface AdminState {
  v: number;
  evals: Record<string, EvalRound>;
  apps: ApplicationRecord[];
  scores: Record<string, Record<string, JuryScoreEntry>>;
  mentors: MentorRecord[];
  juryMembers?: JuryMemberRecord[];
  scoringRubrics?: Record<string, HackathonScoringRubric>;
  juries?: JuryMemberRecord[];
  sessions: Record<string, MentoringSession[]>;
  meetings?: Record<string, MentorMeeting[]>;
  mentorChats?: Record<string, MentorChatMessage[]>;
  users: AdminUser[];
  results: Record<string, HackathonResult>;
  audit: AuditEntry[];
}
