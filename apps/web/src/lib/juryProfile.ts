import {
  MN_FREE,
  MN_ORGT,
  type AdminUser,
  type JuryMemberRecord,
  type MentorCert,
  type MentorEducation,
} from '@hiive/shared';
import { lookupTupleLabel } from './mentorDetails';

export interface JuryFormValues {
  salutation: string;
  full_name: string;
  gender: string;
  nationality: string;
  email: string;
  mobile: string;
  state: string;
  city: string;
  linkedin_url: string;
  id_type: string;
  id_file_path: string;
  photo_path: string;
  education: MentorEducation[];
  certifications: MentorCert[];
  cert_files: string[];
  assoc_org: boolean;
  org_name: string;
  org_type: string;
  designation: string;
  department: string;
  org_city: string;
  org_since: string;
  org_email: string;
  noc_file_path: string;
  freelance_status: string;
  experience_years: number;
  prev_judged: string;
  prev_judged_details: string;
  domains: string[];
  expertise_areas: string[];
  research_summary: string;
  publications_count: string;
  patents_count: string;
  scholar_url: string;
  bio: string;
  hackathons: string[];
  evaluation_mode: string;
  languages: string[];
  cv_file_path: string;
}

export const JURY_SALUTATION_OPTIONS = ['Dr.', 'Prof.', 'Mr.', 'Ms.', 'Mx.'] as const;
export const JURY_GENDER_OPTIONS = ['Female', 'Male', 'Other', 'Prefer not to say'] as const;
export const JURY_NATIONALITY_OPTIONS = [
  { value: 'indian', label: 'Indian' },
  { value: 'oci', label: 'OCI / NRI' },
  { value: 'other', label: 'Other' },
] as const;

export const PREV_JUDGED_OPTIONS = [
  { value: 'no', label: 'No prior jury / evaluation panel' },
  { value: '1-5', label: '1–5 hackathons / innovation panels' },
  { value: '5plus', label: '5+ hackathons / innovation panels' },
] as const;

export function createInitialJuryFormValues(user: AdminUser): JuryFormValues {
  const defaultHacks = user.hacks.filter((h) => h && h !== '*');
  return {
    salutation: 'Dr.',
    full_name: user.name || '',
    gender: '',
    nationality: 'indian',
    email: user.email || '',
    mobile: '',
    state: 'Maharashtra',
    city: '',
    linkedin_url: '',
    id_type: 'aadhaar',
    id_file_path: '',
    photo_path: '',
    education: [{ deg: 'master', sub: '', inst: '', year: '' }],
    certifications: [],
    cert_files: [],
    assoc_org: true,
    org_name: '',
    org_type: 'academic',
    designation: '',
    department: '',
    org_city: '',
    org_since: '',
    org_email: '',
    noc_file_path: '',
    freelance_status: 'consultant',
    experience_years: 5,
    prev_judged: 'no',
    prev_judged_details: '',
    domains: ['technology'],
    expertise_areas: [],
    research_summary: '',
    publications_count: '0',
    patents_count: '0',
    scholar_url: '',
    bio: '',
    hackathons: defaultHacks.length ? defaultHacks : ['biodegradable-packaging'],
    evaluation_mode: 'both',
    languages: ['en'],
    cv_file_path: '',
  };
}

export function juryRecordToFormValues(
  record: JuryMemberRecord,
  user: AdminUser
): JuryFormValues {
  return {
    salutation: record.sal || 'Dr.',
    full_name: record.name || user.name || '',
    gender: record.gender || '',
    nationality: record.nat || 'indian',
    email: record.email || user.email || '',
    mobile: record.mobile || '',
    state: record.state || 'Maharashtra',
    city: record.city || '',
    linkedin_url: record.li || '',
    id_type: record.idt || 'aadhaar',
    id_file_path: record.idf || '',
    photo_path: record.photo || '',
    education: record.edu?.length
      ? record.edu.map((e) => ({ ...e }))
      : [{ deg: 'master', sub: '', inst: '', year: '' }],
    certifications: record.certs?.length ? record.certs.map((c) => ({ ...c })) : [],
    cert_files: record.certFiles ? [...record.certFiles] : [],
    assoc_org: record.assoc !== 'no',
    org_name: record.org || '',
    org_type: record.orgt || 'academic',
    designation: record.desig || '',
    department: record.dept || '',
    org_city: record.orgCity || '',
    org_since: record.orgSince || '',
    org_email: record.orgEmail || '',
    noc_file_path: record.noc || '',
    freelance_status: record.free || 'consultant',
    experience_years: Number(record.exp || 0),
    prev_judged: record.prevEval || 'no',
    prev_judged_details: record.prevEvalDet || '',
    domains: record.doms ? [...record.doms] : [],
    expertise_areas: record.areas ? [...record.areas] : [],
    research_summary: record.research || '',
    publications_count: record.pubs ?? '0',
    patents_count: record.pat ?? '0',
    scholar_url: record.scholar || '',
    bio: record.bio || '',
    hackathons: record.hacks ? [...record.hacks] : ['biodegradable-packaging'],
    evaluation_mode: record.mode || 'both',
    languages: record.langs?.length ? [...record.langs] : ['en'],
    cv_file_path: record.cv || '',
  };
}

export function validateJuryApplication(values: JuryFormValues): string | null {
  if (!values.full_name.trim()) return 'Enter your full name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) return 'Enter a valid email address.';
  if (!/^\d{10}$/.test(values.mobile.trim())) return 'Enter a valid 10-digit mobile number.';
  if (!values.state.trim()) return 'Select your state.';
  if (!values.city.trim()) return 'Enter your city.';
  if (values.linkedin_url.trim() && !/^https?:\/\/.+\..+/i.test(values.linkedin_url.trim())) {
    return 'LinkedIn URL must start with http:// or https://.';
  }
  if (!values.id_type.trim()) return 'Select an ID type.';
  if (!values.id_file_path.trim()) return 'Upload your government ID document.';
  const validEdu = values.education.some((e) => e.deg.trim() && e.inst.trim());
  if (!validEdu) return 'Add at least one education entry with degree and institution.';
  if (values.assoc_org) {
    if (!values.org_name.trim()) return 'Enter your organisation name.';
    if (!values.org_type.trim()) return 'Select your organisation type.';
    if (!values.designation.trim()) return 'Enter your designation.';
  } else if (!values.freelance_status.trim()) {
    return 'Select your independent / freelance status.';
  }
  if (!values.domains.length) return 'Select at least one domain.';
  if (!values.expertise_areas.length) return 'Select at least one expertise area.';
  if (!values.research_summary.trim()) return 'Enter your evaluation or domain experience summary.';
  if (!values.bio.trim()) return 'Enter your jury bio.';
  if (!values.hackathons.length) return 'Select at least one hackathon.';
  if (!values.evaluation_mode.trim()) return 'Select evaluation mode.';
  if (!values.languages.length) return 'Select at least one language.';
  return null;
}

export function validateVerifiedJuryUpdates(values: JuryFormValues): string | null {
  if (!/^\d{10}$/.test(values.mobile.trim())) return 'Enter a valid 10-digit mobile number.';
  if (!values.state.trim()) return 'Select your state.';
  if (!values.city.trim()) return 'Enter your city.';
  if (values.linkedin_url.trim() && !/^https?:\/\/.+\..+/i.test(values.linkedin_url.trim())) {
    return 'LinkedIn URL must start with http:// or https://.';
  }
  if (values.assoc_org) {
    if (!values.org_name.trim()) return 'Enter your organisation name.';
    if (!values.org_type.trim()) return 'Select your organisation type.';
    if (!values.designation.trim()) return 'Enter your designation.';
  } else if (!values.freelance_status.trim()) {
    return 'Select your independent / freelance status.';
  }
  if (!values.expertise_areas.length) return 'Select at least one expertise area.';
  if (!values.languages.length) return 'Select at least one language.';
  return null;
}

export function extractAllowedVerifiedJuryPatch(
  values: JuryFormValues
): Partial<JuryMemberRecord> {
  return {
    state: values.state.trim(),
    city: values.city.trim(),
    mobile: values.mobile.trim(),
    li: values.linkedin_url.trim(),
    photo: values.photo_path.trim(),
    assoc: values.assoc_org ? 'yes' : 'no',
    org: values.assoc_org ? values.org_name.trim() : '',
    orgt: values.assoc_org ? values.org_type.trim() : '',
    desig: values.assoc_org ? values.designation.trim() : '',
    dept: values.assoc_org ? values.department.trim() : '',
    orgCity: values.assoc_org ? values.org_city.trim() : '',
    orgSince: values.assoc_org ? values.org_since.trim() : '',
    orgEmail: values.assoc_org ? values.org_email.trim() : '',
    noc: values.assoc_org ? values.noc_file_path.trim() : '',
    free: values.assoc_org ? '' : values.freelance_status.trim(),
    areas: [...values.expertise_areas],
    langs: [...values.languages],
  };
}

export function formValuesToJuryRecord(
  values: JuryFormValues,
  existing: JuryMemberRecord | undefined,
  user: AdminUser
): JuryMemberRecord {
  const cleanEmail = (values.email || user.email).trim().toLowerCase();
  const ref = existing?.ref || `HIV-JR-${String(Math.floor(100000 + Math.random() * 900000))}`;
  return {
    id: existing?.id || `jr_${Date.now().toString(36)}`,
    ref,
    sal: values.salutation.trim(),
    name: values.full_name.trim(),
    gender: values.gender.trim(),
    nat: values.nationality.trim() || 'indian',
    email: cleanEmail,
    mobile: values.mobile.trim(),
    state: values.state.trim() || 'Maharashtra',
    city: values.city.trim(),
    li: values.linkedin_url.trim(),
    idt: values.id_type.trim(),
    idf: values.id_file_path.trim(),
    photo: values.photo_path.trim(),
    edu: values.education.filter((e) => e.deg.trim() || e.inst.trim()),
    certs: values.certifications.filter((c) => c.name.trim() || c.body.trim()),
    certFiles: [...values.cert_files],
    assoc: values.assoc_org ? 'yes' : 'no',
    org: values.assoc_org ? values.org_name.trim() : '',
    orgt: values.assoc_org ? values.org_type.trim() : '',
    desig: values.assoc_org ? values.designation.trim() : '',
    dept: values.assoc_org ? values.department.trim() : '',
    orgCity: values.assoc_org ? values.org_city.trim() : '',
    orgSince: values.assoc_org ? values.org_since.trim() : '',
    orgEmail: values.assoc_org ? values.org_email.trim() : '',
    noc: values.assoc_org ? values.noc_file_path.trim() : '',
    free: values.assoc_org ? '' : values.freelance_status.trim(),
    exp: Math.max(0, Number(values.experience_years) || 0),
    prevEval: values.prev_judged.trim(),
    prevEvalDet: values.prev_judged_details.trim(),
    doms: [...values.domains],
    areas: [...values.expertise_areas],
    research: values.research_summary.trim(),
    pubs: String(values.publications_count ?? '0').trim(),
    pat: String(values.patents_count ?? '0').trim(),
    scholar: values.scholar_url.trim(),
    bio: values.bio.trim(),
    hacks: [...values.hackathons],
    mode: values.evaluation_mode.trim(),
    langs: [...values.languages],
    cv: values.cv_file_path.trim(),
    status: 'pending',
    at: existing?.at || new Date().toISOString(),
    sample: false,
  };
}

export function getJuryOrgTypeLabel(jury: JuryMemberRecord): string {
  if (jury.assoc === 'no') {
    return jury.free ? lookupTupleLabel(MN_FREE, jury.free) : 'Independent';
  }
  return jury.orgt ? lookupTupleLabel(MN_ORGT, jury.orgt) : '—';
}
