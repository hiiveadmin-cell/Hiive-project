import { useEffect, useState } from 'react';
import {
  DOM,
  HACKS,
  ID_TYPES,
  MN_EXP,
  MN_FREE,
  MN_HOURS,
  MN_LANGS,
  MN_MODE,
  MN_ORGT,
  MN_QUAL,
  STATES,
  type MentorRecord,
} from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { AdminShell } from './AdminShell';
import { Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';
import { apiFetch, hasApiBackend } from '../../lib/api';
import { uploadScopedFile } from '../../lib/uploadTracker';
import { findMentorRecordForUser } from '../../lib/portalSidebars';
import { formatPortalDate } from '../../lib/mentorPortal';
import {
  GENDER_OPTIONS,
  NATIONALITY_OPTIONS,
  PREV_MENTORED_OPTIONS,
  SALUTATION_OPTIONS,
  createInitialMentorFormValues,
  extractAllowedVerifiedPatch,
  formValuesToMentorRecord,
  mentorRecordToFormValues,
  validateMentorApplication,
  validateVerifiedMentorUpdates,
  type MentorFormValues,
} from '../../lib/mentorProfile';
import '../../styles/mentorPersonalDetails.css';

type FieldGroup = 'locked' | 'editable';

export function MentorPersonalDetailsPage() {
  const { user, adm, updateAdm, logAudit, refreshAdminState } = useApp();

  useEffect(() => {
    void refreshAdminState();
  }, [refreshAdminState]);

  const existingRecord = findMentorRecordForUser(user, adm.mentors);
  const recordSignature = existingRecord
    ? `${existingRecord.id}|${existingRecord.status}|${existingRecord.mobile}|${existingRecord.state}|${existingRecord.city}|${existingRecord.org}`
    : 'none';

  const [values, setValues] = useState<MentorFormValues>(() =>
    existingRecord && user
      ? mentorRecordToFormValues(existingRecord, user)
      : createInitialMentorFormValues(
          user || { id: '', name: '', email: '', role: 'mentor', hacks: [], active: true }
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
        ? mentorRecordToFormValues(existingRecord, user)
        : createInitialMentorFormValues(user)
    );
  }, [recordSignature, user]);

  if (!user) return null;

  const status = existingRecord?.status;
  const isApproved = status === 'approved';
  const isPending = status === 'pending';
  const canSubmitApplication = !existingRecord || status === 'rejected';

  const canEditField = (group: FieldGroup): boolean => {
    if (canSubmitApplication) return true;
    if (isApproved) return group === 'editable';
    return false;
  };

  const renderFieldBadge = (group: FieldGroup) => {
    if (!isApproved) return null;
    return group === 'editable' ? (
      <span className="mpd-edit-tag">Editable</span>
    ) : (
      <span className="mpd-lock-tag">Locked</span>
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
    field: 'id_file_path' | 'photo_path' | 'noc_file_path' | 'cv_file_path',
    _folder: 'ids' | 'prev'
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
        bucket: 'mentor',
        entityType: 'mentor',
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
        bucket: 'mentor',
        entityType: 'mentor',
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

    const validationError = validateMentorApplication(values);
    if (validationError) {
      setErr(validationError);
      return;
    }

    setSaving(true);
    try {
      let savedRecord = formValuesToMentorRecord(values, existingRecord, user);

      if (hasApiBackend()) {
        const res = await apiFetch<{ mentor: MentorRecord }>('/admin/mentor-profile', {
          method: 'POST',
          body: JSON.stringify(savedRecord),
        });
        if (!res.ok) {
          setErr(res.error);
          return;
        }
        savedRecord = res.data.mentor;
      }

      updateAdm((prev) => {
        const idx = prev.mentors.findIndex(
          (m) =>
            m.id === savedRecord.id ||
            m.email.trim().toLowerCase() === savedRecord.email.trim().toLowerCase()
        );
        const mentors =
          idx >= 0
            ? prev.mentors.map((m, i) => (i === idx ? savedRecord : m))
            : [savedRecord, ...prev.mentors];
        const users = prev.users.map((u) =>
          u.id === user.id ? { ...u, mentorId: savedRecord.id } : u
        );
        return { ...prev, mentors, users };
      });

      logAudit('Submitted mentor application', `${savedRecord.ref} · ${savedRecord.name}`);
      setOkMsg('Mentor application submitted. Your status is now Pending review.');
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

    const validationError = validateVerifiedMentorUpdates(values);
    if (validationError) {
      setErr(validationError);
      return;
    }

    setSaving(true);
    try {
      const patch = extractAllowedVerifiedPatch(values);
      let updatedRecord: MentorRecord = { ...existingRecord, ...patch };

      if (hasApiBackend()) {
        const res = await apiFetch<{ mentor: MentorRecord }>('/admin/mentor-profile', {
          method: 'PATCH',
          body: JSON.stringify(patch),
        });
        if (!res.ok) {
          setErr(res.error);
          return;
        }
        updatedRecord = res.data.mentor;
      }

      updateAdm((prev) => ({
        ...prev,
        mentors: prev.mentors.map((m) =>
          m.id === existingRecord.id ||
          m.email.trim().toLowerCase() === existingRecord.email.trim().toLowerCase()
            ? updatedRecord
            : m
        ),
      }));

      logAudit('Updated mentor personal details', `${updatedRecord.ref} · ${updatedRecord.name}`);
      setOkMsg('Allowed personal details updated.');
    } finally {
      setSaving(false);
    }
  };

  const statusCardClass = existingRecord ? existingRecord.status : 'unsubmitted';

  return (
    <AdminShell title="Personal Details">
      <PageTransition keyId="mentor-personal-details">
        <div className="mpd-wrap">
          <div className={`mpd-status-card ${statusCardClass}`}>
            <div>
              <h2>
                {!existingRecord && 'Mentor Application Required'}
                {isPending && 'Application Status: Pending Review'}
                {status === 'rejected' && 'Application Status: Rejected'}
                {isApproved && 'Application Status: Verified & Approved'}
              </h2>
              <p>
                {!existingRecord &&
                  'Complete and submit your mentor application below. Dashboard and My teams remain locked until an administrator verifies your profile.'}
                {isPending &&
                  'Your mentor application has been submitted and is currently awaiting review. Other Mentor Portal tabs will unlock automatically once approved.'}
                {status === 'rejected' &&
                  'Your previous mentor application was not approved. Review the note below, update your details, and resubmit.'}
                {isApproved &&
                  'Your mentor account is verified and all Mentor Portal tabs are unlocked. Core application fields are locked; only state, city, mobile, LinkedIn URL, photo, organisation details, expertise areas, and languages can be updated.'}
              </p>
              {existingRecord && (
                <div className="mpd-status-meta">
                  <span>
                    Reference: <code>{existingRecord.ref}</code>
                  </span>
                  <span>Submitted: {formatPortalDate(existingRecord.at)}</span>
                  {existingRecord.decided?.at && (
                    <span>Reviewed: {formatPortalDate(existingRecord.decided.at)}</span>
                  )}
                  {existingRecord.decided?.reason && (
                    <span>Reason: {existingRecord.decided.reason}</span>
                  )}
                  {existingRecord.decided?.note && <span>Note: {existingRecord.decided.note}</span>}
                </div>
              )}
            </div>
            <span
              className={`pill ${
                isApproved ? 'open' : isPending ? 'soon' : status === 'rejected' ? 'bad' : 'mute'
              }`}
            >
              {isApproved
                ? 'Approved'
                : isPending
                  ? 'Pending review'
                  : status === 'rejected'
                    ? 'Rejected'
                    : 'Not submitted'}
            </span>
          </div>

          {err && (
            <div className="adm-banner err" role="alert">
              {err}
            </div>
          )}
          {okMsg && (
            <div className="adm-banner ok" role="status">
              {okMsg}
            </div>
          )}

          <form
            onSubmit={isApproved ? handleSaveVerifiedUpdates : handleSubmitApplication}
            className="mpd-wrap"
          >
            <section className="mpd-section">
              <div className="mpd-sec-head">
                <h3>
                  <Ic name="users" size={17} /> Personal & Identity Details
                </h3>
              </div>

              <div className="mpd-grid">
                <div className="mpd-fld">
                  <label>Salutation {renderFieldBadge('locked')}</label>
                  <select
                    disabled={!canEditField('locked')}
                    value={values.salutation}
                    onChange={(e) => setValues((p) => ({ ...p, salutation: e.target.value }))}
                  >
                    {SALUTATION_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mpd-fld">
                  <label>
                    Full Name <span className="req">*</span> {renderFieldBadge('locked')}
                  </label>
                  <input
                    required
                    disabled={!canEditField('locked')}
                    value={values.full_name}
                    onChange={(e) => setValues((p) => ({ ...p, full_name: e.target.value }))}
                  />
                </div>

                <div className="mpd-fld">
                  <label>Gender {renderFieldBadge('locked')}</label>
                  <select
                    disabled={!canEditField('locked')}
                    value={values.gender}
                    onChange={(e) => setValues((p) => ({ ...p, gender: e.target.value }))}
                  >
                    <option value="">Select</option>
                    {GENDER_OPTIONS.map((opt) => (
                      <option key={opt} value={opt.toLowerCase()}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mpd-fld">
                  <label>Nationality {renderFieldBadge('locked')}</label>
                  <select
                    disabled={!canEditField('locked')}
                    value={values.nationality}
                    onChange={(e) => setValues((p) => ({ ...p, nationality: e.target.value }))}
                  >
                    {NATIONALITY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mpd-fld">
                  <label>
                    Email <span className="req">*</span> {renderFieldBadge('locked')}
                  </label>
                  <input type="email" disabled value={values.email} />
                </div>

                <div className="mpd-fld">
                  <label>
                    Mobile <span className="req">*</span> {renderFieldBadge('editable')}
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    disabled={!canEditField('editable')}
                    placeholder="10-digit mobile number"
                    value={values.mobile}
                    onChange={(e) =>
                      setValues((p) => ({
                        ...p,
                        mobile: e.target.value.replace(/\D/g, '').slice(0, 10),
                      }))
                    }
                  />
                </div>

                <div className="mpd-fld">
                  <label>
                    State <span className="req">*</span> {renderFieldBadge('editable')}
                  </label>
                  <select
                    required
                    disabled={!canEditField('editable')}
                    value={values.state}
                    onChange={(e) => setValues((p) => ({ ...p, state: e.target.value }))}
                  >
                    {STATES.map(([en]) => (
                      <option key={en} value={en}>
                        {en}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mpd-fld">
                  <label>
                    City <span className="req">*</span> {renderFieldBadge('editable')}
                  </label>
                  <input
                    required
                    disabled={!canEditField('editable')}
                    value={values.city}
                    onChange={(e) => setValues((p) => ({ ...p, city: e.target.value }))}
                  />
                </div>

                <div className="mpd-fld">
                  <label>LinkedIn URL {renderFieldBadge('editable')}</label>
                  <input
                    type="url"
                    disabled={!canEditField('editable')}
                    placeholder="https://linkedin.com/in/..."
                    value={values.linkedin_url}
                    onChange={(e) => setValues((p) => ({ ...p, linkedin_url: e.target.value }))}
                  />
                </div>

                <div className="mpd-fld">
                  <label>
                    Government ID Type <span className="req">*</span> {renderFieldBadge('locked')}
                  </label>
                  <select
                    required
                    disabled={!canEditField('locked')}
                    value={values.id_type}
                    onChange={(e) => setValues((p) => ({ ...p, id_type: e.target.value }))}
                  >
                    {ID_TYPES.map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mpd-fld">
                  <label>
                    ID Document <span className="req">*</span> {renderFieldBadge('locked')}
                  </label>
                  <div className="mpd-file-row">
                    {canEditField('locked') && (
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) => void handleSingleUpload(e.target.files?.[0], 'id_file_path', 'ids')}
                      />
                    )}
                    <span className="mpd-file-pill">
                      {uploadingKey === 'id_file_path'
                        ? 'Uploading...'
                        : values.id_file_path || 'No file uploaded'}
                    </span>
                  </div>
                </div>

                <div className="mpd-fld">
                  <label>Profile Photo {renderFieldBadge('editable')}</label>
                  <div className="mpd-file-row">
                    {canEditField('editable') && (
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp"
                        onChange={(e) => void handleSingleUpload(e.target.files?.[0], 'photo_path', 'prev')}
                      />
                    )}
                    <span className="mpd-file-pill">
                      {uploadingKey === 'photo_path'
                        ? 'Uploading...'
                        : values.photo_path || 'No photo uploaded'}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            <section className="mpd-section">
              <div className="mpd-sec-head">
                <h3>
                  <Ic name="building" size={17} /> Organisation & Experience Details
                </h3>
              </div>

              <div className="mpd-grid">
                <div className="mpd-fld mpd-full">
                  <label>
                    Associated with an organisation? {renderFieldBadge('editable')}
                  </label>
                  <div className="yn-row">
                    {[
                      { val: true, lbl: 'Yes' },
                      { val: false, lbl: 'No' },
                    ].map((opt) => (
                      <button
                        key={String(opt.val)}
                        type="button"
                        disabled={!canEditField('editable')}
                        className={`yn-btn${values.assoc_org === opt.val ? ' on' : ''}`}
                        onClick={() => setValues((p) => ({ ...p, assoc_org: opt.val }))}
                      >
                        {opt.lbl}
                      </button>
                    ))}
                  </div>
                </div>

                {values.assoc_org ? (
                  <>
                    <div className="mpd-fld">
                      <label>
                        Organisation Name <span className="req">*</span> {renderFieldBadge('editable')}
                      </label>
                      <input
                        required
                        disabled={!canEditField('editable')}
                        value={values.org_name}
                        onChange={(e) => setValues((p) => ({ ...p, org_name: e.target.value }))}
                      />
                    </div>

                    <div className="mpd-fld">
                      <label>
                        Organisation Type <span className="req">*</span> {renderFieldBadge('editable')}
                      </label>
                      <select
                        required
                        disabled={!canEditField('editable')}
                        value={values.org_type}
                        onChange={(e) => setValues((p) => ({ ...p, org_type: e.target.value }))}
                      >
                        {MN_ORGT.map(([key, label]) => (
                          <option key={key} value={key}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="mpd-fld">
                      <label>
                        Designation <span className="req">*</span> {renderFieldBadge('editable')}
                      </label>
                      <input
                        required
                        disabled={!canEditField('editable')}
                        value={values.designation}
                        onChange={(e) => setValues((p) => ({ ...p, designation: e.target.value }))}
                      />
                    </div>

                    <div className="mpd-fld">
                      <label>Department {renderFieldBadge('editable')}</label>
                      <input
                        disabled={!canEditField('editable')}
                        value={values.department}
                        onChange={(e) => setValues((p) => ({ ...p, department: e.target.value }))}
                      />
                    </div>

                    <div className="mpd-fld">
                      <label>Organisation City {renderFieldBadge('editable')}</label>
                      <input
                        disabled={!canEditField('editable')}
                        value={values.org_city}
                        onChange={(e) => setValues((p) => ({ ...p, org_city: e.target.value }))}
                      />
                    </div>

                    <div className="mpd-fld">
                      <label>Associated Since (Year) {renderFieldBadge('editable')}</label>
                      <input
                        disabled={!canEditField('editable')}
                        placeholder="e.g. 2019"
                        value={values.org_since}
                        onChange={(e) => setValues((p) => ({ ...p, org_since: e.target.value }))}
                      />
                    </div>

                    <div className="mpd-fld">
                      <label>Official Organisation Email {renderFieldBadge('editable')}</label>
                      <input
                        type="email"
                        disabled={!canEditField('editable')}
                        value={values.org_email}
                        onChange={(e) => setValues((p) => ({ ...p, org_email: e.target.value }))}
                      />
                    </div>

                    <div className="mpd-fld">
                      <label>NOC Document {renderFieldBadge('editable')}</label>
                      <div className="mpd-file-row">
                        {canEditField('editable') && (
                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            onChange={(e) => void handleSingleUpload(e.target.files?.[0], 'noc_file_path', 'prev')}
                          />
                        )}
                        <span className="mpd-file-pill">
                          {uploadingKey === 'noc_file_path'
                            ? 'Uploading...'
                            : values.noc_file_path || 'Optional'}
                        </span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="mpd-fld">
                    <label>
                      Independent / Freelance Status <span className="req">*</span>{' '}
                      {renderFieldBadge('editable')}
                    </label>
                    <select
                      required
                      disabled={!canEditField('editable')}
                      value={values.freelance_status}
                      onChange={(e) =>
                        setValues((p) => ({ ...p, freelance_status: e.target.value }))
                      }
                    >
                      {MN_FREE.map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="mpd-fld">
                  <label>
                    Experience (Years) <span className="req">*</span> {renderFieldBadge('locked')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    disabled={!canEditField('locked')}
                    value={values.experience_years}
                    onChange={(e) =>
                      setValues((p) => ({ ...p, experience_years: Number(e.target.value) || 0 }))
                    }
                  />
                </div>

                <div className="mpd-fld">
                  <label>Previously Mentored {renderFieldBadge('locked')}</label>
                  <select
                    disabled={!canEditField('locked')}
                    value={values.prev_mentored}
                    onChange={(e) => setValues((p) => ({ ...p, prev_mentored: e.target.value }))}
                  >
                    {PREV_MENTORED_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mpd-fld mpd-full">
                  <label>Previous Mentoring Details {renderFieldBadge('locked')}</label>
                  <input
                    disabled={!canEditField('locked')}
                    value={values.prev_mentored_details}
                    onChange={(e) =>
                      setValues((p) => ({ ...p, prev_mentored_details: e.target.value }))
                    }
                  />
                </div>
              </div>
            </section>

            <section className="mpd-section">
              <div className="mpd-sec-head">
                <h3>
                  <Ic name="cap" size={17} /> Education & Certifications
                </h3>
                {canEditField('locked') && (
                  <button
                    type="button"
                    className="btn btn-s btn-sm"
                    onClick={() =>
                      setValues((p) => ({
                        ...p,
                        education: [...p.education, { deg: 'bachelor', sub: '', inst: '', year: '' }],
                      }))
                    }
                  >
                    + Add education
                  </button>
                )}
              </div>

              <div className="mpd-repeat-list">
                {values.education.map((edu, idx) => (
                  <div key={idx} className="mpd-repeat-card">
                    <div className="mpd-repeat-head">
                      <strong>
                        Education #{idx + 1} {renderFieldBadge('locked')}
                      </strong>
                      {canEditField('locked') && values.education.length > 1 && (
                        <button
                          type="button"
                          className="linkbtn"
                          onClick={() =>
                            setValues((p) => ({
                              ...p,
                              education: p.education.filter((_, i) => i !== idx),
                            }))
                          }
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <div className="mpd-grid">
                      <div className="mpd-fld">
                        <label>Degree</label>
                        <select
                          disabled={!canEditField('locked')}
                          value={edu.deg}
                          onChange={(e) =>
                            setValues((p) => ({
                              ...p,
                              education: p.education.map((row, i) =>
                                i === idx ? { ...row, deg: e.target.value } : row
                              ),
                            }))
                          }
                        >
                          {MN_QUAL.map(([key, label]) => (
                            <option key={key} value={key}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="mpd-fld">
                        <label>Subject / Specialisation</label>
                        <input
                          disabled={!canEditField('locked')}
                          value={edu.sub}
                          onChange={(e) =>
                            setValues((p) => ({
                              ...p,
                              education: p.education.map((row, i) =>
                                i === idx ? { ...row, sub: e.target.value } : row
                              ),
                            }))
                          }
                        />
                      </div>
                      <div className="mpd-fld">
                        <label>Institution</label>
                        <input
                          disabled={!canEditField('locked')}
                          value={edu.inst}
                          onChange={(e) =>
                            setValues((p) => ({
                              ...p,
                              education: p.education.map((row, i) =>
                                i === idx ? { ...row, inst: e.target.value } : row
                              ),
                            }))
                          }
                        />
                      </div>
                      <div className="mpd-fld">
                        <label>Year</label>
                        <input
                          disabled={!canEditField('locked')}
                          value={edu.year}
                          onChange={(e) =>
                            setValues((p) => ({
                              ...p,
                              education: p.education.map((row, i) =>
                                i === idx ? { ...row, year: e.target.value } : row
                              ),
                            }))
                          }
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mpd-sec-head" style={{ marginTop: 20 }}>
                <h3>
                  <Ic name="shield" size={17} /> Certifications
                </h3>
                {canEditField('locked') && (
                  <button
                    type="button"
                    className="btn btn-s btn-sm"
                    onClick={() =>
                      setValues((p) => ({
                        ...p,
                        certifications: [
                          ...p.certifications,
                          { name: '', body: '', year: '', cred: '' },
                        ],
                      }))
                    }
                  >
                    + Add certification
                  </button>
                )}
              </div>

              {values.certifications.length === 0 ? (
                <p className="muted" style={{ margin: '0 0 12px' }}>
                  No certifications added.
                </p>
              ) : (
                <div className="mpd-repeat-list" style={{ marginBottom: 14 }}>
                  {values.certifications.map((cert, idx) => (
                    <div key={idx} className="mpd-repeat-card">
                      <div className="mpd-repeat-head">
                        <strong>
                          Certification #{idx + 1} {renderFieldBadge('locked')}
                        </strong>
                        {canEditField('locked') && (
                          <button
                            type="button"
                            className="linkbtn"
                            onClick={() =>
                              setValues((p) => ({
                                ...p,
                                certifications: p.certifications.filter((_, i) => i !== idx),
                              }))
                            }
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <div className="mpd-grid">
                        <div className="mpd-fld">
                          <label>Certification Name</label>
                          <input
                            disabled={!canEditField('locked')}
                            value={cert.name}
                            onChange={(e) =>
                              setValues((p) => ({
                                ...p,
                                certifications: p.certifications.map((row, i) =>
                                  i === idx ? { ...row, name: e.target.value } : row
                                ),
                              }))
                            }
                          />
                        </div>
                        <div className="mpd-fld">
                          <label>Issuing Body</label>
                          <input
                            disabled={!canEditField('locked')}
                            value={cert.body}
                            onChange={(e) =>
                              setValues((p) => ({
                                ...p,
                                certifications: p.certifications.map((row, i) =>
                                  i === idx ? { ...row, body: e.target.value } : row
                                ),
                              }))
                            }
                          />
                        </div>
                        <div className="mpd-fld">
                          <label>Year</label>
                          <input
                            disabled={!canEditField('locked')}
                            value={cert.year}
                            onChange={(e) =>
                              setValues((p) => ({
                                ...p,
                                certifications: p.certifications.map((row, i) =>
                                  i === idx ? { ...row, year: e.target.value } : row
                                ),
                              }))
                            }
                          />
                        </div>
                        <div className="mpd-fld">
                          <label>Credential ID</label>
                          <input
                            disabled={!canEditField('locked')}
                            value={cert.cred}
                            onChange={(e) =>
                              setValues((p) => ({
                                ...p,
                                certifications: p.certifications.map((row, i) =>
                                  i === idx ? { ...row, cred: e.target.value } : row
                                ),
                              }))
                            }
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mpd-fld">
                <label>Certificate Files {renderFieldBadge('locked')}</label>
                <div className="mpd-file-row">
                  {canEditField('locked') && (
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => void handleCertFileUpload(e.target.files?.[0])}
                    />
                  )}
                  {values.cert_files.length ? (
                    values.cert_files.map((cf, i) => (
                      <span key={`${cf}-${i}`} className="mpd-file-pill">
                        {cf}
                      </span>
                    ))
                  ) : (
                    <span className="mpd-file-pill">None uploaded</span>
                  )}
                </div>
              </div>
            </section>

            <section className="mpd-section">
              <div className="mpd-sec-head">
                <h3>
                  <Ic name="bulb" size={17} /> Domains, Expertise & Research
                </h3>
              </div>

              <div className="mpd-grid">
                <div className="mpd-fld mpd-full">
                  <label>
                    Domains <span className="req">*</span> {renderFieldBadge('locked')}
                  </label>
                  <div className="mpd-chip-grid">
                    {Object.entries(DOM).map(([key, meta]) => (
                      <button
                        key={key}
                        type="button"
                        disabled={!canEditField('locked')}
                        className={`mpd-chip${values.domains.includes(key) ? ' on' : ''}`}
                        onClick={() => toggleMulti('domains', key, 'locked')}
                      >
                        {meta.en.n}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mpd-fld mpd-full">
                  <label>
                    Expertise Areas <span className="req">*</span> {renderFieldBadge('editable')}
                  </label>
                  <div className="mpd-chip-grid">
                    {MN_EXP.map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        disabled={!canEditField('editable')}
                        className={`mpd-chip${values.expertise_areas.includes(key) ? ' on' : ''}`}
                        onClick={() => toggleMulti('expertise_areas', key, 'editable')}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mpd-fld mpd-full">
                  <label>
                    Research / Domain Summary <span className="req">*</span>{' '}
                    {renderFieldBadge('locked')}
                  </label>
                  <textarea
                    rows={3}
                    required
                    disabled={!canEditField('locked')}
                    value={values.research_summary}
                    onChange={(e) => setValues((p) => ({ ...p, research_summary: e.target.value }))}
                  />
                </div>

                <div className="mpd-fld">
                  <label>Publications Count {renderFieldBadge('locked')}</label>
                  <input
                    type="number"
                    min={0}
                    disabled={!canEditField('locked')}
                    value={values.publications_count}
                    onChange={(e) =>
                      setValues((p) => ({ ...p, publications_count: e.target.value }))
                    }
                  />
                </div>

                <div className="mpd-fld">
                  <label>Patents Count {renderFieldBadge('locked')}</label>
                  <input
                    type="number"
                    min={0}
                    disabled={!canEditField('locked')}
                    value={values.patents_count}
                    onChange={(e) => setValues((p) => ({ ...p, patents_count: e.target.value }))}
                  />
                </div>

                <div className="mpd-fld">
                  <label>Google Scholar / ORCID URL {renderFieldBadge('locked')}</label>
                  <input
                    type="url"
                    disabled={!canEditField('locked')}
                    value={values.scholar_url}
                    onChange={(e) => setValues((p) => ({ ...p, scholar_url: e.target.value }))}
                  />
                </div>

                <div className="mpd-fld">
                  <label>CV / Resume File {renderFieldBadge('locked')}</label>
                  <div className="mpd-file-row">
                    {canEditField('locked') && (
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx"
                        onChange={(e) => void handleSingleUpload(e.target.files?.[0], 'cv_file_path', 'prev')}
                      />
                    )}
                    <span className="mpd-file-pill">
                      {uploadingKey === 'cv_file_path'
                        ? 'Uploading...'
                        : values.cv_file_path || 'Optional'}
                    </span>
                  </div>
                </div>

                <div className="mpd-fld mpd-full">
                  <label>
                    Mentor Bio <span className="req">*</span> {renderFieldBadge('locked')}
                  </label>
                  <textarea
                    rows={3}
                    required
                    disabled={!canEditField('editable')}
                    value={values.bio}
                    onChange={(e) => setValues((p) => ({ ...p, bio: e.target.value }))}
                  />
                </div>
              </div>
            </section>

            <section className="mpd-section">
              <div className="mpd-sec-head">
                <h3>
                  <Ic name="calendar" size={17} /> Hackathons, Availability & Languages
                </h3>
              </div>

              <div className="mpd-grid">
                <div className="mpd-fld mpd-full">
                  <label>
                    Hackathons <span className="req">*</span> {renderFieldBadge('locked')}
                  </label>
                  <div className="mpd-chip-grid">
                    {HACKS.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        disabled={!canEditField('locked')}
                        className={`mpd-chip${values.hackathons.includes(h.id) ? ' on' : ''}`}
                        onClick={() => toggleMulti('hackathons', h.id, 'locked')}
                      >
                        {h.en.n}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mpd-fld">
                  <label>
                    Hours per Month <span className="req">*</span> {renderFieldBadge('locked')}
                  </label>
                  <select
                    required
                    disabled={!canEditField('locked')}
                    value={values.hours_per_month}
                    onChange={(e) => setValues((p) => ({ ...p, hours_per_month: e.target.value }))}
                  >
                    {MN_HOURS.map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mpd-fld">
                  <label>
                    Mentoring Mode <span className="req">*</span> {renderFieldBadge('locked')}
                  </label>
                  <select
                    required
                    disabled={!canEditField('locked')}
                    value={values.mentoring_mode}
                    onChange={(e) => setValues((p) => ({ ...p, mentoring_mode: e.target.value }))}
                  >
                    {MN_MODE.map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mpd-fld mpd-full">
                  <label>
                    Languages <span className="req">*</span> {renderFieldBadge('editable')}
                  </label>
                  <div className="mpd-chip-grid">
                    {MN_LANGS.map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        disabled={!canEditField('editable')}
                        className={`mpd-chip${values.languages.includes(key) ? ' on' : ''}`}
                        onClick={() => toggleMulti('languages', key, 'editable')}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {canSubmitApplication && (
              <div className="mpd-actions">
                <button type="submit" className="btn btn-navy" disabled={saving || Boolean(uploadingKey)}>
                  <Ic name="check" size={16} />
                  <span>
                    {saving
                      ? 'Submitting...'
                      : status === 'rejected'
                        ? 'Resubmit Mentor Application'
                        : 'Submit Mentor Application'}
                  </span>
                </button>
              </div>
            )}

            {isApproved && (
              <div className="mpd-actions">
                <button type="submit" className="btn btn-navy" disabled={saving || Boolean(uploadingKey)}>
                  <Ic name="check" size={16} />
                  <span>{saving ? 'Saving...' : 'Save Allowed Updates'}</span>
                </button>
              </div>
            )}
          </form>
        </div>
      </PageTransition>
    </AdminShell>
  );
}
