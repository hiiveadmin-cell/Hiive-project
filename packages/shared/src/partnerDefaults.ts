import { PARTNERS } from './constants.js';
import type {
  AdminUser,
  JuryMemberRecord,
  MentorRecord,
  PartnerSignupCategory,
} from './types.js';

export interface PartnerOrganizationDefaults {
  partnerId: string;
  assoc: 'yes';
  org: string;
  orgt: string;
  orgEmail: string;
  hacks: string[];
}

export interface PartnerMemberOptionalFields {
  sal?: string;
  org?: string;
  orgt?: string;
  orgEmail?: string;
  orgCity?: string;
  desig?: string;
  dept?: string;
  city?: string;
  state?: string;
  bio?: string;
  hacks?: string[];
  hours?: string;
  mode?: string;
  langs?: string[];
  doms?: string[];
  areas?: string[];
  exp?: number;
}

export function mapPartnerCategoryToOrgType(category?: PartnerSignupCategory): string {
  if (category === 'Universities') return 'academic';
  if (category === 'Community') return 'ngo';
  if (category === 'Government') return 'state';
  return 'enterprise';
}

function inferCatalogOrgType(
  catalogId: string | undefined,
  category?: PartnerSignupCategory
): string {
  if (category) return mapPartnerCategoryToOrgType(category);
  if (catalogId === 'dbatu' || catalogId === 'shivaji' || catalogId === 'new-partner') {
    return 'academic';
  }
  if (catalogId === 'iicare') {
    return 'ngo';
  }
  return 'enterprise';
}

export function resolvePartnerOrganizationDefaults(
  partnerUser: Pick<AdminUser, 'id' | 'name' | 'email' | 'partnerCategory' | 'hacks'>,
  customOrgName?: string
): PartnerOrganizationDefaults {
  const email = partnerUser.email?.trim().toLowerCase() || '';
  const name = partnerUser.name?.trim() || '';
  const matchedCatalog = PARTNERS.find(
    (p) =>
      p.id.toLowerCase() === partnerUser.id.toLowerCase() ||
      (email && email.includes(p.id.toLowerCase())) ||
      (name && p.name.toLowerCase() === name.toLowerCase())
  );

  const resolvedOrg =
    customOrgName?.trim() ||
    matchedCatalog?.name ||
    name ||
    'Partner Organisation';

  return {
    partnerId: partnerUser.id,
    assoc: 'yes',
    org: resolvedOrg,
    orgt: inferCatalogOrgType(matchedCatalog?.id, partnerUser.partnerCategory),
    orgEmail: email,
    hacks: resolveScopedHackathons(partnerUser),
  };
}

export function resolveScopedHackathons(
  partnerUser: Pick<AdminUser, 'hacks'>,
  explicit?: string[]
): string[] {
  if (explicit !== undefined) return [...explicit];
  const scoped = (partnerUser.hacks || []).filter((h) => h && h !== '*');
  return scoped.length > 0 ? scoped : ['biodegradable-packaging'];
}

export function applyPartnerDefaultsToMentorRecord(
  record: MentorRecord,
  partnerUser: Pick<AdminUser, 'id' | 'name' | 'email' | 'partnerCategory' | 'hacks'>
): MentorRecord {
  const defaults = resolvePartnerOrganizationDefaults(partnerUser, record.org);
  const nowIso = new Date().toISOString();

  return {
    ...record,
    partnerId: partnerUser.id,
    assoc: 'yes',
    org: record.org?.trim() || defaults.org,
    orgt: record.orgt?.trim() || defaults.orgt,
    orgEmail: record.orgEmail?.trim() || defaults.orgEmail,
    hacks: resolveScopedHackathons(partnerUser, record.hacks),
    status: 'approved',
    decided: record.decided || {
      by: partnerUser.id,
      at: nowIso,
      note: 'Approved automatically via Partner Portal',
    },
  };
}

export function applyPartnerDefaultsToJuryRecord(
  record: JuryMemberRecord,
  partnerUser: Pick<AdminUser, 'id' | 'name' | 'email' | 'partnerCategory' | 'hacks'>
): JuryMemberRecord {
  const defaults = resolvePartnerOrganizationDefaults(partnerUser, record.org);
  const nowIso = new Date().toISOString();

  return {
    ...record,
    partnerId: partnerUser.id,
    assoc: 'yes',
    org: record.org?.trim() || defaults.org,
    orgt: record.orgt?.trim() || defaults.orgt,
    orgEmail: record.orgEmail?.trim() || defaults.orgEmail,
    hacks: resolveScopedHackathons(partnerUser, record.hacks?.length ? record.hacks : undefined),
    status: 'approved',
    decided: record.decided || {
      by: partnerUser.id,
      at: nowIso,
      note: 'Approved automatically via Partner Portal',
    },
  };
}

export function buildApprovedPartnerMentorRecord(params: {
  partnerUser: Pick<AdminUser, 'id' | 'name' | 'email' | 'partnerCategory' | 'hacks'>;
  name: string;
  email: string;
  mobile: string;
  optionalFields?: PartnerMemberOptionalFields;
  id?: string;
  ref?: string;
}): MentorRecord {
  const { partnerUser, name, email, mobile, optionalFields, id, ref } = params;
  const defaults = resolvePartnerOrganizationDefaults(partnerUser);
  const nowIso = new Date().toISOString();
  const cleanEmail = email.trim().toLowerCase();
  const org = optionalFields?.org !== undefined ? optionalFields.org.trim() : defaults.org;
  const orgt = optionalFields?.orgt !== undefined ? optionalFields.orgt.trim() : defaults.orgt;
  const orgEmail =
    optionalFields?.orgEmail !== undefined ? optionalFields.orgEmail.trim() : defaults.orgEmail;
  const assoc = org || orgt || orgEmail ? 'yes' : 'no';

  return {
    id: id || `mn_${Date.now().toString(36)}`,
    ref: ref || `HIV-MN-${String(Math.floor(100000 + Math.random() * 900000))}`,
    sal: optionalFields?.sal?.trim() || '',
    name: name.trim(),
    gender: '',
    nat: '',
    email: cleanEmail,
    mobile: mobile.trim(),
    state: optionalFields?.state?.trim() || '',
    city: optionalFields?.city?.trim() || '',
    li: '',
    idt: '',
    idf: '',
    photo: '',
    edu: [],
    certs: [],
    certFiles: [],
    assoc,
    org,
    orgt,
    desig: optionalFields?.desig?.trim() || '',
    dept: optionalFields?.dept?.trim() || '',
    orgCity: optionalFields?.orgCity?.trim() || '',
    orgSince: '',
    orgEmail,
    noc: '',
    free: '',
    exp: Math.max(0, Number(optionalFields?.exp) || 0),
    prevm: '',
    prevmDet: '',
    doms: optionalFields?.doms ? [...optionalFields.doms] : [],
    areas: optionalFields?.areas ? [...optionalFields.areas] : [],
    research: '',
    pubs: '',
    pat: '',
    scholar: '',
    bio: optionalFields?.bio?.trim() || '',
    hacks: resolveScopedHackathons(partnerUser, optionalFields?.hacks),
    hours: optionalFields?.hours?.trim() || '',
    mode: optionalFields?.mode?.trim() || '',
    langs: optionalFields?.langs ? [...optionalFields.langs] : [],
    cv: '',
    status: 'approved',
    at: nowIso,
    sample: false,
    partnerId: partnerUser.id,
    decided: {
      by: partnerUser.id,
      at: nowIso,
      note: 'Approved automatically via Partner Portal',
    },
  };
}

export function buildApprovedPartnerJuryRecord(params: {
  partnerUser: Pick<AdminUser, 'id' | 'name' | 'email' | 'partnerCategory' | 'hacks'>;
  name: string;
  email: string;
  mobile: string;
  category?: PartnerSignupCategory;
  optionalFields?: PartnerMemberOptionalFields;
  id?: string;
  ref?: string;
}): JuryMemberRecord {
  const { partnerUser, name, email, mobile, category, optionalFields, id, ref } = params;
  const defaults = resolvePartnerOrganizationDefaults(partnerUser);
  const nowIso = new Date().toISOString();
  const cleanEmail = email.trim().toLowerCase();
  const org = optionalFields?.org !== undefined ? optionalFields.org.trim() : defaults.org;
  const orgt = optionalFields?.orgt !== undefined ? optionalFields.orgt.trim() : defaults.orgt;
  const orgEmail =
    optionalFields?.orgEmail !== undefined ? optionalFields.orgEmail.trim() : defaults.orgEmail;
  const assoc = org || orgt || orgEmail ? 'yes' : 'no';

  return {
    id: id || `jr_${Date.now().toString(36)}`,
    ref: ref || `HIV-JR-${String(Math.floor(100000 + Math.random() * 900000))}`,
    sal: optionalFields?.sal?.trim() || '',
    name: name.trim(),
    gender: '',
    nat: '',
    email: cleanEmail,
    mobile: mobile.trim(),
    phone: mobile.trim(),
    state: optionalFields?.state?.trim() || '',
    city: optionalFields?.city?.trim() || '',
    li: '',
    idt: '',
    idf: '',
    photo: '',
    edu: [],
    certs: [],
    certFiles: [],
    assoc,
    org,
    orgt,
    desig: optionalFields?.desig?.trim() || '',
    dept: optionalFields?.dept?.trim() || '',
    orgCity: optionalFields?.orgCity?.trim() || '',
    orgSince: '',
    orgEmail,
    noc: '',
    free: '',
    exp: Math.max(0, Number(optionalFields?.exp) || 0),
    prevEval: '',
    prevEvalDet: '',
    doms: optionalFields?.doms ? [...optionalFields.doms] : [],
    areas: optionalFields?.areas ? [...optionalFields.areas] : [],
    research: '',
    pubs: '',
    pat: '',
    scholar: '',
    bio: optionalFields?.bio?.trim() || '',
    hacks: resolveScopedHackathons(partnerUser, optionalFields?.hacks),
    mode: optionalFields?.mode?.trim() || '',
    langs: optionalFields?.langs ? [...optionalFields.langs] : [],
    cv: '',
    status: 'approved',
    at: nowIso,
    sample: false,
    partnerId: partnerUser.id,
    category: category || partnerUser.partnerCategory || 'Industry',
    createdAt: nowIso,
    decided: {
      by: partnerUser.id,
      at: nowIso,
      note: 'Approved automatically via Partner Portal',
    },
  };
}
