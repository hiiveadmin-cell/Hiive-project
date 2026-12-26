import {
  applyPartnerDefaultsToJuryRecord,
  applyPartnerDefaultsToMentorRecord,
  buildApprovedPartnerJuryRecord,
  buildApprovedPartnerMentorRecord,
  type AdminState,
  type AdminUser,
  type JuryMemberRecord,
  type MentorRecord,
  type PartnerMemberOptionalFields,
} from '@hiive/shared';
import { apiFetch, hasApiBackend } from './api';

function activateLinkedUser(
  users: AdminUser[],
  record: { id: string; sal?: string; name: string; email: string; hacks: string[] },
  role: 'mentor' | 'jury'
): AdminUser[] {
  const cleanEmail = record.email.trim().toLowerCase();
  const idx = users.findIndex(
    (u) =>
      (role === 'mentor' && u.mentorId === record.id) ||
      (role === 'jury' && u.juryId === record.id) ||
      u.email.trim().toLowerCase() === cleanEmail
  );
  const fullName = `${record.sal ? `${record.sal} ` : ''}${record.name}`.trim();
  const hacks = record.hacks.length ? [...record.hacks] : ['biodegradable-packaging'];

  if (idx >= 0) {
    return users.map((u, i) =>
      i === idx
        ? {
            ...u,
            role,
            active: true,
            hacks,
            ...(role === 'mentor' ? { mentorId: record.id } : { juryId: record.id }),
          }
        : u
    );
  }

  const created: AdminUser = {
    id: `${role === 'mentor' ? 'mn' : 'jr'}_${Date.now().toString(36)}`,
    name: fullName,
    email: cleanEmail,
    role,
    hacks,
    active: true,
    ...(role === 'mentor' ? { mentorId: record.id } : { juryId: record.id }),
  };
  return [...users, created];
}

export async function submitPartnerApprovedMentor(params: {
  partnerUser: AdminUser;
  form: PartnerMemberOptionalFields & {
    name: string;
    email: string;
    mobile: string;
  };
  updateAdm: (fn: (draft: AdminState) => AdminState) => void;
  logAudit: (act: string, det?: string, actorOverride?: string) => void;
  refreshAdminState: () => Promise<void>;
}): Promise<{ ok: true; mentor: MentorRecord } | { ok: false; error: string }> {
  const { partnerUser, form, updateAdm, logAudit, refreshAdminState } = params;
  const cleanEmail = form.email.trim().toLowerCase();
  const cleanMobile = form.mobile.replace(/\D/g, '');
  if (!form.name.trim()) {
    return { ok: false, error: 'Enter the mentor full name.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Enter a valid email address.' };
  }
  if (!/^\d{10}$/.test(cleanMobile)) {
    return { ok: false, error: 'Enter a valid 10-digit phone number.' };
  }

  const { name: _n, email: _e, mobile: _m, ...optionalFields } = form;
  let saved = buildApprovedPartnerMentorRecord({
    partnerUser,
    name: form.name,
    email: cleanEmail,
    mobile: cleanMobile,
    optionalFields,
  });

  if (hasApiBackend()) {
    const res = await apiFetch<{ mentor?: MentorRecord }>('/admin/partner/mentors', {
      method: 'POST',
      body: JSON.stringify({
        ...optionalFields,
        name: saved.name,
        email: saved.email,
        mobile: saved.mobile,
      }),
    });
    if (!res.ok) {
      return { ok: false, error: res.error || 'Failed to add mentor.' };
    }
    if (res.data.mentor) {
      saved = {
        ...res.data.mentor,
        status: 'approved',
        partnerId: partnerUser.id,
      };
    }
  }

  updateAdm((prev) => {
    const exists = prev.mentors.some(
      (m) => m.id === saved.id || m.email.trim().toLowerCase() === cleanEmail
    );
    return {
      ...prev,
      mentors: exists
        ? prev.mentors.map((m) =>
            m.id === saved.id || m.email.trim().toLowerCase() === cleanEmail ? saved : m
          )
        : [saved, ...prev.mentors],
      users: activateLinkedUser(prev.users, saved, 'mentor'),
    };
  });

  logAudit(
    'Partner added approved mentor',
    `${saved.ref} · ${saved.name} (${saved.org})`,
    partnerUser.name
  );
  if (hasApiBackend()) {
    void refreshAdminState();
  }
  return { ok: true, mentor: saved };
}

export async function associateExistingMentorForPartner(params: {
  partnerUser: AdminUser;
  email: string;
  adm: AdminState;
  updateAdm: (fn: (draft: AdminState) => AdminState) => void;
  logAudit: (act: string, det?: string) => void;
  refreshAdminState: () => Promise<void>;
}): Promise<{ ok: true; mentor?: MentorRecord } | { ok: false; error: string }> {
  const { partnerUser, email, adm, updateAdm, logAudit, refreshAdminState } = params;
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) {
    return { ok: false, error: 'Enter a mentor email address.' };
  }

  if (hasApiBackend()) {
    const res = await apiFetch<{ mentor?: MentorRecord }>('/admin/mentors/associate', {
      method: 'POST',
      body: JSON.stringify({ email: cleanEmail }),
    });
    if (!res.ok) {
      return { ok: false, error: res.error || 'Failed to associate mentor.' };
    }
    await refreshAdminState();
    logAudit('Partner associated approved mentor', cleanEmail);
    return { ok: true, mentor: res.data.mentor };
  }

  const existingMentor = adm.mentors.find((m) => m.email.trim().toLowerCase() === cleanEmail);
  const existingUser = adm.users.find(
    (u) => u.role === 'mentor' && u.email.trim().toLowerCase() === cleanEmail
  );
  if (!existingMentor && !existingUser) {
    return { ok: false, error: 'No mentor found with this email.' };
  }

  const nextRec = existingMentor
    ? applyPartnerDefaultsToMentorRecord(existingMentor, partnerUser)
    : buildApprovedPartnerMentorRecord({
        partnerUser,
        name: existingUser!.name,
        email: cleanEmail,
        mobile: '',
      });

  updateAdm((prev) => {
    const exists = prev.mentors.some(
      (m) => m.id === nextRec.id || m.email.trim().toLowerCase() === cleanEmail
    );
    return {
      ...prev,
      mentors: exists
        ? prev.mentors.map((m) =>
            m.id === nextRec.id || m.email.trim().toLowerCase() === cleanEmail ? nextRec : m
          )
        : [nextRec, ...prev.mentors],
      users: activateLinkedUser(prev.users, nextRec, 'mentor'),
    };
  });
  logAudit('Partner associated approved mentor', cleanEmail);
  return { ok: true, mentor: nextRec };
}

export async function removePartnerMentorAssociation(params: {
  mentorId: string;
  mentorName: string;
  updateAdm: (fn: (draft: AdminState) => AdminState) => void;
  logAudit: (act: string, det?: string) => void;
}): Promise<void> {
  const { mentorId, mentorName, updateAdm, logAudit } = params;
  if (hasApiBackend()) {
    void apiFetch(`/admin/mentors/${mentorId}/associate`, { method: 'DELETE' });
  }
  updateAdm((prev) => ({
    ...prev,
    mentors: prev.mentors.map((m) =>
      m.id === mentorId ? { ...m, partnerId: undefined } : m
    ),
  }));
  logAudit('Partner removed mentor', mentorName);
}

export async function submitPartnerApprovedJury(params: {
  partnerUser: AdminUser;
  form: PartnerMemberOptionalFields & {
    name: string;
    email: string;
    mobile: string;
  };
  updateAdm: (fn: (draft: AdminState) => AdminState) => void;
  logAudit: (act: string, det?: string) => void;
  refreshAdminState: () => Promise<void>;
}): Promise<{ ok: true; jury: JuryMemberRecord } | { ok: false; error: string }> {
  const { partnerUser, form, updateAdm, logAudit, refreshAdminState } = params;
  const cleanEmail = form.email.trim().toLowerCase();
  const cleanMobile = form.mobile.replace(/\D/g, '');
  if (!form.name.trim()) {
    return { ok: false, error: 'Enter the jury member name.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Enter a valid email address.' };
  }
  if (!/^\d{10}$/.test(cleanMobile)) {
    return { ok: false, error: 'Enter a valid 10-digit phone number.' };
  }

  const { name: _n, email: _e, mobile: _m, ...optionalFields } = form;
  let saved = buildApprovedPartnerJuryRecord({
    partnerUser,
    name: form.name,
    email: cleanEmail,
    mobile: cleanMobile,
    optionalFields,
  });

  if (hasApiBackend()) {
    const res = await apiFetch<{ jury?: JuryMemberRecord }>('/admin/partner/jury', {
      method: 'POST',
      body: JSON.stringify({
        ...optionalFields,
        name: saved.name,
        email: saved.email,
        mobile: saved.mobile,
      }),
    });
    if (!res.ok) {
      return { ok: false, error: res.error || 'Failed to add jury member.' };
    }
    if (res.data.jury) {
      saved = {
        ...res.data.jury,
        status: 'approved',
        partnerId: partnerUser.id,
      };
    }
  }

  updateAdm((prev) => {
    const current = prev.juryMembers || [];
    const exists = current.some(
      (j) => j.id === saved.id || j.email.trim().toLowerCase() === cleanEmail
    );
    return {
      ...prev,
      juryMembers: exists
        ? current.map((j) =>
            j.id === saved.id || j.email.trim().toLowerCase() === cleanEmail ? saved : j
          )
        : [saved, ...current],
      users: activateLinkedUser(prev.users, saved, 'jury'),
    };
  });

  logAudit('Partner added approved jury', `${saved.name} (${saved.email})`);
  if (hasApiBackend()) {
    void refreshAdminState();
  }
  return { ok: true, jury: saved };
}

export async function associateExistingJuryForPartner(params: {
  partnerUser: AdminUser;
  email: string;
  adm: AdminState;
  updateAdm: (fn: (draft: AdminState) => AdminState) => void;
  logAudit: (act: string, det?: string) => void;
  refreshAdminState: () => Promise<void>;
}): Promise<{ ok: true; jury?: JuryMemberRecord } | { ok: false; error: string }> {
  const { partnerUser, email, adm, updateAdm, logAudit, refreshAdminState } = params;
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) {
    return { ok: false, error: 'Enter a jury email address.' };
  }

  if (hasApiBackend()) {
    const res = await apiFetch<{ jury?: JuryMemberRecord }>('/admin/partner/jury/associate', {
      method: 'POST',
      body: JSON.stringify({ email: cleanEmail }),
    });
    if (!res.ok) {
      return { ok: false, error: res.error || 'Failed to associate jury member.' };
    }
    await refreshAdminState();
    logAudit('Partner associated approved jury', cleanEmail);
    return { ok: true, jury: res.data.jury };
  }

  const existingJury = (adm.juryMembers || []).find(
    (j) => j.email.trim().toLowerCase() === cleanEmail
  );
  const existingUser = adm.users.find(
    (u) => u.role === 'jury' && u.email.trim().toLowerCase() === cleanEmail
  );
  if (!existingJury && !existingUser) {
    return { ok: false, error: 'No jury found with this email.' };
  }

  const nextRec = existingJury
    ? applyPartnerDefaultsToJuryRecord(existingJury, partnerUser)
    : buildApprovedPartnerJuryRecord({
        partnerUser,
        name: existingUser!.name,
        email: cleanEmail,
        mobile: '',
      });

  updateAdm((prev) => {
    const current = prev.juryMembers || [];
    const exists = current.some(
      (j) => j.id === nextRec.id || j.email.trim().toLowerCase() === cleanEmail
    );
    return {
      ...prev,
      juryMembers: exists
        ? current.map((j) =>
            j.id === nextRec.id || j.email.trim().toLowerCase() === cleanEmail ? nextRec : j
          )
        : [nextRec, ...current],
      users: activateLinkedUser(prev.users, nextRec, 'jury'),
    };
  });
  logAudit('Partner associated approved jury', `${nextRec.name} (${nextRec.email})`);
  return { ok: true, jury: nextRec };
}

export async function removePartnerJuryAssociation(params: {
  juryId: string;
  juryName: string;
  updateAdm: (fn: (draft: AdminState) => AdminState) => void;
  logAudit: (act: string, det?: string) => void;
}): Promise<void> {
  const { juryId, juryName, updateAdm, logAudit } = params;
  if (hasApiBackend()) {
    void apiFetch(`/admin/partner/jury/${juryId}/associate`, { method: 'DELETE' });
  }
  updateAdm((prev) => ({
    ...prev,
    juryMembers: (prev.juryMembers || []).map((j) =>
      j.id === juryId ? { ...j, partnerId: undefined } : j
    ),
    juries: (prev.juries || []).filter((j) => j.id !== juryId),
  }));
  logAudit('Partner removed jury', juryName);
}
