import { useEffect, useState } from 'react';
import { DISTRICTS, STATES } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { AdminShell } from './AdminShell';
import { Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';
import { getMentorInitials } from '../../lib/mentorDetails';
import {
  getParticipantApplications,
  loadParticipantProfile,
  saveParticipantProfile,
  type ParticipantProfile,
} from '../../lib/participantPortal';
import '../../styles/mentorPersonalDetails.css';
import '../../styles/participantPortal.css';

export function ParticipantPersonalDetailPage() {
  const { user, adm, updateAdm, logAudit, refreshAdminState } = useApp();

  useEffect(() => {
    void refreshAdminState();
  }, [refreshAdminState]);

  const myApps = user ? getParticipantApplications(user, adm.apps) : [];
  const [profile, setProfile] = useState<ParticipantProfile>(() =>
    user
      ? loadParticipantProfile(user, myApps)
      : {
          name: '',
          email: '',
          mobile: '',
          state: 'Maharashtra',
          district: '',
          city: '',
          pin: '',
          org: '',
          role: '',
          linkedin: '',
        }
  );
  const [err, setErr] = useState('');
  const [okMsg, setOkMsg] = useState('');

  useEffect(() => {
    if (!user) return;
    setProfile(loadParticipantProfile(user, getParticipantApplications(user, adm.apps)));
  }, [user?.id, adm.apps.length]);

  if (!user) return null;

  const districtOptions = profile.state ? DISTRICTS[profile.state] || [] : [];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setOkMsg('');

    if (!profile.name.trim()) {
      setErr('Enter your full name.');
      return;
    }
    if (profile.mobile.trim() && !/^\d{10}$/.test(profile.mobile.trim())) {
      setErr('Enter a valid 10-digit mobile number.');
      return;
    }
    if (profile.pin.trim() && !/^[1-9][0-9]{5}$/.test(profile.pin.trim())) {
      setErr('Enter a valid 6-digit pincode.');
      return;
    }
    if (profile.linkedin.trim() && !/^https?:\/\/.+\..+/i.test(profile.linkedin.trim())) {
      setErr('LinkedIn URL must start with http:// or https://.');
      return;
    }

    const cleaned: ParticipantProfile = {
      ...profile,
      name: profile.name.trim(),
      mobile: profile.mobile.trim(),
      district: profile.district.trim(),
      city: profile.city.trim(),
      pin: profile.pin.trim(),
      org: profile.org.trim(),
      role: profile.role.trim(),
      linkedin: profile.linkedin.trim(),
    };

    saveParticipantProfile(user, cleaned);
    if (cleaned.name !== user.name) {
      updateAdm((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === user.id ? { ...u, name: cleaned.name } : u)),
      }));
    }
    logAudit('Updated participant personal detail', `${user.email}`);
    setOkMsg('Personal details saved.');
  };

  return (
    <AdminShell title="Personal Detail">
      <PageTransition keyId="participant-personal-detail">
        <div className="pt-profile-wrap">
          <div className="pt-profile-hero">
            <span className="pt-avatar">{getMentorInitials(profile.name || user.name) || 'P'}</span>
            <div>
              <h2>{profile.name || user.name}</h2>
              <p>{user.email} · Team member account</p>
            </div>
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

          <form onSubmit={handleSave} className="mpd-wrap">
            <section className="mpd-section">
              <div className="mpd-sec-head">
                <h3>
                  <Ic name="users" size={17} /> Personal & Contact Details
                </h3>
              </div>

              <div className="mpd-grid">
                <div className="mpd-fld">
                  <label>
                    Full Name <span className="req">*</span>
                  </label>
                  <input
                    required
                    value={profile.name}
                    onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                  />
                </div>

                <div className="mpd-fld">
                  <label>
                    Email <span className="mpd-lock-tag">Account</span>
                  </label>
                  <input type="email" disabled value={user.email} />
                </div>

                <div className="mpd-fld">
                  <label>Mobile</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="10-digit mobile number"
                    value={profile.mobile}
                    onChange={(e) =>
                      setProfile((p) => ({
                        ...p,
                        mobile: e.target.value.replace(/\D/g, '').slice(0, 10),
                      }))
                    }
                  />
                </div>

                <div className="mpd-fld">
                  <label>LinkedIn URL</label>
                  <input
                    type="url"
                    placeholder="https://linkedin.com/in/..."
                    value={profile.linkedin}
                    onChange={(e) => setProfile((p) => ({ ...p, linkedin: e.target.value }))}
                  />
                </div>

                <div className="mpd-fld">
                  <label>Organisation / Institution</label>
                  <input
                    value={profile.org}
                    onChange={(e) => setProfile((p) => ({ ...p, org: e.target.value }))}
                  />
                </div>

                <div className="mpd-fld">
                  <label>Role / Course / Designation</label>
                  <input
                    value={profile.role}
                    onChange={(e) => setProfile((p) => ({ ...p, role: e.target.value }))}
                  />
                </div>

                <div className="mpd-fld">
                  <label>State</label>
                  <select
                    value={profile.state}
                    onChange={(e) =>
                      setProfile((p) => ({ ...p, state: e.target.value, district: '' }))
                    }
                  >
                    {STATES.map(([en]) => (
                      <option key={en} value={en}>
                        {en}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mpd-fld">
                  <label>District</label>
                  {districtOptions.length > 0 ? (
                    <select
                      value={profile.district}
                      onChange={(e) => setProfile((p) => ({ ...p, district: e.target.value }))}
                    >
                      <option value="">Select district</option>
                      {districtOptions.map((dist) => (
                        <option key={dist} value={dist}>
                          {dist}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      value={profile.district}
                      onChange={(e) => setProfile((p) => ({ ...p, district: e.target.value }))}
                    />
                  )}
                </div>

                <div className="mpd-fld">
                  <label>City / Town</label>
                  <input
                    value={profile.city}
                    onChange={(e) => setProfile((p) => ({ ...p, city: e.target.value }))}
                  />
                </div>

                <div className="mpd-fld">
                  <label>Pincode</label>
                  <input
                    maxLength={6}
                    inputMode="numeric"
                    value={profile.pin}
                    onChange={(e) =>
                      setProfile((p) => ({
                        ...p,
                        pin: e.target.value.replace(/\D/g, '').slice(0, 6),
                      }))
                    }
                  />
                </div>
              </div>
            </section>

            <div className="mpd-actions">
              <button type="submit" className="btn btn-navy">
                <Ic name="check" size={16} /> Save Personal Details
              </button>
            </div>
          </form>
        </div>
      </PageTransition>
    </AdminShell>
  );
}
