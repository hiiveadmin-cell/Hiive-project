import { useEffect, useState } from 'react';
import {
  DOM,
  HACKS,
  ID_TYPES,
  MN_EXP,
  MN_FREE,
  MN_LANGS,
  MN_MODE,
  MN_ORGT,
  MN_QUAL,
  SEEDED_JURY_IDS,
  STATES,
  findJuryRecordForUser,
  resolvePartnerOrganizationDefaults,
  type JuryMemberRecord,
} from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { AdminShell } from './AdminShell';
import { PageTransition } from '../../components/MotionPrimitives';
import { apiFetch, hasApiBackend } from '../../lib/api';
import { openStoredMediaFile, resolveDisplayFileName } from '../../lib/mediaFiles';
import { uploadScopedFile } from '../../lib/uploadTracker';
import { formatPortalDate } from '../../lib/mentorPortal';
import {
  JURY_GENDER_OPTIONS,
  JURY_NATIONALITY_OPTIONS,
  JURY_SALUTATION_OPTIONS,
  PREV_JUDGED_OPTIONS,
  createInitialJuryFormValues,
  extractAllowedVerifiedJuryPatch,
  formValuesToJuryRecord,
  juryRecordToFormValues,
  validateJuryApplication,
  validateVerifiedJuryUpdates,
  type JuryFormValues,
} from '../../lib/juryProfile';

type FieldGroup = 'locked' | 'editable';

export function JuryPersonalDetailsPage() {
  const { user, adm, updateAdm, logAudit, refreshAdminState } = useApp();

  useEffect(() => {
    void refreshAdminState();
  }, [refreshAdminState]);

  const existingRecord = findJuryRecordForUser(user, adm.juryMembers || []);
  const partnerUser = existingRecord?.partnerId
    ? adm.users.find((u) => u.id === existingRecord.partnerId) || {
        id: existingRecord.partnerId,
        name: existingRecord.org || existingRecord.partnerId,
        email: existingRecord.orgEmail || '',
        hacks: existingRecord.hacks || [],
      }
    : undefined;
  const partnerDefaults = partnerUser ? resolvePartnerOrganizationDefaults(partnerUser) : undefined;
  const recordSignature = existingRecord
    ? `${existingRecord.id}|${existingRecord.status}|${existingRecord.mobile}|${existingRecord.state}|${existingRecord.city}|${existingRecord.org}|${(existingRecord.areas || []).length}|${(existingRecord.langs || []).length}`
    : 'none';

  const [values, setValues] = useState<JuryFormValues>(() =>
    existingRecord && user
      ? juryRecordToFormValues(existingRecord, user, partnerDefaults)
      : createInitialJuryFormValues(
          user || { id: '', name: '', email: '', role: 'jury', hacks: [], active: true }
        )
  );
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState('');
  const [err, setErr] = useState('');
  const [okMsg, setOkMsg] = useState('');

  useEffect(() => {
    if (!user) return;
    setValues(
      existingRecord
        ? juryRecordToFormValues(existingRecord, user, partnerDefaults)
        : createInitialJuryFormValues(user)
    );
  }, [recordSignature, user]);

  if (!user) return null;

  const status = existingRecord?.status;
  const isApproved = status === 'approved';
  const isPending = status === 'pending';
  const isPartnerPreApproved = Boolean(existingRecord?.partnerId);
  const isSeededDemoJury = !existingRecord && SEEDED_JURY_IDS.has(user.id);
  const canSubmitApplication = !existingRecord || status === 'rejected';

  const canEditField = (group: FieldGroup): boolean => {
    if (canSubmitApplication) return true;
    if (isApproved) return group === 'editable';
    return false;
  };

  const renderFieldBadge = (group: FieldGroup) => {
    if (!isApproved) return null;
    return group === 'editable' ? (
      <span className="ml-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
        Editable
      </span>
    ) : (
      <span className="ml-1.5 rounded-full bg-bg px-2 py-0.5 text-[10px] font-bold text-muted">
        Locked
      </span>
    );
  };

  const toggleMulti = (
    field: 'domains' | 'expertise_areas' | 'hackathons' | 'languages',
    item: string,
    group: FieldGroup
  ) => {
    if (!canEditField(group)) return;
    setValues((prev) => {
      const current = prev[field];
      const exists = current.includes(item);
      const next = exists ? current.filter((x) => x !== item) : [...current, item];
      return { ...prev, [field]: next };
    });
  };

  const handleSingleUpload = async (
    file: File | undefined,
    field: 'id_file_path' | 'photo_path' | 'noc_file_path' | 'cv_file_path'
  ) => {
    if (!file || !user) return;
    setErr('');
    setUploadingKey(field);
    const folderMap: Record<typeof field, string> = {
      id_file_path: 'ids',
      photo_path: 'photos',
      noc_file_path: 'noc',
      cv_file_path: 'cv',
    };
    try {
      const uploaded = await uploadScopedFile(file, folderMap[field], {
        bucket: 'jury',
        entityType: 'jury',
        entityRef: existingRecord?.ref || user.id,
        ownerId: user.id,
        ownerEmail: user.email,
        ownerLabel: values.full_name || user.name,
        field,
      });
      setValues((prev) => ({ ...prev, [field]: uploaded.storagePath }));
    } catch (uploadError) {
      setErr(uploadError instanceof Error ? uploadError.message : 'File upload failed.');
    } finally {
      setUploadingKey('');
    }
  };

  const handleCertFileUpload = async (file: File | undefined) => {
    if (!file || !user) return;
    setErr('');
    setUploadingKey('cert_files');
    try {
      const uploaded = await uploadScopedFile(file, 'certs', {
        bucket: 'jury',
        entityType: 'jury',
        entityRef: existingRecord?.ref || user.id,
        ownerId: user.id,
        ownerEmail: user.email,
        ownerLabel: values.full_name || user.name,
        field: 'cert_files',
      });
      setValues((prev) => ({
        ...prev,
        cert_files: [...prev.cert_files, uploaded.storagePath],
      }));
    } catch (uploadError) {
      setErr(uploadError instanceof Error ? uploadError.message : 'Certificate upload failed.');
    } finally {
      setUploadingKey('');
    }
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setOkMsg('');
    if (uploadingKey) {
      setErr('Wait for file upload to complete before submitting.');
      return;
    }

    const validationError = validateJuryApplication(values);
    if (validationError) {
      setErr(validationError);
      return;
    }

    setSaving(true);
    try {
      let savedRecord = formValuesToJuryRecord(values, existingRecord, user);

      if (hasApiBackend()) {
        const res = await apiFetch<{ jury: JuryMemberRecord }>('/admin/jury-profile', {
          method: 'POST',
          body: JSON.stringify(savedRecord),
        });
        if (!res.ok) {
          setErr(res.error);
          return;
        }
        savedRecord = res.data.jury;
      }

      updateAdm((prev) => {
        const list = prev.juryMembers || [];
        const idx = list.findIndex(
          (j) =>
            j.id === savedRecord.id ||
            j.email.trim().toLowerCase() === savedRecord.email.trim().toLowerCase()
        );
        const nextList = [...list];
        if (idx >= 0) nextList[idx] = savedRecord;
        else nextList.unshift(savedRecord);

        return {
          ...prev,
          juryMembers: nextList,
          users: prev.users.map((u) =>
            u.id === user.id || u.email.trim().toLowerCase() === savedRecord.email
              ? { ...u, juryId: savedRecord.id }
              : u
          ),
        };
      });

      logAudit('Submitted jury application', `${savedRecord.ref} · ${savedRecord.name}`);
      setOkMsg('Jury application submitted. It is now pending review by the HiiVE Admin team.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveVerifiedUpdates = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!existingRecord) return;
    setErr('');
    setOkMsg('');
    if (uploadingKey) {
      setErr('Wait for file upload to complete before saving.');
      return;
    }

    const validationError = validateVerifiedJuryUpdates(values);
    if (validationError) {
      setErr(validationError);
      return;
    }

    setSaving(true);
    try {
      const patch = extractAllowedVerifiedJuryPatch(values);
      let updatedRecord: JuryMemberRecord = { ...existingRecord, ...patch };

      if (hasApiBackend()) {
        const res = await apiFetch<{ jury: JuryMemberRecord }>('/admin/jury-profile', {
          method: 'PATCH',
          body: JSON.stringify(patch),
        });
        if (!res.ok) {
          setErr(res.error);
          return;
        }
        updatedRecord = res.data.jury;
      }

      updateAdm((prev) => ({
        ...prev,
        juryMembers: (prev.juryMembers || []).map((j) =>
          j.id === updatedRecord.id ||
          j.email.trim().toLowerCase() === updatedRecord.email.trim().toLowerCase()
            ? updatedRecord
            : j
        ),
      }));

      logAudit('Updated jury personal details', `${updatedRecord.ref} · ${updatedRecord.name}`);
      setOkMsg('Your editable jury profile details have been updated.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-honey focus:outline-none disabled:cursor-not-allowed disabled:opacity-65';

  return (
    <AdminShell title="Personal Details">
      <PageTransition keyId="jury-personal-details">
        <div data-section="jury-personal-details-page" className="space-y-5">
          <section
            data-section="jury-status-banner"
            className={`rounded-2xl border p-5 shadow-hiive ${
              isApproved || isSeededDemoJury
                ? 'border-emerald-200 bg-emerald-50'
                : status === 'rejected'
                  ? 'border-red-200 bg-red-50'
                  : 'border-honey-3 bg-honey-soft'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="font-heading text-base text-ink">
                {isApproved
                  ? 'Verified Jury Member'
                  : isSeededDemoJury
                    ? 'Pre-verified Demo Jury Account'
                    : isPending
                      ? 'Application Submitted · Pending Admin Verification'
                      : status === 'rejected'
                        ? 'Jury Application Rejected'
                        : 'Complete Your Jury Application'}
              </strong>
              {existingRecord?.ref && (
                <span className="rounded-full border border-line bg-card px-3 py-0.5 font-mono text-xs font-bold text-ink">
                  {existingRecord.ref}
                </span>
              )}
            </div>
            <p className="mt-1.5 mb-0 text-sm text-ink">
              {isApproved
                ? isPartnerPreApproved
                  ? 'Your jury profile was added and approved via a Partner organisation. Identity and credential fields are locked; you can update your contact, organisation, expertise, and language details below.'
                  : 'Your jury profile is verified. Identity and credential fields are locked; you can update your contact, organisation, expertise, and language details below.'
                : isSeededDemoJury
                  ? 'This seeded demo jury account is pre-verified for immediate evaluation. You may also submit a full jury profile application below.'
                  : isPending
                    ? `Submitted on ${formatPortalDate(existingRecord?.at)}. Your Jury Dashboard, Applications, Schedule, and Results tabs will unlock once an Admin approves your application.`
                    : status === 'rejected'
                      ? `${existingRecord?.decided?.reason || 'Your application was not approved.'}${existingRecord?.decided?.note ? ` — ${existingRecord.decided.note}` : ''} You can update your details and resubmit.`
                      : 'Submit your jury application below. Your Jury Dashboard and scoring access will unlock after Admin review and approval.'}
            </p>
          </section>

          {err && (
            <div
              role="alert"
              className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
            >
              {err}
            </div>
          )}

          {okMsg && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
              {okMsg}
            </div>
          )}

          <form
            onSubmit={
              isApproved
                ? (e) => void handleSaveVerifiedUpdates(e)
                : (e) => void handleSubmitApplication(e)
            }
            className="space-y-5"
          >
            <section
              data-section="jury-personal-info"
              className="rounded-2xl border border-line bg-card p-5 shadow-hiive"
            >
              <h3 className="m-0 mb-4 font-heading text-lg font-bold text-ink">
                1. Personal &amp; Identity Details
              </h3>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-muted">
                    Salutation {renderFieldBadge('locked')}
                  </label>
                  <select
                    disabled={!canEditField('locked')}
                    value={values.salutation}
                    onChange={(e) => setValues({ ...values, salutation: e.target.value })}
                    className={inputClass}
                  >
                    <option value="">Select</option>
                    {JURY_SALUTATION_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-muted">
                    Full Name <span className="text-saffron">*</span> {renderFieldBadge('locked')}
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!canEditField('locked')}
                    value={values.full_name}
                    onChange={(e) => setValues({ ...values, full_name: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-muted">
                    Gender {renderFieldBadge('locked')}
                  </label>
                  <select
                    disabled={!canEditField('locked')}
                    value={values.gender}
                    onChange={(e) => setValues({ ...values, gender: e.target.value })}
                    className={inputClass}
                  >
                    <option value="">Select</option>
                    {JURY_GENDER_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-muted">
                    Nationality {renderFieldBadge('locked')}
                  </label>
                  <select
                    disabled={!canEditField('locked')}
                    value={values.nationality}
                    onChange={(e) => setValues({ ...values, nationality: e.target.value })}
                    className={inputClass}
                  >
                    <option value="">Select</option>
                    {JURY_NATIONALITY_OPTIONS.map((n) => (
                      <option key={n.value} value={n.value}>
                        {n.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-muted">
                    Email <span className="text-saffron">*</span> {renderFieldBadge('locked')}
                  </label>
                  <input type="email" disabled value={values.email} className={inputClass} />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-muted">
                    Mobile (10 digits) <span className="text-saffron">*</span>{' '}
                    {renderFieldBadge('editable')}
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    disabled={!canEditField('editable')}
                    value={values.mobile}
                    onChange={(e) =>
                      setValues({
                        ...values,
                        mobile: e.target.value.replace(/\D/g, '').slice(0, 10),
                      })
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-muted">
                    State {renderFieldBadge('editable')}
                  </label>
                  <select
                    disabled={!canEditField('editable')}
                    value={values.state}
                    onChange={(e) => setValues({ ...values, state: e.target.value })}
                    className={inputClass}
                  >
                    <option value="">Select state</option>
                    {STATES.map(([en]) => (
                      <option key={en} value={en}>
                        {en}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-muted">
                    City {renderFieldBadge('editable')}
                  </label>
                  <input
                    type="text"
                    disabled={!canEditField('editable')}
                    value={values.city}
                    onChange={(e) => setValues({ ...values, city: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-muted">
                    LinkedIn URL {renderFieldBadge('editable')}
                  </label>
                  <input
                    type="url"
                    placeholder="https://linkedin.com/in/..."
                    disabled={!canEditField('editable')}
                    value={values.linkedin_url}
                    onChange={(e) => setValues({ ...values, linkedin_url: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-muted">
                    Government ID Type {renderFieldBadge('locked')}
                  </label>
                  <select
                    disabled={!canEditField('locked')}
                    value={values.id_type}
                    onChange={(e) => setValues({ ...values, id_type: e.target.value })}
                    className={inputClass}
                  >
                    <option value="">Select ID type</option>
                    {ID_TYPES.map(([k, en]) => (
                      <option key={k} value={k}>
                        {en}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-muted">
                    Government ID Document {renderFieldBadge('locked')}
                  </label>
                  {canEditField('locked') && (
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={(e) => void handleSingleUpload(e.target.files?.[0], 'id_file_path')}
                      className="block w-full text-xs text-muted"
                    />
                  )}
                  {values.id_file_path && (
                    <div className="mt-1 flex items-center gap-2 text-xs text-ink">
                      <span className="truncate">
                        {resolveDisplayFileName(values.id_file_path)}
                      </span>
                      {values.id_file_path.includes('/') && (
                        <button
                          type="button"
                          onClick={() => void openStoredMediaFile(values.id_file_path)}
                          className="cursor-pointer border-0 bg-transparent p-0 text-xs font-bold text-honey-dk underline"
                        >
                          View
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-muted">
                    Profile Photo {renderFieldBadge('editable')}
                  </label>
                  {canEditField('editable') && (
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleSingleUpload(e.target.files?.[0], 'photo_path')}
                      className="block w-full text-xs text-muted"
                    />
                  )}
                  {values.photo_path && (
                    <div className="mt-1 truncate text-xs text-ink">
                      {resolveDisplayFileName(values.photo_path)}
                    </div>
                  )}
                </div>
              </div>
            </section>

            <section
              data-section="jury-credentials-info"
              className="rounded-2xl border border-line bg-card p-5 shadow-hiive"
            >
              <h3 className="m-0 mb-4 font-heading text-lg font-bold text-ink">
                2. Academic, Organisation &amp; Judging Credentials
              </h3>

              <div className="mb-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-muted">
                    Education {renderFieldBadge('locked')}
                  </label>
                  {canEditField('locked') && (
                    <button
                      type="button"
                      onClick={() =>
                        setValues({
                          ...values,
                          education: [
                            ...values.education,
                            { deg: '', sub: '', inst: '', year: '' },
                          ],
                        })
                      }
                      className="cursor-pointer rounded-lg border border-line bg-bg px-2.5 py-1 text-xs font-semibold text-ink hover:bg-honey-soft"
                    >
                      + Add Education
                    </button>
                  )}
                </div>
                {values.education.map((edu, idx) => (
                  <div key={idx} className="grid gap-2 sm:grid-cols-4">
                    <select
                      disabled={!canEditField('locked')}
                      value={edu.deg}
                      onChange={(e) => {
                        const next = [...values.education];
                        next[idx] = { ...next[idx], deg: e.target.value };
                        setValues({ ...values, education: next });
                      }}
                      className={inputClass}
                    >
                      <option value="">Select degree</option>
                      {MN_QUAL.map(([k, en]) => (
                        <option key={k} value={k}>
                          {en}
                        </option>
                      ))}
                    </select>
                    <input
                      placeholder="Field / Subject"
                      disabled={!canEditField('locked')}
                      value={edu.sub}
                      onChange={(e) => {
                        const next = [...values.education];
                        next[idx] = { ...next[idx], sub: e.target.value };
                        setValues({ ...values, education: next });
                      }}
                      className={inputClass}
                    />
                    <input
                      placeholder="Institution"
                      disabled={!canEditField('locked')}
                      value={edu.inst}
                      onChange={(e) => {
                        const next = [...values.education];
                        next[idx] = { ...next[idx], inst: e.target.value };
                        setValues({ ...values, education: next });
                      }}
                      className={inputClass}
                    />
                    <input
                      placeholder="Year"
                      disabled={!canEditField('locked')}
                      value={edu.year}
                      onChange={(e) => {
                        const next = [...values.education];
                        next[idx] = { ...next[idx], year: e.target.value };
                        setValues({ ...values, education: next });
                      }}
                      className={inputClass}
                    />
                  </div>
                ))}
              </div>

              <div className="mb-4">
                <label className="mb-2 flex items-center gap-2 text-xs font-bold text-ink">
                  <input
                    type="checkbox"
                    disabled={!canEditField('editable')}
                    checked={values.assoc_org}
                    onChange={(e) => setValues({ ...values, assoc_org: e.target.checked })}
                  />
                  <span>Currently affiliated with an organisation {renderFieldBadge('editable')}</span>
                </label>

                {values.assoc_org ? (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-muted">
                        Organisation Name
                      </label>
                      <input
                        disabled={!canEditField('editable')}
                        value={values.org_name}
                        onChange={(e) => setValues({ ...values, org_name: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-muted">
                        Organisation Type
                      </label>
                      <select
                        disabled={!canEditField('editable')}
                        value={values.org_type}
                        onChange={(e) => setValues({ ...values, org_type: e.target.value })}
                        className={inputClass}
                      >
                        <option value="">Select organisation type</option>
                        {MN_ORGT.map(([k, en]) => (
                          <option key={k} value={k}>
                            {en}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-muted">
                        Designation
                      </label>
                      <input
                        disabled={!canEditField('editable')}
                        value={values.designation}
                        onChange={(e) => setValues({ ...values, designation: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-muted">Department</label>
                      <input
                        disabled={!canEditField('editable')}
                        value={values.department}
                        onChange={(e) => setValues({ ...values, department: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-muted">Official Email</label>
                      <input
                        type="email"
                        disabled={!canEditField('editable')}
                        value={values.org_email}
                        onChange={(e) => setValues({ ...values, org_email: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-muted">
                        NOC Document (optional)
                      </label>
                      {canEditField('editable') && (
                        <input
                          type="file"
                          accept=".pdf,image/*"
                          onChange={(e) =>
                            void handleSingleUpload(e.target.files?.[0], 'noc_file_path')
                          }
                          className="block w-full text-xs text-muted"
                        />
                      )}
                      {values.noc_file_path && (
                        <div className="mt-1 truncate text-xs text-ink">
                          {resolveDisplayFileName(values.noc_file_path)}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="max-w-xs">
                    <label className="mb-1 block text-xs font-bold text-muted">
                      Independent Status
                    </label>
                    <select
                      disabled={!canEditField('editable')}
                      value={values.freelance_status}
                      onChange={(e) => setValues({ ...values, freelance_status: e.target.value })}
                      className={inputClass}
                    >
                      <option value="">Select status</option>
                      {MN_FREE.map(([k, en]) => (
                        <option key={k} value={k}>
                          {en}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-muted">
                    Years of Experience {renderFieldBadge('locked')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    disabled={!canEditField('locked')}
                    value={values.experience_years}
                    onChange={(e) =>
                      setValues({ ...values, experience_years: Number(e.target.value) || 0 })
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-muted">
                    Prior Jury Experience {renderFieldBadge('locked')}
                  </label>
                  <select
                    disabled={!canEditField('locked')}
                    value={values.prev_judged}
                    onChange={(e) => setValues({ ...values, prev_judged: e.target.value })}
                    className={inputClass}
                  >
                    <option value="">Select</option>
                    {PREV_JUDGED_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-muted">
                    CV / Resume Upload {renderFieldBadge('locked')}
                  </label>
                  {canEditField('locked') && (
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={(e) => void handleSingleUpload(e.target.files?.[0], 'cv_file_path')}
                      className="block w-full text-xs text-muted"
                    />
                  )}
                  {values.cv_file_path && (
                    <div className="mt-1 truncate text-xs text-ink">
                      {resolveDisplayFileName(values.cv_file_path)}
                    </div>
                  )}
                </div>

                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="mb-1 block text-xs font-bold text-muted">
                    Evaluation &amp; Domain Experience Summary {renderFieldBadge('locked')}
                  </label>
                  <textarea
                    rows={3}
                    disabled={!canEditField('locked')}
                    value={values.research_summary}
                    onChange={(e) => setValues({ ...values, research_summary: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="mb-1 block text-xs font-bold text-muted">
                    Jury Bio {renderFieldBadge('locked')}
                  </label>
                  <textarea
                    rows={3}
                    disabled={!canEditField('locked')}
                    value={values.bio}
                    onChange={(e) => setValues({ ...values, bio: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-muted">
                    Supporting Certificates (optional) {renderFieldBadge('locked')}
                  </label>
                  {canEditField('locked') && (
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={(e) => void handleCertFileUpload(e.target.files?.[0])}
                      className="block w-full text-xs text-muted"
                    />
                  )}
                  {values.cert_files.length > 0 && (
                    <div className="mt-1 text-xs text-muted">
                      {values.cert_files.length} certificate file(s) attached
                    </div>
                  )}
                </div>
              </div>
            </section>

            <section
              data-section="jury-scope-preferences"
              className="rounded-2xl border border-line bg-card p-5 shadow-hiive"
            >
              <h3 className="m-0 mb-4 font-heading text-lg font-bold text-ink">
                3. Domains, Expertise &amp; Evaluation Preferences
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-muted">
                    Domains {renderFieldBadge('locked')}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(DOM).map(([k, d]) => {
                      const active = values.domains.includes(k);
                      return (
                        <button
                          key={k}
                          type="button"
                          disabled={!canEditField('locked')}
                          onClick={() => toggleMulti('domains', k, 'locked')}
                          className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                            active
                              ? 'border-honey bg-honey text-navy'
                              : 'border-line bg-bg text-ink hover:bg-honey-soft'
                          }`}
                        >
                          {d.en.n}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-muted">
                    Expertise Areas {renderFieldBadge('editable')}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {MN_EXP.map(([k, en]) => {
                      const active = values.expertise_areas.includes(k);
                      return (
                        <button
                          key={k}
                          type="button"
                          disabled={!canEditField('editable')}
                          onClick={() => toggleMulti('expertise_areas', k, 'editable')}
                          className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                            active
                              ? 'border-honey bg-honey text-navy'
                              : 'border-line bg-bg text-ink hover:bg-honey-soft'
                          }`}
                        >
                          {en}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-muted">
                    Hackathons to Evaluate {renderFieldBadge('locked')}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {HACKS.map((h) => {
                      const active = values.hackathons.includes(h.id);
                      return (
                        <button
                          key={h.id}
                          type="button"
                          disabled={!canEditField('locked')}
                          onClick={() => toggleMulti('hackathons', h.id, 'locked')}
                          className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                            active
                              ? 'border-honey bg-honey text-navy'
                              : 'border-line bg-bg text-ink hover:bg-honey-soft'
                          }`}
                        >
                          {h.en.n}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-muted">
                      Evaluation Mode {renderFieldBadge('locked')}
                    </label>
                    <select
                      disabled={!canEditField('locked')}
                      value={values.evaluation_mode}
                      onChange={(e) => setValues({ ...values, evaluation_mode: e.target.value })}
                      className={inputClass}
                    >
                      <option value="">Select mode</option>
                      {MN_MODE.map(([k, en]) => (
                        <option key={k} value={k}>
                          {en}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-muted">
                      Languages {renderFieldBadge('editable')}
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {MN_LANGS.map(([k, en]) => {
                        const active = values.languages.includes(k);
                        return (
                          <button
                            key={k}
                            type="button"
                            disabled={!canEditField('editable')}
                            onClick={() => toggleMulti('languages', k, 'editable')}
                            className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                              active
                                ? 'border-honey bg-honey text-navy'
                                : 'border-line bg-bg text-ink hover:bg-honey-soft'
                            }`}
                          >
                            {en}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {(canSubmitApplication || isApproved) && (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={saving || Boolean(uploadingKey)}
                  className="cursor-pointer rounded-xl border border-honey bg-gradient-to-br from-honey-2 to-honey px-5 py-2.5 text-sm font-bold text-navy shadow-sm transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {uploadingKey
                    ? 'Uploading document...'
                    : saving
                      ? 'Saving...'
                      : isApproved
                        ? 'Save Editable Details'
                        : status === 'rejected'
                          ? 'Resubmit Jury Application'
                          : 'Submit Jury Application'}
                </button>
              </div>
            )}
          </form>
        </div>
      </PageTransition>
    </AdminShell>
  );
}
