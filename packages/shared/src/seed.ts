import { CRIT, TEAM_SIZE } from './rules.js';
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
  { id: 'u9', name: 'Dr. Ashwini Kale', email: 'mentor.packaging@hiive.demo', role: 'mentor', hacks: ['biodegradable-packaging'], active: true, mentorId: 'mn1' },
  { id: 'u10', name: 'Dr. Rajesh Nair', email: 'mentor.health@hiive.demo', role: 'mentor', hacks: ['rural-health-ai'], active: true, mentorId: 'mn4' },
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
  const at = (d: number) => new Date(Date.UTC(2026, 9, d, 6, 0)).toISOString();
  const base = {
    gender: '', nat: 'indian', state: 'Maharashtra', li: '', idf: 'id_proof.pdf', photo: '',
    certFiles: [] as string[], orgSince: '', orgEmail: '', noc: '', free: '', scholar: '', sample: true, prevmDet: '',
  };
  const M: MentorRecord[] = [
    { ...base, id: 'mn1', ref: 'HIV-MN-204511', sal: 'Dr.', name: 'Ashwini Kale', gender: 'female', email: 'mentor.packaging@hiive.demo', mobile: '9820011223', city: 'Pune', idt: 'pan', edu: [{ deg: 'phd', sub: 'Packaging technology', inst: 'Deccan University, Pune', year: '2008' }, { deg: 'master', sub: 'Polymer engineering', inst: 'Deccan University, Pune', year: '2003' }], certs: [{ name: 'ISO 14001 Lead Auditor', body: 'Accredited training provider', year: '2017', cred: 'LA-1401-2231' }], assoc: 'yes', org: 'Deccan Packaging Research Centre', orgt: 'research', desig: 'Principal Scientist', dept: 'Sustainable materials', orgCity: 'Pune', exp: 18, prevm: '5plus', doms: ['technology'], areas: ['packaging', 'materials', 'sustainability'], research: 'Leads a lab developing moulded-fibre and starch-based packaging for electrical and FMCG products, including ISO 14855 compostability testing and drop-test protocols with converters.', pubs: '24', pat: '3', bio: 'Packaging scientist with 18 years in moulded fibre and biopolymers. Helps teams design lab tests and talk to converters.', hacks: ['biodegradable-packaging'], hours: '5-8', mode: 'both', langs: ['en', 'mr', 'hi'], cv: 'ashwini_kale_cv.pdf', status: 'approved', at: at(5), decided: { by: 'u2', at: at(7) } },
    { ...base, id: 'mn2', ref: 'HIV-MN-204538', sal: 'Prof.', name: 'Vivek Bhide', gender: 'male', email: 'vivek.bhide@example.com', mobile: '9822043311', city: 'Kolhapur', idt: 'aadhaar', edu: [{ deg: 'phd', sub: 'Chemical engineering', inst: 'Sahyadri Institute of Technology', year: '2005' }], certs: [], assoc: 'yes', org: 'Sahyadri College of Engineering', orgt: 'academic', desig: 'Professor and Head', dept: 'Polymer engineering', orgCity: 'Kolhapur', exp: 21, prevm: '5plus', doms: ['technology'], areas: ['materials', 'manufacturing', 'ip'], research: 'Works on agri-waste composites and reactive extrusion. Guides PhD students on scale-up of bio-based resins with local MSMEs.', pubs: '41', pat: '5', bio: 'Professor of polymer engineering. Strong on materials choice, process scale-up and filing patents.', hacks: ['biodegradable-packaging'], hours: '2-4', mode: 'online', langs: ['en', 'mr'], cv: 'vivek_bhide_cv.pdf', status: 'approved', at: at(6), decided: { by: 'u2', at: at(8) } },
    { ...base, id: 'mn3', ref: 'HIV-MN-204560', sal: 'Ms.', name: 'Farah Shaikh', gender: 'female', email: 'farah.shaikh@example.com', mobile: '9819076512', city: 'Ratnagiri', idt: 'passport', edu: [{ deg: 'master', sub: 'Business administration', inst: 'Western India Management Institute', year: '2010' }], certs: [{ name: 'Lean Six Sigma Green Belt', body: 'Accredited training provider', year: '2015', cred: '' }], assoc: 'yes', org: 'Konkan Moulded Fibre Pvt. Ltd.', orgt: 'msme', desig: 'Founder and Managing Director', dept: '', orgCity: 'Ratnagiri', exp: 15, prevm: '1-5', doms: ['technology', 'healthcare'], areas: ['business', 'manufacturing', 'funding'], research: 'Runs a moulded-fibre plant supplying trays to food and pharma brands; previously led operations at a packaging converter.', pubs: '', pat: '', bio: 'MSME founder who has taken moulded-fibre products from pilot to 2 million units a month. Practical help on costing and buyers.', hacks: ['biodegradable-packaging', 'rural-health-ai'], hours: '9-16', mode: 'both', langs: ['en', 'hi', 'mr'], cv: 'farah_shaikh_cv.pdf', status: 'approved', at: at(9), decided: { by: 'u1', at: at(11) } },
    { ...base, id: 'mn4', ref: 'HIV-MN-204577', sal: 'Dr.', name: 'Rajesh Nair', gender: 'male', email: 'mentor.health@hiive.demo', mobile: '9870033442', city: 'Mumbai', idt: 'pan', edu: [{ deg: 'phd', sub: 'Computer science (machine learning)', inst: 'Konkan Institute of Technology', year: '2012' }], certs: [{ name: 'Professional Machine Learning Engineer', body: 'Cloud provider certification', year: '2023', cred: '' }], assoc: 'yes', org: 'Centre for Applied AI, Mumbai', orgt: 'research', desig: 'Head of Health AI', dept: '', orgCity: 'Mumbai', exp: 13, prevm: '5plus', doms: ['ai', 'healthcare'], areas: ['ai', 'data', 'health'], research: 'Builds low-resource speech and triage models for frontline health workers; runs field pilots with two district health offices.', pubs: '19', pat: '1', bio: 'Health-AI researcher. Helps teams with data, offline models and evaluation in the field.', hacks: ['rural-health-ai'], hours: '5-8', mode: 'online', langs: ['en', 'hi'], cv: 'rajesh_nair_cv.pdf', status: 'approved', at: at(4), decided: { by: 'u2', at: at(6) } },
    { ...base, id: 'mn5', ref: 'HIV-MN-204582', sal: 'Dr.', name: 'Snehal Pathak', gender: 'female', email: 'snehal.pathak@example.com', mobile: '9765021190', city: 'Satara', idt: 'voter', edu: [{ deg: 'master', sub: 'Community medicine (MD)', inst: 'Krishna Valley Medical College', year: '2009' }], certs: [], assoc: 'yes', org: 'District Health Office, Satara', orgt: 'state', desig: 'District Programme Officer', dept: 'Public health', orgCity: 'Satara', exp: 16, prevm: '1-5', doms: ['healthcare'], areas: ['health', 'product'], research: 'Oversees maternal and child health programmes across 60 primary health centres; designs ASHA worker training.', pubs: '6', pat: '', bio: 'Public-health physician who knows how PHCs and ASHA workers actually work. Can open doors for field testing.', hacks: ['rural-health-ai'], hours: '2-4', mode: 'both', langs: ['mr', 'en', 'hi'], cv: 'snehal_pathak_cv.pdf', noc: 'noc_district_health_office.pdf', status: 'approved', at: at(10), decided: { by: 'u2', at: at(12) } },
    { ...base, id: 'mn6', ref: 'HIV-MN-204611', sal: 'Mr.', name: 'Kunal Desai', gender: 'male', email: 'kunal.desai@example.com', mobile: '9930045671', city: 'Pune', idt: 'dl', edu: [{ deg: 'bachelor', sub: 'Computer engineering', inst: 'Deccan University, Pune', year: '2011' }], certs: [], assoc: 'yes', org: 'ArogyaStack Technologies', orgt: 'startup', desig: 'Co-founder and CTO', dept: '', orgCity: 'Pune', exp: 12, prevm: 'no', doms: ['ai', 'healthcare'], areas: ['software', 'data', 'product'], research: 'Builds offline-first mobile apps for health workers used in 3 states.', pubs: '', pat: '', bio: 'Startup CTO who ships offline-first mobile apps. Can help with architecture and product.', hacks: ['rural-health-ai'], hours: '5-8', mode: 'online', langs: ['en', 'mr'], cv: 'kunal_desai_cv.pdf', status: 'pending', at: at(27) },
    { ...base, id: 'mn7', ref: 'HIV-MN-204630', sal: 'Dr.', name: 'Leena Rao', gender: 'female', email: 'leena.rao@example.com', mobile: '9821088745', city: 'Thane', idt: 'passport', edu: [{ deg: 'phd', sub: 'Environmental science', inst: 'Western India Institute of Science', year: '1994' }], certs: [{ name: 'Compostable packaging assessor', body: 'Standards training institute', year: '2016', cred: '' }], assoc: 'no', org: '', orgt: '', desig: '', dept: '', orgCity: '', free: 'retired', exp: 30, prevm: '1-5', doms: ['technology'], areas: ['regulatory', 'sustainability'], research: 'Former standards officer; drafted test methods for compostable plastics and advises firms on certification.', pubs: '12', pat: '', bio: 'Retired standards expert on compostable and biodegradable claims, labelling and certification.', hacks: ['biodegradable-packaging'], hours: '9-16', mode: 'online', langs: ['en', 'hi'], cv: 'leena_rao_cv.pdf', status: 'pending', at: at(29) },
    { ...base, id: 'mn8', ref: 'HIV-MN-204644', sal: 'Mr.', name: 'Arjun Mehta', gender: 'male', email: 'arjun.mehta@example.com', mobile: '9867012388', city: 'Mumbai', idt: 'pan', edu: [{ deg: 'bachelor', sub: 'Commerce', inst: 'Konkan College of Commerce', year: '2016' }], certs: [], assoc: 'no', org: '', orgt: '', desig: '', dept: '', orgCity: '', free: 'consultant', exp: 6, prevm: 'no', doms: ['ai'], areas: ['business'], research: 'Marketing consultant for consumer brands.', pubs: '', pat: '', bio: 'Marketing consultant.', hacks: ['rural-health-ai'], hours: '2-4', mode: 'online', langs: ['en'], cv: 'arjun_mehta_cv.pdf', status: 'rejected', at: at(20), decided: { by: 'u2', at: at(22), reason: 'Experience not relevant to the hackathon', note: '' } },
  ];

  const el = (hk: string) => apps.filter((a) => a.hack === hk && a.status === 'eligible');
  const LG = el('biodegradable-packaging');
  const RH = el('rural-health-ai');
  const asg = (a: ApplicationRecord, id: string, d: number, by = 'u2') => {
    a.mentors = a.mentors || [];
    a.mentors.push({ id, by, at: at(d) });
  };
  apps.forEach((a) => {
    a.mentors = [];
    a.mentorPref = [];
    a.mentorMode = 'assign';
  });
  if (LG[0]) asg(LG[0], 'mn1', 24);
  if (LG[1]) { asg(LG[1], 'mn1', 24); asg(LG[1], 'mn3', 25, 'u11'); }
  if (LG[2]) asg(LG[2], 'mn2', 25);
  if (RH[0]) { asg(RH[0], 'mn4', 23); RH[0].mentorMode = 'choose'; RH[0].mentorPref = ['mn4']; }
  if (RH[1]) { asg(RH[1], 'mn4', 24); asg(RH[1], 'mn5', 24); }
  if (RH[2]) asg(RH[2], 'mn5', 26);
  if (RH[3]) { RH[3].mentorMode = 'choose'; RH[3].mentorPref = ['mn5', 'mn4']; }

  const sessions: Record<string, MentoringSession[]> = {};
  const S = (a: ApplicationRecord | undefined, mid: string, uid: string, d: string, mins: number, mode: 'online' | 'inperson' | 'phone', notes: string, next: string) => {
    if (!a) return;
    (sessions[a.ref] = sessions[a.ref] || []).push({
      mid, by: uid, date: `2026-${d}`, mins, mode, notes, next,
      at: new Date(`2026-${d}T12:00:00+05:30`).toISOString(),
    });
  };
  S(LG[0], 'mn1', 'u9', '10-27', 45, 'online', 'Reviewed the material choice and the drop-test plan. Team will switch the binder to reduce water uptake.', 'Share the first ISO 14855 lab quote and three sample trays.');
  S(LG[0], 'mn1', 'u9', '11-02', 60, 'inperson', 'Visited the team at the HiiVE center lab. Trays pass 1 m drop at 65% humidity; fail at 85%.', 'Try a 5% wax emulsion coating and repeat the humidity test.');
  S(LG[1], 'mn1', 'u9', '10-29', 30, 'online', 'Discussed cost model and minimum order sizes with converters.', 'Build a cost sheet per 1,000 units.');
  S(RH[0], 'mn4', 'u10', '10-28', 45, 'online', 'Walked through the triage model. Accuracy is fine but it needs a smaller model for offline phones.', 'Quantise the model and test on a 2 GB Android phone.');
  S(RH[1], 'mn4', 'u10', '10-30', 30, 'online', 'Agreed the data-sharing format with the PHC and the consent wording in Marathi.', 'Send the consent text for review by the district office.');
  Object.values(sessions).forEach((l) => l.sort((a, b) => b.date.localeCompare(a.date)));
  return { mentors: M, sessions };
}

export function createSeedState(): AdminState {
  const R = admRng(20261104);
  const pick = <T>(a: T[]): T => a[Math.floor(R() * a.length)];
  const int = (a: number, b: number) => a + Math.floor(R() * (b - a + 1));

  const FN = ['Aarav', 'Sneha', 'Rohan', 'Pooja', 'Aditya', 'Neha', 'Siddharth', 'Ketaki', 'Omkar', 'Shruti', 'Tejas', 'Mrunal', 'Vaibhav', 'Gauri', 'Nikhil', 'Rutuja', 'Pranav', 'Aditi', 'Yash', 'Sayali', 'Harshad', 'Isha', 'Chinmay', 'Anuja'];
  const SN = ['Patil', 'Deshpande', 'Jadhav', 'Kulkarni', 'Shinde', 'Pawar', 'Gokhale', 'More', 'Chavan', 'Joshi', 'Bhosale', 'Kale', 'Sawant', 'Mane', 'Wagh', 'Gaikwad'];

  const L1: Array<[string, string, string, string, string]> = [
    ['Team GreenPack', 'Bagasse-based moulded trays for switch packaging', 'Startup', 'Pune', 'Pune'],
    ['FibreForm Labs', 'Moulded pulp inserts from rice straw', 'MSME', 'Nashik', 'Nashik'],
    ['BioShield', 'PLA–starch blend film for blister packs', 'Researcher / Scientist', 'Mumbai', 'Mumbai City'],
    ['Kagaz Kraft', 'Honeycomb paperboard cushioning for switchgear', 'Student team', 'Kolhapur', 'Kolhapur'],
    ['MycoWrap', 'Mycelium-grown protective packaging', 'Startup', 'Pune', 'Pune'],
    ['SeaPack', 'Seaweed-based shrink film', 'Researcher / Scientist', 'Ratnagiri', 'Ratnagiri'],
    ['Team Ankur', 'Banana-fibre composite boxes', 'Student team', 'Jalgaon', 'Jalgaon'],
    ['PolyZero', 'PHA-coated paper pouches', 'MSME', 'Thane', 'Thane'],
    ['CornCase', 'Corn-starch foam to replace EPS', 'Startup', 'Nagpur', 'Nagpur'],
    ['Eco Edge', 'Moulded packaging from cotton waste', 'Open category', 'Solapur', 'Solapur'],
    ['Team Vasundhara', 'Jute-laminated cartons', 'Student team', 'Chhatrapati Sambhajinagar', 'Chhatrapati Sambhajinagar'],
    ['NanoCell', 'Nanocellulose moisture-barrier coating', 'Researcher / Scientist', 'Pune', 'Pune'],
  ];

  const L2: Array<[string, string, string, string, string]> = [
    ['Arogya Mitra', 'Marathi voice assistant for ASHA workers', 'Startup', 'Pune', 'Pune'],
    ['NetraScan', 'Smartphone screening for diabetic retinopathy', 'Researcher / Scientist', 'Mumbai', 'Mumbai Suburban'],
    ['Team Sanjeevani', 'Offline triage app for primary health centres', 'Student team', 'Nagpur', 'Nagpur'],
    ['MaaCare', 'Pregnancy risk alerts from antenatal records', 'Startup', 'Nashik', 'Nashik'],
    ['TB Trace', 'Cough-sound screening for tuberculosis', 'Researcher / Scientist', 'Amravati', 'Amravati'],
    ['Gram Health AI', 'Medicine stock forecasting for PHCs', 'MSME', 'Latur', 'Latur'],
    ['AnemiaCheck', 'Anaemia estimation from eye photographs', 'Student team', 'Kolhapur', 'Kolhapur'],
    ['Swasthya Setu', 'Teleconsult booking over SMS', 'Open category', 'Satara', 'Satara'],
    ['SnakeSafe', 'Anti-venom availability and nearest-hospital finder', 'Student team', 'Ratnagiri', 'Ratnagiri'],
    ['PoshanAI', 'Child malnutrition detection from photos', 'Startup', 'Nandurbar', 'Nandurbar'],
    ['VaaniDoc', 'Marathi symptom-checker chatbot', 'Researcher / Scientist', 'Pune', 'Pune'],
    ['HeatAlert', 'Heatwave health-risk alerts for villages', 'MSME', 'Akola', 'Akola'],
  ];

  const TECHS: Record<string, string> = {
    'Bagasse-based moulded trays for switch packaging': 'Moulded fibre (bagasse)',
    'Moulded pulp inserts from rice straw': 'Moulded fibre (agri-residue)',
    'PLA–starch blend film for blister packs': 'Bio-polymer blend',
    'Honeycomb paperboard cushioning for switchgear': 'Engineered paperboard',
    'Mycelium-grown protective packaging': 'Mycelium composite',
    'Seaweed-based shrink film': 'Marine bio-polymer film',
    'Banana-fibre composite boxes': 'Natural-fibre composite',
    'PHA-coated paper pouches': 'Bio-based barrier coating',
    'Corn-starch foam to replace EPS': 'Starch-based foam',
    'Moulded packaging from cotton waste': 'Moulded fibre (textile waste)',
    'Jute-laminated cartons': 'Jute laminate',
    'Nanocellulose moisture-barrier coating': 'Nanocellulose coating',
    'Marathi voice assistant for ASHA workers': 'Speech AI (Marathi)',
    'Smartphone screening for diabetic retinopathy': 'Computer vision',
    'Offline triage app for primary health centres': 'Offline ML on Android',
    'Pregnancy risk alerts from antenatal records': 'Predictive analytics',
    'Cough-sound screening for tuberculosis': 'Audio deep learning',
    'Medicine stock forecasting for PHCs': 'Time-series forecasting',
    'Anaemia estimation from eye photographs': 'Computer vision',
    'Teleconsult booking over SMS': 'SMS workflow + NLP',
    'Anti-venom availability and nearest-hospital finder': 'Geospatial search',
    'Child malnutrition detection from photos': 'Computer vision',
    'Marathi symptom-checker chatbot': 'Conversational AI (Marathi)',
    'Heatwave health-risk alerts for villages': 'Weather + risk modelling',
  };

  const orgFor = (cat: string, city: string, team: string) =>
    cat === 'Startup'
      ? `${team.replace(/^Team /, '')} Technologies Pvt Ltd`
      : cat === 'MSME'
      ? `${team.replace(/^Team /, '')} Industries`
      : cat === 'Student team'
      ? `College of Engineering, ${city}`
      : cat.startsWith('Researcher')
      ? `Institute of Science and Research, ${city}`
      : 'Independent innovators';

  const ANS: Record<string, Array<(t: string) => string>> = {
    'biodegradable-packaging': [
      (t) => `We see single-use plastic in every switch box we open. ${t} is our attempt to replace it without raising cost for manufacturers like Legrand.`,
      () => 'Our team has worked on fibre processing and polymer testing in the college lab for two years, and one member worked at a packaging converter.',
      () => 'Most biodegradable options today are weak in humidity. Our material keeps its strength at 85% humidity in our early tests and uses local raw material.',
      () => 'We will run ISO 14855 composting tests through an accredited lab and share interim results at 45 and 90 days.',
      () => 'Raw material is available within 100 km of our unit. At pilot scale we expect cost within 15% of the current plastic tray.',
      () => "We need access to a testing lab for drop and compression tests, and mentoring on scaling production with Legrand's suppliers.",
    ],
    'rural-health-ai': [
      (t) => `Our families live in villages where the nearest doctor is far away. ${t} can help health workers act earlier.`,
      () => 'We saw ASHA workers in our district maintain paper registers and miss high-risk cases because there was no alert in time.',
      () => 'We will use anonymised records shared by the health department, store data in India, and ask for consent in Marathi before any use.',
      () => 'The app works offline and syncs when the network returns. All prompts and voice output are in Marathi, with large icons.',
      () => 'We will measure how many high-risk cases are referred on time, and how long each screening takes compared with today.',
      () => 'We need de-identified data, GPU time for training, a clinical mentor and two PHCs where we can test in the field.',
    ],
  };

  const idt = ['aadhaar', 'voter', 'passport', 'dl', 'domicile', 'pan'];
  const apps: Array<ApplicationRecord & { _q?: number }> = [];

  const make = (hk: string, row: [string, string, string, string, string], i: number) => {
    const [team, title, cat, city, dist] = row;
    const [lo, hi] = TEAM_SIZE[hk];
    const size = int(lo, Math.min(hi, 4));
    const day = int(1, 30);
    const d = new Date(Date.UTC(2026, 9, day, int(4, 14), int(0, 59)));
    const ref = `HIV-HK-${hk === 'biodegradable-packaging' ? 'LG' : 'RH'}-${String(1001 + i)}`;
    const mem = Array.from({ length: size }, (_, k) => {
      const nm = pick(FN) + ' ' + pick(SN);
      const em = nm.toLowerCase().replace(/[^a-z ]/g, '').replace(' ', '.') + '@example.com';
      const it = pick(idt);
      const cv = R() < 0.7 ? nm.split(' ')[0].toLowerCase() + (k === 0 && (cat === 'Startup' || cat === 'MSME') ? '_company_profile.pdf' : '_previous_work.pdf') : '';
      return {
        name: nm, email: em, mobile: '9' + String(int(100000000, 999999999)),
        org: k && R() < 0.25 ? orgFor('Researcher', city, team) : orgFor(cat, city, team),
        lead: k === 0, role: k === 0 ? (cat === 'Student team' ? 'Final-year B.Tech' : 'Founder / Lead') : '',
        cv, cvt: cv ? (/company_profile/.test(cv) ? 'company_profile' : pick(['work_deck', 'resume', 'research'])) : '',
        li: R() < 0.6 ? 'https://www.linkedin.com/in/' + nm.toLowerCase().replace(/[^a-z]/g, '-') : '',
        idt: it, idf: 'id_' + (k + 1) + '.pdf', addr: it === 'pan' ? 'address_proof_' + (k + 1) + '.pdf' : '',
      };
    });
    apps.push({
      ref, hack: hk, team, title, cat, city, dist, state: 'Maharashtra', pin: String(int(400001, 445999)),
      submitted: d.toISOString(), sample: true,
      stage: pick(['Idea', 'Proof of concept', 'Working prototype']),
      dom: hk === 'biodegradable-packaging' ? 'Technology' : 'Healthcare',
      prob: `${title}: today's alternatives are costly or not available locally, so most users still depend on what is easiest rather than what is best.`,
      sol: `${title}. We start with a small pilot, measure results with real users, and improve the design with HiiVE mentors before scaling.`,
      tech: TECHS[title] || '—',
      members: mem,
      deck: { name: team.toLowerCase().replace(/[^a-z]+/g, '_') + '_solution_deck.pptx', mb: +(2 + R() * 14).toFixed(1) },
      video: { name: team.toLowerCase().replace(/[^a-z]+/g, '_') + '_solution_video.mp4', mb: int(40, 180), sec: int(150, 300) },
      prod: R() < 0.55 ? 'yes' : 'no',
      pw: R() < 0.6 ? [{ title: pick(['Pilot with a local manufacturer', 'Final-year project on ' + title.toLowerCase(), 'Published paper on the core method', 'Working prototype shown at a university expo']), type: pick(['project', 'research', 'publication', 'product']), year: String(int(2022, 2026)), link: '' }] : [],
      pwFiles: [],
      answers: ANS[hk].map((f) => f(title)),
      citizen: true, prodDet: '', status: 'eligible', screen: { by: 'u2', at: d.toISOString() },
      mentors: [],
      _q: +(0.45 + R() * 0.5).toFixed(2),
    });
  };

  L1.forEach((r, i) => make('biodegradable-packaging', r, i));
  L2.forEach((r, i) => make('rural-health-ai', r, i));

  const ing = apps.find((a) => a.team === 'Eco Edge');
  if (ing) {
    ing.state = 'Karnataka';
    ing.status = 'ineligible';
    ing.screen = { by: 'u2', at: ing.submitted, reason: 'Not resident in Maharashtra', note: 'Team lead and members list addresses in Belagavi.' };
  }
  const ms = apps.find((a) => a.team === 'Swasthya Setu');
  if (ms) {
    ms.members[ms.members.length - 1].idf = '';
    ms.status = 'submitted';
    ms.screen = null;
  }
  const sub = apps.find((a) => a.team === 'Team Vasundhara');
  if (sub) {
    sub.status = 'submitted';
    sub.screen = null;
  }

  const scores: Record<string, Record<string, JuryScoreEntry>> = {};
  apps.forEach((a) => {
    if (a.status !== 'eligible') return;
    const ev = a.hack === 'biodegradable-packaging' ? ['u4', 'u7'] : ['u6', 'u8'];
    ev.forEach((u, ui) => {
      if (ui === 1 && R() < 0.3) return;
      const c: Record<string, number> = {};
      const q = a._q ?? 0.7;
      CRIT[a.hack].list.forEach(([k]) => {
        c[k] = Math.max(2, Math.min(10, Math.round(q * 10 + (R() - 0.5) * 3)));
      });
      (scores[a.ref] = scores[a.ref] || {})[u] = {
        c,
        comment: pick(['Clear problem and a credible plan to test it.', 'Strong team; evidence needs more lab data.', 'Good idea but cost assumptions look optimistic.', 'Well thought-out pilot plan with measurable outcomes.', 'Needs a clearer path to scale beyond one district.']),
        rec: q > 0.8 ? 'Strongly recommend' : q > 0.62 ? 'Recommend' : q > 0.52 ? 'Hold' : 'Do not recommend',
        coi: true,
        state: 'submitted',
        at: new Date(Math.min(Date.now() - 36e5, Date.parse(a.submitted) + 864e5 * int(2, 6))).toISOString(),
      };
    });
  });
  apps.forEach((a) => delete a._q);

  const MS = mnSeed(apps);
  return {
    v: 7,
    evals: evSeed(apps),
    apps,
    scores,
    mentors: MS.mentors,
    sessions: MS.sessions,
    users: ADM_USERS0.map((u) => ({ ...u })),
    results: {},
    audit: [{ at: new Date().toISOString(), by: 'system', act: 'Sample data loaded', det: `${apps.length} sample applications` }],
  };
}
