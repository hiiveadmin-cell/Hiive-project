import type {
  AdminUser,
  MentorCert,
  MentorEducation,
  MentorRecord,
  PartnerOrganizationDefaults,
} from '@hiive/shared';

export interface MentorFormValues {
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
  prev_mentored: string;
  prev_mentored_details: string;
  domains: string[];
  expertise_areas: string[];
  research_summary: string;
  publications_count: string;
  patents_count: string;
  scholar_url: string;
  bio: string;
  hackathons: string[];
  hours_per_month: string;
  mentoring_mode: string;
  languages: string[];
  cv_file_path: string;
}

export const SALUTATION_OPTIONS = ['Dr.', 'Prof.', 'Mr.', 'Ms.', 'Mx.'] as const;
export const GENDER_OPTIONS = ['Female', 'Male', 'Other', 'Prefer not to say'] as const;
export const NATIONALITY_OPTIONS = [
  { value: 'indian', label: 'Indian' },
  { value: 'oci', label: 'OCI / NRI' },
  { value: 'other', label: 'Other' },
] as const;

export const PREV_MENTORED_OPTIONS = [
  { value: 'no', label: 'No prior mentoring' },
  { value: '1-5', label: '1–5 teams / startups' },
  { value: '5plus', label: '5+ teams / startups' },
] as const;

export function createInitialMentorFormValues(user: AdminUser): MentorFormValues {
  const defaultHacks = user.hacks.filter((h) => h && h !== '*');
  return {
    salutation: '',
    full_name: user.name || '',
    gender: '',
    nationality: '',
    email: user.email || '',
    mobile: '',
    state: '',
    city: '',
    linkedin_url: '',
    id_type: '',
    id_file_path: '',
    photo_path: '',
    education: [{ deg: '', sub: '', inst: '', year: '' }],
    certifications: [],
    cert_files: [],
    assoc_org: true,
    org_name: '',
    org_type: '',
    designation: '',
    department: '',
    org_city: '',
    org_since: '',
    org_email: '',
    noc_file_path: '',
    freelance_status: '',
    experience_years: 0,
    prev_mentored: '',
    prev_mentored_details: '',
    domains: [],
    expertise_areas: [],
    research_summary: '',
    publications_count: '',
    patents_count: '',
    scholar_url: '',
    bio: '',
    hackathons: defaultHacks,
    hours_per_month: '',
    mentoring_mode: '',
    languages: [],
    cv_file_path: '',
  };
}

export function mentorRecordToFormValues(
  record: MentorRecord,
  user: AdminUser,
  partnerDefaults?: PartnerOrganizationDefaults
): MentorFormValues {
  return {
    salutation: record.sal || '',
    full_name: record.name || user.name || '',
    gender: record.gender || '',
    nationality: record.nat || '',
    email: record.email || user.email || '',
    mobile: record.mobile || '',
    state: record.state || '',
    city: record.city || '',
    linkedin_url: record.li || '',
    id_type: record.idt || '',
    id_file_path: record.idf || '',
    photo_path: record.photo || '',
    education: record.edu?.length
      ? record.edu.map((e) => ({ ...e }))
      : [{ deg: '', sub: '', inst: '', year: '' }],
    certifications: record.certs?.length ? record.certs.map((c) => ({ ...c })) : [],
    cert_files: record.certFiles ? [...record.certFiles] : [],
    assoc_org: record.assoc !== 'no',
    org_name: record.org || partnerDefaults?.org || '',
    org_type: record.orgt || partnerDefaults?.orgt || '',
    designation: record.desig || '',
    department: record.dept || '',
    org_city: record.orgCity || '',
    org_since: record.orgSince || '',
    org_email: record.orgEmail || partnerDefaults?.orgEmail || '',
    noc_file_path: record.noc || '',
    freelance_status: record.free || '',
    experience_years: Number(record.exp || 0),
    prev_mentored: record.prevm || '',
    prev_mentored_details: record.prevmDet || '',
    domains: record.doms ? [...record.doms] : [],
    expertise_areas: record.areas ? [...record.areas] : [],
    research_summary: record.research || '',
    publications_count: record.pubs ?? '',
    patents_count: record.pat ?? '',
    scholar_url: record.scholar || '',
    bio: record.bio || '',
    hackathons: record.hacks?.length
      ? [...record.hacks]
      : partnerDefaults?.hacks
        ? [...partnerDefaults.hacks]
        : [],
    hours_per_month: record.hours || '',
    mentoring_mode: record.mode || '',
    languages: record.langs ? [...record.langs] : [],
    cv_file_path: record.cv || '',
  };
}

export function validateMentorApplication(values: MentorFormValues): string | null {
  if (!values.full_name.trim()) return 'Enter your full name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) return 'Enter a valid email address.';
  if (!/^\d{10}$/.test(values.mobile.trim())) return 'Enter a valid 10-digit mobile number.';
  if (values.linkedin_url.trim() && !/^https?:\/\/.+\..+/i.test(values.linkedin_url.trim())) {
    return 'LinkedIn URL must start with http:// or https://.';
  }
  return null;
}

export function validateVerifiedMentorUpdates(values: MentorFormValues): string | null {
  if (!/^\d{10}$/.test(values.mobile.trim())) {
    return 'Enter a valid 10-digit mobile number.';
  }
  if (values.linkedin_url.trim() && !/^https?:\/\/.+\..+/i.test(values.linkedin_url.trim())) {
    return 'LinkedIn URL must start with http:// or https://.';
  }
  return null;
}

export function extractAllowedVerifiedPatch(values: MentorFormValues): Partial<MentorRecord> {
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

export function formValuesToMentorRecord(
  values: MentorFormValues,
  existing: MentorRecord | undefined,
  user: AdminUser
): MentorRecord {
  const cleanEmail = (values.email || user.email).trim().toLowerCase();
  const ref = existing?.ref || `HIV-MN-${String(Math.floor(100000 + Math.random() * 900000))}`;
  return {
    id: existing?.id || `mn_${Date.now().toString(36)}`,
    ref,
    sal: values.salutation.trim(),
    name: values.full_name.trim(),
    gender: values.gender.trim(),
    nat: values.nationality.trim(),
    email: cleanEmail,
    mobile: values.mobile.trim(),
    state: values.state.trim(),
    city: values.city.trim(),
    li: values.linkedin_url.trim(),
    idt: values.id_type.trim(),
    idf: values.id_file_path.trim(),
    photo: values.photo_path.trim(),
    edu: values.education.filter((e) => e.deg.trim() || e.sub.trim() || e.inst.trim() || e.year.trim()),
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
    prevm: values.prev_mentored.trim(),
    prevmDet: values.prev_mentored_details.trim(),
    doms: [...values.domains],
    areas: [...values.expertise_areas],
    research: values.research_summary.trim(),
    pubs: String(values.publications_count ?? '').trim(),
    pat: String(values.patents_count ?? '').trim(),
    scholar: values.scholar_url.trim(),
    bio: values.bio.trim(),
    hacks: [...values.hackathons],
    hours: values.hours_per_month.trim(),
    mode: values.mentoring_mode.trim(),
    langs: [...values.languages],
    cv: values.cv_file_path.trim(),
    status: 'pending',
    at: existing?.at || new Date().toISOString(),
    sample: false,
  };
}
