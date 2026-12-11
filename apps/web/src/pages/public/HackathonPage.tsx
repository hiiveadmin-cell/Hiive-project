import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ApplicationRecord,
  DISTRICTS,
  DOM,
  HACKS,
  ID_TYPES,
  MN_EXP,
  MN_HOURS,
  MN_LANGS,
  MN_MODE,
  MN_ORGT,
  MN_QUAL,
  MentorRecord,
  PROVIDES,
  QUESTIONS,
  STATES,
  TEAM_SIZE,
  TeamMember,
} from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';
import { apiFetch, hasApiBackend } from '../../lib/api';
import { uploadSubmissionFile } from '../../lib/upload';

type TabMode = 'overview' | 'register' | 'mentor' | 'results';

export function HackathonPage({ defaultTab }: { defaultTab?: TabMode }) {
  const { id, tab: paramTab } = useParams();
  const { lang, L, adm, updateAdm, logAudit, user } = useApp();
  const nav = useNavigate();

  const hackId = id && HACKS.some((h) => h.id === id) ? id : HACKS[0].id;
  const hack = HACKS.find((h) => h.id === hackId) || HACKS[0];
  const ht = lang === 'mr' ? hack.mr : hack.en;
  const D = DOM[hack.dom];
  const activeTab: TabMode =
    defaultTab || (paramTab === 'mentor' || paramTab === 'results' || paramTab === 'register' ? paramTab : 'register');

  const [guideAck, setGuideAck] = useState(() =>
    hackId !== 'biodegradable-packaging' || localStorage.getItem('hiive-ack-biodegradable-packaging') === '1'
  );
  const [demoOn, setDemoOn] = useState(false);

  const [rStep, setRStep] = useState(1);
  const [rTeam, setRTeam] = useState('');
  const [rTitle, setRTitle] = useState('');
  const [rCat, setRCat] = useState('Startup');
  const [rState, setRState] = useState('');
  const [rDist, setRDist] = useState('');
  const [rCity, setRCity] = useState('');
  const [rPin, setRPin] = useState('');
  const [rStage, setRStage] = useState('Lab prototype');
  const [rProb, setRProb] = useState('');
  const [rSol, setRSol] = useState('');
  const [rTech, setRTech] = useState('');
  const [rAnswers, setRAnswers] = useState<string[]>(['', '', '', '', '', '']);
  const [rMembers, setRMembers] = useState<TeamMember[]>([
    {
      name: '', email: '', mobile: '', org: '', role: 'Team Lead', lead: true,
      cv: 'lead_cv.pdf', cvt: 'resume', li: '', idt: 'aadhaar', idf: '', addr: '',
    },
    {
      name: '', email: '', mobile: '', org: '', role: 'Researcher', lead: false,
      cv: '', cvt: 'resume', li: '', idt: 'aadhaar', idf: '', addr: '',
    },
  ]);
  const [rDeck, setRDeck] = useState('');
  const [rDeckMb, setRDeckMb] = useState(0);
  const [rDeckPath, setRDeckPath] = useState('');
  const [rVideo, setRVideo] = useState('');
  const [rVideoMb, setRVideoMb] = useState(0);
  const [rVideoPath, setRVideoPath] = useState('');
  const [rVideoSec, setRVideoSec] = useState(210);
  const [uploadingField, setUploadingField] = useState('');
  const [rProd, setRProd] = useState('No');
  const [rProdDet, setRProdDet] = useState('');
  const [rCitizen, setRCitizen] = useState(true);
  const [rCoiDecl, setRCoiDecl] = useState(true);
  const [rIpDecl, setRIpDecl] = useState(true);
  const [rSubmittedRef, setRSubmittedRef] = useState('');
  const [rError, setRError] = useState('');
  const [rSubmitting, setRSubmitting] = useState(false);

  // Mentor Wizard state
  const [mStep, setMStep] = useState(1);
  const [mSal, setMSal] = useState('Dr.');
  const [mName, setMName] = useState('');
  const [mEmail, setMEmail] = useState('');
  const [mMobile, setMMobile] = useState('');
  const [mCity, setMCity] = useState('Pune');
  const [mOrg, setMOrg] = useState('');
  const [mOrgT, setMOrgT] = useState('academic');
  const [mDesig, setMDesig] = useState('');
  const [mQual, setMQual] = useState('PhD');
  const [mExp, setMExp] = useState(10);
  const [mAreas, setMAreas] = useState<string[]>(['materials', 'sustainability']);
  const [mBio, setMBio] = useState('');
  const [mHours, setMHours] = useState('5-8');
  const [mMode, setMMode] = useState('both');
  const [mLangs, setMLangs] = useState<string[]>(['English', 'Marathi']);
  const [mDoneRef, setMDoneRef] = useState('');
  const [mError, setMError] = useState('');

  const [minM, maxM] = TEAM_SIZE[hackId] || [1, 5];
  const qs = QUESTIONS[hackId] || QUESTIONS['biodegradable-packaging'];
  const stateDistricts = useMemo(() => (rState ? DISTRICTS[rState] || [] : []), [rState]);
  const pubResult = adm.results[hackId];
  const approvedMentors = useMemo(
    () => adm.mentors.filter((m) => m.status === 'approved' && m.hacks.includes(hackId)),
    [adm.mentors, hackId]
  );

  const toggleDemo = () => {
    const next = !demoOn;
    setDemoOn(next);
    if (next) {
      setGuideAck(true);
      localStorage.setItem('hiive-ack-biodegradable-packaging', '1');
      setRTeam('Sahyadri BioWrap');
      setRTitle(
        hackId === 'biodegradable-packaging'
          ? 'Sugarcane bagasse & chitin water-barrier pouch for switchgear kits'
          : 'Marathi voice-first ASHA maternal anaemia pre-screening copilot'
      );
      setRCat('Startup');
      setRState('Maharashtra');
      setRDist('Pune');
      setRCity('Pune');
      setRPin('411004');
      setRStage('Validated lab prototype');
      setRProb(
        hackId === 'biodegradable-packaging'
          ? 'Single-use LDPE & EPE protective pouches generate 400+ tonnes of non-recyclable waste across electrical switchgear packaging lines.'
          : 'Rural ASHAs lose 35% of screening follow-ups due to manual paper logs and English-only risk triage tools.'
      );
      setRSol(
        hackId === 'biodegradable-packaging'
          ? 'Thermoformed sugarcane bagasse coated with food-grade chitosan-beeswax emulsion achieving >94% ISO 14855 biodegradation in 110 days.'
          : 'Offline-first Android assistant with Whisper-Marathi ASR synced over opportunistic 2G packets.'
      );
      setRTech('Bagasse pulp thermoforming, bio-chitosan emulsion');
      setRAnswers([
        'To validate our material on industrial electrical packaging lines with Legrand and certified CIPET labs.',
        'Over 4 years of biopolymer extrusion and lignocellulose barrier formulation experience at NCL/COEP.',
        'Maintains 42 N puncture strength at 85% RH without synthetic PBAT or microplastic binders.',
        'Scheduled ASTM D6866 C14 bio-carbon and ISO 14855 180-day aerobic composting at CIPET Aurangabad.',
        'Uses abundant Maharashtra sugar-mill bagasse at ₹2.10 per pouch in batches of 50,000+ units.',
        'Need factory drop-test trials, accelerated humidity aging and CPCB compostability certification mentoring.',
      ]);
      setRMembers([
        {
          name: 'Tanvi Deshpande',
          email: 'tanvi@biowrap.in',
          mobile: '9823012345',
          org: 'Sahyadri BioWrap Pvt Ltd',
          role: 'Team Lead & Materials Scientist',
          lead: true,
          cv: 'tanvi_cv.pdf',
          cvt: 'resume',
          li: 'https://linkedin.com/in/tanvi',
          idt: 'aadhaar',
          idf: 'tanvi_aadhaar_masked.pdf',
          addr: '',
        },
        {
          name: 'Rohan Joshi',
          email: 'rohan@biowrap.in',
          mobile: '9823098765',
          org: 'Sahyadri BioWrap Pvt Ltd',
          role: 'Process & Converting Engineer',
          lead: false,
          cv: 'rohan_cv.pdf',
          cvt: 'resume',
          li: '',
          idt: 'voter',
          idf: 'rohan_epic.pdf',
          addr: '',
        },
      ]);
      setRDeck('solution_deck.pdf');
      setRDeckMb(4.2);
      setRDeckPath('');
      setRVideo('prototype_demo.mp4');
      setRVideoMb(28);
      setRVideoPath('');
    } else {
      setRTeam('');
      setRTitle('');
      setRProb('');
      setRSol('');
      setRDeck('');
      setRDeckMb(0);
      setRDeckPath('');
      setRVideo('');
      setRVideoMb(0);
      setRVideoPath('');
    }
  };

  const handleMemberIdUpload = async (idx: number, file: File | undefined) => {
    if (!file) return;
    setRError('');
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setRError(L(`Member #${idx + 1} ID proof must be a PDF file.`, `सदस्य #${idx + 1} चे ओळखपत्र PDF स्वरूपात असावे.`));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setRError(L(`Member #${idx + 1} ID PDF must be 10 MB or less.`, `सदस्य #${idx + 1} चे ओळखपत्र PDF १० MB पेक्षा कमी असावे.`));
      return;
    }
    const key = `id-${idx}`;
    setUploadingField(key);
    try {
      const meta = await uploadSubmissionFile(file, 'ids');
      setRMembers((prev) => prev.map((m, i) => (i === idx ? { ...m, idf: meta.storagePath } : m)));
    } catch (err) {
      setRError(err instanceof Error ? err.message : 'Failed to upload ID PDF.');
    } finally {
      setUploadingField((cur) => (cur === key ? '' : cur));
    }
  };

  const handleDeckUpload = async (file: File | undefined) => {
    if (!file) return;
    setRError('');
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setRError(L('Solution Deck must be a PDF file.', 'सोल्यूशन डेक PDF स्वरूपात असावा.'));
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setRError(L('Solution Deck PDF must be 15 MB or less.', 'सोल्यूशन डेक PDF १५ MB पेक्षा कमी असावा.'));
      return;
    }
    setUploadingField('deck');
    try {
      const meta = await uploadSubmissionFile(file, 'deck');
      setRDeck(meta.name);
      setRDeckMb(meta.mb);
      setRDeckPath(meta.storagePath);
    } catch (err) {
      setRError(err instanceof Error ? err.message : 'Failed to upload Solution Deck PDF.');
    } finally {
      setUploadingField((cur) => (cur === 'deck' ? '' : cur));
    }
  };

  const handleVideoUpload = async (file: File | undefined) => {
    if (!file) return;
    setRError('');
    if (file.size > 50 * 1024 * 1024) {
      setRError(L('Demo Video must be 50 MB or less.', 'डेमो व्हिडिओ ५० MB पेक्षा कमी असावा.'));
      return;
    }
    setUploadingField('video');
    try {
      const meta = await uploadSubmissionFile(file, 'video');
      setRVideo(meta.name);
      setRVideoMb(meta.mb);
      setRVideoPath(meta.storagePath);
    } catch (err) {
      setRError(err instanceof Error ? err.message : 'Failed to upload Demo Video.');
    } finally {
      setUploadingField((cur) => (cur === 'video' ? '' : cur));
    }
  };

  const handleParticipantCountChange = (count: number) => {
    const clamped = Math.min(6, Math.max(1, count));
    setRError('');
    setRMembers((prev) => {
      if (clamped <= prev.length) {
        return prev.slice(0, clamped).map((m, i) => ({ ...m, lead: i === 0 }));
      }
      const next = prev.map((m, i) => ({ ...m, lead: i === 0 }));
      while (next.length < clamped) {
        next.push({
          name: '',
          email: '',
          mobile: '',
          org: '',
          role: 'Member',
          lead: false,
          cv: '',
          cvt: 'resume',
          li: '',
          idt: 'aadhaar',
          idf: '',
          addr: '',
        });
      }
      return next;
    });
  };

  const validateRegStep = (step: number): string | null => {
    if (step === 1) {
      if (!rTeam.trim()) return L('Please enter a Team / Entity Name.', 'कृपया संघाचे नाव भरा.');
      if (!rCat.trim()) return L('Please select a Category.', 'कृपया गट निवडा.');
      if (!rState) return L('Please select a State.', 'कृपया राज्य निवडा.');
      if (!rDist) return L('Please select a District.', 'कृपया जिल्हा निवडा.');
      const pinVal = (rPin || '411001').trim();
      if (!/^[1-9][0-9]{5}$/.test(pinVal)) {
        return L('Please enter a valid 6-digit PIN code.', 'कृपया वैध ६-अंकी पिन कोड भरा.');
      }
      if (!rTitle.trim()) return L('Please enter a Project / Solution Title.', 'कृपया प्रकल्प शीर्षक भरा.');
    } else if (step === 2) {
      if (!rProb.trim()) return L('Please enter the Problem Statement.', 'कृपया समस्या विधान भरा.');
      if (!rSol.trim()) return L('Please enter the Proposed Solution.', 'कृपया प्रस्तावित उपाय भरा.');
    } else if (step === 3) {
      if (rMembers.length < 1 || rMembers.length > 6) {
        return L('Please select between 1 and 6 team members.', 'कृपया १ ते ६ संघ सदस्य निवडा.');
      }
      for (let i = 0; i < rMembers.length; i += 1) {
        const m = rMembers[i];
        const label = `Member #${i + 1}`;
        if (!m.name.trim()) return L(`Please enter Full Name for ${label}.`, `कृपया ${label} चे पूर्ण नाव भरा.`);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email.trim())) {
          return L(`Please enter a valid Email for ${label}.`, `कृपया ${label} चा वैध ईमेल भरा.`);
        }
        const digits = m.mobile.replace(/[\s+-]/g, '');
        if (!/^\d{10,13}$/.test(digits)) {
          return L(`Please enter a valid Mobile number for ${label}.`, `कृपया ${label} चा वैध मोबाईल क्रमांक भरा.`);
        }
        if (!m.org.trim()) return L(`Please enter Organisation for ${label}.`, `कृपया ${label} ची संस्था भरा.`);
        if (!m.idt.trim()) return L(`Please select Gov ID Type for ${label}.`, `कृपया ${label} चे शासकीय ओळखपत्र निवडा.`);
        if (!m.idf.trim()) return L(`Please upload the Gov ID PDF for ${label}.`, `कृपया ${label} चे शासकीय ओळखपत्र PDF अपलोड करा.`);
      }
      if (uploadingField.startsWith('id-')) {
        return L('Please wait for the ID PDF upload to finish.', 'कृपया ओळखपत्र PDF अपलोड पूर्ण होईपर्यंत थांबा.');
      }
    } else if (step === 4) {
      if (uploadingField === 'deck' || uploadingField === 'video') {
        return L('Please wait for file upload to finish.', 'कृपया फाइल अपलोड पूर्ण होईपर्यंत थांबा.');
      }
      if (!rDeck.trim()) return L('Please upload the Solution Deck PDF.', 'कृपया सोल्यूशन डेक PDF अपलोड करा.');
      if (rVideo.trim() && (!rVideoSec || rVideoSec <= 0 || rVideoSec > 300)) {
        return L('Demo Video duration must be between 1 and 300 seconds.', 'डेमो व्हिडिओ कालावधी १ ते ३०० सेकंदांच्या दरम्यान असावा.');
      }
      if (rProd !== 'No' && !rProdDet.trim()) {
        return L('Please provide IP Ownership Details.', 'कृपया IP मालकीचा तपशील भरा.');
      }
      for (let i = 0; i < qs.length; i += 1) {
        if (!rAnswers[i]?.trim()) {
          return L(`Please answer Question Q${i + 1}.`, `कृपया प्रश्न Q${i + 1} चे उत्तर भरा.`);
        }
      }
      if (!rCitizen || !rCoiDecl || !rIpDecl) {
        return L('Please accept all required declarations.', 'कृपया सर्व आवश्यक घोषणा स्वीकारा.');
      }
    }
    return null;
  };

  const goToRegStep = (targetStep: number) => {
    setRError('');
    if (rSubmittedRef || targetStep === rStep) return;
    if (targetStep < rStep) {
      setRStep(targetStep);
      return;
    }
    for (let s = rStep; s < targetStep; s += 1) {
      const err = validateRegStep(s);
      if (err) {
        setRStep(s);
        setRError(err);
        return;
      }
    }
    setRStep(targetStep);
  };

  const validateMentorStep = (step: number): string | null => {
    if (step === 1) {
      if (!mSal.trim()) return 'Please select a Salutation.';
      if (!mName.trim()) return 'Please enter your Full Name.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mEmail.trim())) return 'Please enter a valid Email address.';
      const digits = mMobile.replace(/[\s+-]/g, '');
      if (!/^\d{10,13}$/.test(digits)) return 'Please enter a valid Mobile number.';
      if (!mCity.trim()) return 'Please enter your City.';
      if (!mQual.trim()) return 'Please select your Highest Qualification.';
    } else if (step === 2) {
      if (!mOrg.trim()) return 'Please enter your Organisation.';
      if (!mOrgT.trim()) return 'Please select your Organisation Type.';
      if (!mDesig.trim()) return 'Please enter your Designation.';
      if (!mExp || mExp < 1) return 'Please enter Years of Experience (at least 1).';
      if (!mAreas.length) return 'Please select at least one Mentoring Area.';
      if (!mBio.trim()) return 'Please enter a Brief Bio.';
    } else if (step === 3) {
      if (!mHours.trim()) return 'Please select Monthly Availability.';
      if (!mMode.trim()) return 'Please select Mentoring Mode.';
      if (!mLangs.length) return 'Please select at least one Language.';
    }
    return null;
  };

  const goToMentorStep = (targetStep: number) => {
    setMError('');
    if (targetStep === mStep) return;
    if (targetStep < mStep) {
      setMStep(targetStep);
      return;
    }
    for (let s = mStep; s < targetStep; s += 1) {
      const err = validateMentorStep(s);
      if (err) {
        setMStep(s);
        setMError(err);
        return;
      }
    }
    setMStep(targetStep);
  };

  const submitTeamApplication = async () => {
    setRError('');
    if (!user) {
      setRError(L('Please sign up or log in first to register for this hackathon.', 'हॅकेथॉन नोंदणीसाठी कृपया प्रथम लॉगिन किंवा साइन अप करा.'));
      return;
    }
    for (let s = 1; s <= 4; s += 1) {
      const err = validateRegStep(s);
      if (err) {
        setRStep(s);
        setRError(err);
        return;
      }
    }
    const pinVal = (rPin || '411001').trim();
    if (!rState) {
      setRError(L('Please select a State in Step 1.', 'कृपया टप्पा १ मध्ये राज्य निवडा.'));
      return;
    }

    const num = 1013 + adm.apps.length;
    const prefix = hackId === 'biodegradable-packaging' ? 'LG' : 'RH';
    let ref = `HIV-HK-${prefix}-${num}`;
    let submittedAt = new Date().toISOString();

    setRSubmitting(true);
    try {
      if (hasApiBackend()) {
        const idemKey =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `reg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const apiRes = await apiFetch<{ ref: string; submitted?: string }>('/public/registrations', {
          method: 'POST',
          headers: { 'Idempotency-Key': idemKey },
          body: JSON.stringify({
            hack: hackId,
            team: rTeam.trim(),
            title: rTitle.trim(),
            cat: rCat,
            state: rState,
            dist: rDist,
            city: (rCity || rDist).trim(),
            pin: pinVal,
            stage: rStage,
            dom: D.en.n,
            prob: rProb.trim(),
            sol: rSol.trim(),
            tech: rTech.trim(),
            prod: rProd,
            prodDet: rProdDet.trim(),
            members: rMembers,
            deck: { name: rDeck, mb: rDeckMb || 0, ...(rDeckPath ? { storagePath: rDeckPath } : {}) },
            video: { name: rVideo, mb: rVideoMb || 0, sec: rVideo ? rVideoSec : 0, ...(rVideoPath ? { storagePath: rVideoPath } : {}) },
            pw: [],
            pwFiles: [],
            answers: rAnswers,
            citizen: rCitizen && rCoiDecl && rIpDecl,
          }),
        });
        if (!apiRes.ok) {
          setRError(apiRes.error || L('Failed to submit registration. Please try again.', 'नोंदणी सादर करण्यात अयशस्वी. कृपया पुन्हा प्रयत्न करा.'));
          return;
        }
        if (apiRes.data.ref) {
          ref = apiRes.data.ref;
        }
        if (apiRes.data.submitted) {
          submittedAt = apiRes.data.submitted;
        }
      }

      const newApp: ApplicationRecord = {
        ref,
        hack: hackId,
        team: rTeam.trim(),
        title: rTitle.trim(),
        cat: rCat,
        city: (rCity || rDist).trim(),
        dist: rDist,
        state: rState,
        pin: pinVal,
        submitted: submittedAt,
        sample: false,
        stage: rStage,
        dom: D.en.n,
        prob: rProb.trim(),
        sol: rSol.trim(),
        tech: rTech.trim(),
        members: rMembers,
        deck: { name: rDeck, mb: rDeckMb || 0, ...(rDeckPath ? { storagePath: rDeckPath } : {}) },
        video: { name: rVideo, mb: rVideoMb || 0, sec: rVideo ? rVideoSec : 0, ...(rVideoPath ? { storagePath: rVideoPath } : {}) },
        prod: rProd,
        prodDet: rProdDet.trim(),
        pw: [],
        pwFiles: [],
        answers: rAnswers,
        citizen: rCitizen && rCoiDecl && rIpDecl,
        mentors: [],
        status: 'submitted',
        screen: null,
      };

      updateAdm((prev) => ({
        ...prev,
        apps: [newApp, ...prev.apps],
      }));
      logAudit('Team registered', `${ref} · ${newApp.team}`, newApp.members[0]?.name || newApp.team);
      setRSubmittedRef(ref);
    } finally {
      setRSubmitting(false);
    }
  };

  const submitMentor = () => {
    setMError('');
    if (!user) return;
    for (let s = 1; s <= 3; s += 1) {
      const err = validateMentorStep(s);
      if (err) {
        setMStep(s);
        setMError(err);
        return;
      }
    }
    const idNum = adm.mentors.length + 1;
    const mRef = `HIV-MN-${2026}-${100 + idNum}`;
    const rec: MentorRecord = {
      id: `mn${Date.now()}`,
      ref: mRef,
      sal: mSal,
      name: mName,
      gender: 'Prefer not to say',
      nat: 'Indian',
      email: mEmail,
      mobile: mMobile,
      state: 'Maharashtra',
      city: mCity,
      li: '',
      idt: 'aadhaar',
      idf: 'mentor_id.pdf',
      photo: '',
      edu: [{ deg: mQual, sub: 'Engineering / Science', inst: mOrg || 'University', year: '2014' }],
      certs: [],
      certFiles: [],
      assoc: 'yes',
      org: mOrg,
      orgt: mOrgT,
      desig: mDesig,
      dept: '',
      orgCity: mCity,
      orgSince: '2019',
      orgEmail: mEmail,
      noc: 'noc.pdf',
      free: '',
      exp: mExp,
      prevm: 'Yes',
      prevmDet: 'DST / BIRAC / university incubator mentoring',
      doms: [hack.dom],
      areas: mAreas,
      research: mBio,
      pubs: '',
      pat: '',
      scholar: '',
      bio: mBio,
      hacks: [hackId],
      hours: mHours,
      mode: mMode,
      langs: mLangs,
      cv: 'mentor_cv.pdf',
      status: 'pending',
      at: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
      sample: false,
    };

    updateAdm((prev) => ({
      ...prev,
      mentors: [rec, ...prev.mentors],
    }));
    logAudit('Mentor application received', `${mRef} · ${mSal} ${mName}`, `${mSal} ${mName}`);
    setMDoneRef(mRef);
  };

  return (
    <PageTransition keyId={`hack-${hackId}-${activeTab}`}>
      {/* Dark navy Page Hero matching original */}
      <section className="page-hero pattern" style={{ ['--acc' as string]: D.c }}>
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">{L('Home', 'मुख्यपृष्ठ')}</Link>
            <span aria-hidden="true">/</span>
            <Link to="/hackathons">{L('Hackathons', 'हॅकेथॉन')}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{ht.n}</span>
          </nav>

          <div className="ph-row" style={{ display: 'flex', alignItems: 'center', gap: 28, flexWrap: 'wrap' }}>
            <div
              style={{
                width: 230,
                height: 80,
                background: '#fff',
                borderRadius: 14,
                boxSizing: 'border-box',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 16px rgba(0,0,0,0.18)',
                flexShrink: 0,
              }}
            >
              <img
                src="/assets/logo.jpeg"
                alt="Legrand logo"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  display: 'block',
                  transform: 'scale(2.6)',
                  mixBlendMode: 'multiply',
                }}
              />
            </div>
            <div style={{ flex: 1, minWidth: 280 }}>
              <h1>{ht.n}</h1>
              <p className="lead">{ht.d}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          {/* Challenge summary card matching screenshot ad874ad3.jpg */}
          <div className="card dcard" style={{ ['--acc' as string]: D.c, marginBottom: '1.5rem' }}>
            <div className="hc-top">
              <span className={`pill ${hack.st === 'open' ? 'open' : 'soon'}`}>
                {hack.st === 'open' ? L('Registrations open', 'नोंदणी सुरू') : L('Opening soon', 'लवकरच सुरू')}
              </span>
              <div style={{ display: 'flex', gap: '.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="dtag">
                  <Ic name={D.ic} size={14} /> {lang === 'mr' ? D.mr.n : D.en.n}
                </span>
                {hackId === 'biodegradable-packaging' && (
                  <Link className="btn btn-line btn-sm" to="/hackathons/biodegradable-packaging/guide">
                    <Ic name="shield" size={15} /> {L('Participant guide', 'सहभागी मार्गदर्शिका')}
                  </Link>
                )}
              </div>
            </div>
            <div className="meta">
              <div><Ic name="users" size={16} /><span>{ht.who}</span></div>
              <div><Ic name="calendar" size={16} /><span>{ht.when}</span></div>
            </div>
            <div className="phases">
              {ht.ph.map((p) => <span key={p}>{p}</span>)}
            </div>
          </div>

          {/* Original navy-pill Tabs matching screenshot ad874ad3.jpg */}
          <div className="tabs">
            <Link
              to={`/hackathons/${hackId}/register`}
              className={activeTab === 'register' ? 'on' : ''}
            >
              <Ic name="file" size={16} /> {L('Participant Registration', 'सहभागी नोंदणी')}
            </Link>
            <Link
              to={`/hackathons/${hackId}/mentor`}
              className={activeTab === 'mentor' ? 'on' : ''}
            >
              <Ic name="users" size={16} /> {L('Mentor Registration', 'मार्गदर्शक नोंदणी')}
            </Link>
            <Link
              to={`/hackathons/${hackId}/results`}
              className={activeTab === 'results' ? 'on' : ''}
            >
              <Ic name="trophy" size={16} /> {L('Results', 'निकाल')}
            </Link>
          </div>

          {activeTab === 'register' && (
            <div className="form-wrap">
              {/* Left 5-step wizard card */}
              <div className="form-card">
                <div className="fc-head">
                  <h2>{L('Hackathon registration', 'हॅकेथॉन नोंदणी')}</h2>
                  {user && (
                    <button
                      type="button"
                      className={`demo-toggle${demoOn ? ' on' : ''}`}
                      onClick={toggleDemo}
                    >
                      <span className="dt-track"><span className="dt-knob" /></span>
                      <span className="dt-txt">
                        <b>{L('Example data', 'उदाहरण माहिती')}</b>
                        <small>{demoOn ? L('On · example filled', 'सुरू · माहिती भरली') : L('Off · turn on to see what to fill', 'बंद · पाहण्यासाठी सुरू करा')}</small>
                      </span>
                    </button>
                  )}
                </div>

                {!user ? (
                  <div className="demo-lock">
                    <Ic name="shield" size={20} />
                    <div style={{ flex: 1, minWidth: 220 }}>
                      <strong>
                        {L(
                          'Sign up or log in to register for this hackathon',
                          'या हॅकेथॉनसाठी नोंदणी करण्यासाठी साइन अप किंवा लॉगिन करा'
                        )}
                      </strong>
                      <div style={{ fontSize: '.86rem' }}>
                        {L(
                          'You must sign in to your HiiVE account first before submitting a team registration.',
                          'संघाची नोंदणी करण्यापूर्वी तुमच्या HiiVE खात्यात लॉगिन करणे आवश्यक आहे.'
                        )}
                      </div>
                    </div>
                    <Link
                      className="btn btn-navy btn-sm"
                      to={`/admin/login?next=${encodeURIComponent(`/hackathons/${hackId}/register`)}`}
                    >
                      {L('Login', 'लॉगिन')}
                    </Link>
                    <Link
                      className="btn btn-honey btn-sm"
                      to={`/admin/signup?role=participant&next=${encodeURIComponent(`/hackathons/${hackId}/register`)}`}
                    >
                      {L('Sign up to Register', 'नोंदणीसाठी साइन अप')}
                    </Link>
                  </div>
                ) : (
                  <>
                    {/* Hexagon Stepper matching screenshot */}
                    <ol className="stepper">
                      {['Hackathon & team', 'Your idea', 'Team members', 'Questions & IP', 'Review & submit'].map((lbl, idx) => (
                        <li
                          key={lbl}
                          className={rStep === idx + 1 ? 'on' : rStep > idx + 1 ? 'done' : ''}
                          onClick={() => goToRegStep(idx + 1)}
                        >
                          {lbl}
                        </li>
                      ))}
                    </ol>

                    {hackId === 'biodegradable-packaging' && !guideAck && !rSubmittedRef ? (
                  <div className="demo-lock">
                    <Ic name="shield" size={20} />
                    <div style={{ flex: 1 }}>
                      <strong>{L('Mandatory: read the Participant Guide before you register', 'अनिवार्य: नोंदणीपूर्वी सहभागी मार्गदर्शक वाचा')}</strong>
                      <div style={{ fontSize: '.86rem' }}>
                        {L('Review the ≥90% biodegradability criteria and 3 jury gates first.', '≥९०% जैवविघटनशीलता निकष व अटी प्रथम पहा.')}
                      </div>
                    </div>
                    <Link className="btn btn-navy btn-sm" to="/hackathons/biodegradable-packaging/guide">
                      {L('Open the Participant Guide', 'सहभागी मार्गदर्शक उघडा')}
                    </Link>
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => {
                        setGuideAck(true);
                        localStorage.setItem('hiive-ack-biodegradable-packaging', '1');
                      }}
                    >
                      {L('Unlock form', 'फॉर्म उघडा')}
                    </button>
                  </div>
                ) : rSubmittedRef ? (
                  <div className="success">
                    <div className="tick"><Ic name="check" size={32} /></div>
                    <h2>{L('Application Submitted', 'अर्ज यशस्वीरीत्या सादर')}</h2>
                    <div className="refid">{rSubmittedRef}</div>
                    <p className="muted">
                      {L(
                        'Your application has been recorded and is immediately visible in the HiiVE Admin Console.',
                        'तुमचा अर्ज नोंदवला गेला असून ॲडमिन कन्सोलमध्ये उपलब्ध आहे.'
                      )}
                    </p>
                    <div className="form-actions" style={{ justifyContent: 'center' }}>
                      <button
                        type="button"
                        className="btn btn-honey btn-sm"
                        onClick={() => {
                          setRSubmittedRef('');
                          setRError('');
                          setRStep(1);
                        }}
                      >
                        {L('Submit another application', 'नवीन अर्ज भरा')}
                      </button>
                      <Link to="/admin/applications" className="btn btn-navy btn-sm">
                        {L('View in Console (Demo)', 'कन्सोलमध्ये पहा')}
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div>
                    {rStep === 1 && (
                      <div className="fgrid">
                        <div className="fld">
                          <label>{L('Team / Entity Name', 'संघाचे नाव')} <span className="req">*</span></label>
                          <input value={rTeam} onChange={(e) => setRTeam(e.target.value)} />
                        </div>
                        <div className="fld">
                          <label>{L('Category', 'गट')} <span className="req">*</span></label>
                          <select value={rCat} onChange={(e) => setRCat(e.target.value)}>
                            <option>Startup</option>
                            <option>Researcher / Scientist</option>
                            <option>Student team</option>
                            <option>MSME</option>
                            <option>Open category</option>
                          </select>
                        </div>
                        <div className="fld">
                          <label>{L('State', 'राज्य')} <span className="req">*</span></label>
                          <select
                            value={rState}
                            onChange={(e) => {
                              setRState(e.target.value);
                              setRDist('');
                            }}
                          >
                            <option value="">{L('Select state', 'राज्य निवडा')}</option>
                            {STATES.map(([en, mr]) => (
                              <option key={en} value={en}>{lang === 'mr' ? mr : en}</option>
                            ))}
                          </select>
                        </div>
                        <div className="fld">
                          <label>{L('District', 'जिल्हा')} <span className="req">*</span></label>
                          <select
                            value={rDist}
                            disabled={!rState}
                            onChange={(e) => setRDist(e.target.value)}
                          >
                            <option value="">
                              {rState
                                ? L('Select district', 'जिल्हा निवडा')
                                : L('Select state first', 'प्रथम राज्य निवडा')}
                            </option>
                            {stateDistricts.map((d) => (
                              <option key={d} value={d}>{d}</option>
                            ))}
                          </select>
                        </div>
                        <div className="fld">
                          <label>{L('City / Town', 'शहर / गाव')}</label>
                          <input
                            type="text"
                            value={rCity}
                            placeholder={L('Enter city or town', 'शहर किंवा गाव टाका')}
                            onChange={(e) => setRCity(e.target.value)}
                          />
                        </div>
                        <div className="fld">
                          <label>{L('PIN Code', 'पिन कोड')}</label>
                          <input value={rPin} onChange={(e) => setRPin(e.target.value)} />
                        </div>
                        <div className="fld">
                          <label>{L('Development Stage', 'विकास टप्पा')}</label>
                          <select value={rStage} onChange={(e) => setRStage(e.target.value)}>
                            <option>Concept / early R&D</option>
                            <option>Lab prototype</option>
                            <option>Validated lab prototype</option>
                            <option>Pilot-ready</option>
                          </select>
                        </div>
                        <div className="fld full">
                          <label>{L('Project / Solution Title', 'प्रकल्प शीर्षक')} <span className="req">*</span></label>
                          <input value={rTitle} onChange={(e) => setRTitle(e.target.value)} />
                        </div>
                      </div>
                    )}

                    {rStep === 2 && (
                      <div className="fgrid">
                        <div className="fld full">
                          <label>{L('Problem statement', 'समस्या विधान')} <span className="req">*</span></label>
                          <textarea rows={3} value={rProb} onChange={(e) => setRProb(e.target.value)} />
                        </div>
                        <div className="fld full">
                          <label>{L('Proposed solution', 'प्रस्तावित उपाय')} <span className="req">*</span></label>
                          <textarea rows={3} value={rSol} onChange={(e) => setRSol(e.target.value)} />
                        </div>
                        <div className="fld full">
                          <label>{L('Core technology / material', 'मुख्य तंत्रज्ञान / साहित्य')}</label>
                          <input value={rTech} onChange={(e) => setRTech(e.target.value)} />
                        </div>
                      </div>
                    )}

                    {rStep === 3 && (
                      <div>
                        <div className="fgrid" style={{ marginBottom: 14 }}>
                          <div className="fld">
                            <label>{L('Number of participants (1–6)', 'सहभागींची संख्या (१–६)')} <span className="req">*</span></label>
                            <select
                              value={rMembers.length}
                              onChange={(e) => handleParticipantCountChange(Number(e.target.value))}
                            >
                              {[1, 2, 3, 4, 5, 6].map((n) => (
                                <option key={n} value={n}>
                                  {n} {n === 1 ? L('participant', 'सहभागी') : L('participants', 'सहभागी')}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <p className="muted">
                          {L('Fill details and government ID proof for all selected team members.', 'निवडलेल्या सर्व संघ सदस्यांची माहिती व शासकीय ओळखपत्र भरा.')}
                        </p>
                        {rMembers.map((m, idx) => (
                          <div key={idx} className="member">
                            <div className="mh">
                              <Ic name="users" size={16} /> Member #{idx + 1} {m.lead ? '(Team Lead)' : ''}
                              {rMembers.length > 1 && idx > 0 && (
                                <button
                                  type="button"
                                  className="linkbtn"
                                  style={{ marginLeft: 'auto' }}
                                  onClick={() => setRMembers(rMembers.filter((_, i) => i !== idx))}
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                            <div className="fgrid">
                              <div className="fld"><label>Full name <span className="req">*</span></label><input required value={m.name} onChange={(e) => { const n = [...rMembers]; n[idx] = { ...n[idx], name: e.target.value }; setRMembers(n); }} /></div>
                              <div className="fld"><label>Email <span className="req">*</span></label><input type="email" required value={m.email} onChange={(e) => { const n = [...rMembers]; n[idx] = { ...n[idx], email: e.target.value }; setRMembers(n); }} /></div>
                              <div className="fld"><label>Mobile <span className="req">*</span></label><input required value={m.mobile} onChange={(e) => { const n = [...rMembers]; n[idx] = { ...n[idx], mobile: e.target.value }; setRMembers(n); }} /></div>
                              <div className="fld"><label>Organisation <span className="req">*</span></label><input required value={m.org} onChange={(e) => { const n = [...rMembers]; n[idx] = { ...n[idx], org: e.target.value }; setRMembers(n); }} /></div>
                              <div className="fld">
                                <label>Gov ID Type <span className="req">*</span></label>
                                <select value={m.idt} onChange={(e) => { const n = [...rMembers]; n[idx] = { ...n[idx], idt: e.target.value }; setRMembers(n); }}>
                                  {ID_TYPES.map(([k, en, mr]) => <option key={k} value={k}>{lang === 'mr' ? mr : en}</option>)}
                                </select>
                              </div>
                              <div className="fld">
                                <label>Gov ID PDF (≤ 10 MB) <span className="req">*</span></label>
                                <input
                                  type="file"
                                  accept=".pdf,application/pdf"
                                  onChange={(e) => {
                                    void handleMemberIdUpload(idx, e.target.files?.[0]);
                                  }}
                                />
                                {uploadingField === `id-${idx}` ? (
                                  <small className="muted">Uploading PDF...</small>
                                ) : m.idf ? (
                                  <small className="muted">Saved: {m.idf.split('/').pop()}</small>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {rStep === 4 && (
                      <div>
                        <div className="fgrid">
                          <div className="fld">
                            <label>Solution Deck (PDF ≤ 15 MB) <span className="req">*</span></label>
                            <input
                              type="file"
                              accept=".pdf,application/pdf"
                              onChange={(e) => {
                                void handleDeckUpload(e.target.files?.[0]);
                              }}
                            />
                            {uploadingField === 'deck' ? (
                              <small className="muted">Uploading PDF...</small>
                            ) : rDeck ? (
                              <small className="muted">
                                Uploaded: {rDeck}
                                {rDeckMb ? ` (${rDeckMb} MB)` : ''}
                              </small>
                            ) : null}
                          </div>
                          <div className="fld">
                            <label>Demo Video (MP4 ≤ 5 min, max 50 MB)</label>
                            <input
                              type="file"
                              accept="video/mp4,video/*"
                              onChange={(e) => {
                                void handleVideoUpload(e.target.files?.[0]);
                              }}
                            />
                            {uploadingField === 'video' ? (
                              <small className="muted">Uploading video...</small>
                            ) : rVideo ? (
                              <small className="muted">
                                Uploaded: {rVideo}
                                {rVideoMb ? ` (${rVideoMb} MB)` : ''}
                              </small>
                            ) : null}
                          </div>
                          <div className="fld"><label>Video Duration (sec)</label><input type="number" min={1} max={300} value={rVideoSec} onChange={(e) => setRVideoSec(Number(e.target.value) || 0)} /></div>
                          <div className="fld">
                            <label>Existing IP / Commercial Product? <span className="req">*</span></label>
                            <select value={rProd} onChange={(e) => setRProd(e.target.value)}>
                              <option value="No">No — Pre-commercial / original idea</option>
                              <option value="Patent pending">Patent application filed</option>
                              <option value="Granted IP">Granted IP</option>
                              <option value="Commercial">Commercial product</option>
                            </select>
                          </div>
                          {rProd !== 'No' && (
                            <div className="fld full"><label>IP Ownership Details <span className="req">*</span></label><textarea required rows={2} value={rProdDet} onChange={(e) => setRProdDet(e.target.value)} /></div>
                          )}
                          {qs.map(([enQ, mrQ], qi) => (
                            <div key={enQ} className="fld full">
                              <label>Q{qi + 1}. {lang === 'mr' ? mrQ : enQ} <span className="req">*</span></label>
                              <textarea
                                rows={2}
                                required
                                value={rAnswers[qi] || ''}
                                onChange={(e) => {
                                  const next = [...rAnswers];
                                  next[qi] = e.target.value;
                                  setRAnswers(next);
                                }}
                              />
                            </div>
                          ))}
                          <div className="fld full">
                            <label className="chk"><input type="checkbox" checked={rCitizen} onChange={(e) => setRCitizen(e.target.checked)} /> Indian citizen & resident/operating in Maharashtra. <span className="req">*</span></label>
                            <label className="chk"><input type="checkbox" checked={rCoiDecl} onChange={(e) => setRCoiDecl(e.target.checked)} /> No undisclosed conflict of interest with jury panel. <span className="req">*</span></label>
                            <label className="chk"><input type="checkbox" checked={rIpDecl} onChange={(e) => setRIpDecl(e.target.checked)} /> Original team work free of third-party IP infringement. <span className="req">*</span></label>
                          </div>
                        </div>
                      </div>
                    )}

                    {rStep === 5 && (
                      <div className="rv">
                        <div className="rv-h">
                          <strong>{L('Application Summary', 'अर्ज सारांश')}</strong>
                        </div>
                        <dl>
                          <div><dt>Hackathon</dt><dd>{ht.n}</dd></div>
                          <div><dt>Team & Category</dt><dd>{rTeam || '—'} · {rCat}{rDist || rState ? ` (${[rDist, rState].filter(Boolean).join(', ')})` : ''}</dd></div>
                          <div><dt>Solution Title</dt><dd>{rTitle || '—'}</dd></div>
                          <div><dt>Members</dt><dd>{rMembers.map((m) => m.name || 'Unnamed').join(', ')}</dd></div>
                          <div><dt>Media & IP</dt><dd>{rDeck} · {rVideo} ({rVideoSec}s) · IP: {rProd}</dd></div>
                          <div><dt>Declarations</dt><dd>Citizen: {rCitizen ? 'Yes' : 'No'} · COI: {rCoiDecl ? 'Yes' : 'No'}</dd></div>
                        </dl>
                      </div>
                    )}

                    {rError && (
                      <div className="adm-banner err" role="alert" style={{ marginTop: 14 }}>
                        {rError}
                      </div>
                    )}

                    <div className="wnav">
                      {rStep > 1 && (
                        <button
                          type="button"
                          className="btn btn-line btn-sm"
                          disabled={rSubmitting}
                          onClick={() => {
                            setRError('');
                            setRStep(rStep - 1);
                          }}
                        >
                          {L('Back', 'मागे')}
                        </button>
                      )}
                      <span className="wsp" />
                      {rStep < 5 ? (
                        <button
                          type="button"
                          className="btn btn-navy"
                          onClick={() => goToRegStep(rStep + 1)}
                        >
                          {L('Continue', 'पुढे जा')} <Ic name="arrow" size={16} />
                        </button>
                      ) : (
                        <button type="button" className="btn btn-honey" disabled={rSubmitting} onClick={submitTeamApplication}>
                          {rSubmitting ? L('Submitting...', 'सादर होत आहे...') : L('Submit Registration', 'नोंदणी पूर्ण करा')} <Ic name="check" size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                )}
                  </>
                )}
              </div>

              {/* Right Sidebar matching screenshot 65a52d47.jpg */}
              <aside className="side">
                <div className="card">
                  <h3><Ic name="check" size={18} /> {L('Eligibility', 'पात्रता')}</h3>
                  <ul className="ticks">
                    <li><Ic name="check" size={16} /><span>Students, researchers, startups, MSMEs and institutions — plus an Open category</span></li>
                    <li><Ic name="check" size={16} /><span>Teams of {minM} to {maxM} members</span></li>
                    <li><Ic name="check" size={16} /><span>Specific criteria are listed per hackathon</span></li>
                  </ul>
                </div>

                <div className="card">
                  <h3><Ic name="shield" size={18} /> {L('What HiiVE provides', 'HiiVE काय देते')}</h3>
                  <ul className="ticks">
                    {PROVIDES.map(([en, mr]) => (
                      <li key={en}><Ic name="check" size={16} /><span>{L(en, mr)}</span></li>
                    ))}
                  </ul>
                </div>

                <div className="card">
                  <h3><Ic name="file" size={18} /> {L('Rules & guidelines', 'नियम व मार्गदर्शक')}</h3>
                  <ul className="ticks">
                    <li><Ic name="check" size={16} /><span>{hackId === 'biodegradable-packaging' ? 'Reading the Participant Guide is mandatory before you register' : 'Maharashtra residency / institution check required'}</span></li>
                    <li><Ic name="check" size={16} /><span>Upload a solution deck and solution video of up to 5 minutes</span></li>
                  </ul>
                </div>
              </aside>
            </div>
          )}

          {activeTab === 'mentor' && (
            <div className="form-card">
              {!user ? (
                <>
                  <div className="fc-head">
                    <h2>{L('Apply as a HiiVE Mentor', 'HiiVE मार्गदर्शक म्हणून अर्ज')}</h2>
                  </div>
                  <div className="demo-lock">
                    <Ic name="shield" size={20} />
                    <div style={{ flex: 1, minWidth: 220 }}>
                      <strong>
                        {L(
                          'Sign up or log in to register as a mentor',
                          'मार्गदर्शक म्हणून नोंदणी करण्यासाठी साइन अप किंवा लॉगिन करा'
                        )}
                      </strong>
                      <div style={{ fontSize: '.86rem' }}>
                        {L(
                          'You must sign in to your HiiVE account first before applying as a mentor.',
                          'मार्गदर्शक म्हणून अर्ज करण्यापूर्वी तुमच्या HiiVE खात्यात लॉगिन करणे आवश्यक आहे.'
                        )}
                      </div>
                    </div>
                    <Link
                      className="btn btn-navy btn-sm"
                      to={`/admin/login?next=${encodeURIComponent(`/hackathons/${hackId}/mentor`)}`}
                    >
                      {L('Login', 'लॉगिन')}
                    </Link>
                    <Link
                      className="btn btn-honey btn-sm"
                      to={`/admin/signup?role=mentor&next=${encodeURIComponent(`/hackathons/${hackId}/mentor`)}`}
                    >
                      {L('Sign up as Mentor', 'मार्गदर्शक साइन अप')}
                    </Link>
                  </div>
                </>
              ) : mDoneRef ? (
                <div className="success">
                  <div className="tick"><Ic name="check" size={32} /></div>
                  <h2>Mentor Application Submitted</h2>
                  <div className="refid">{mDoneRef}</div>
                  <p className="muted">Your profile is now awaiting review in the HiiVE Admin Console.</p>
                </div>
              ) : (
                <>
                  <div className="fc-head">
                    <h2>{L('Apply as a HiiVE Mentor', 'HiiVE मार्गदर्शक म्हणून अर्ज')}</h2>
                  </div>
                  <ol className="stepper">
                    {['Profile', 'Organisation & expertise', 'Availability & submit'].map((lbl, idx) => (
                      <li key={lbl} className={mStep === idx + 1 ? 'on' : mStep > idx + 1 ? 'done' : ''} onClick={() => goToMentorStep(idx + 1)}>
                        {lbl}
                      </li>
                    ))}
                  </ol>
                  {mStep === 1 && (
                    <div className="fgrid">
                      <div className="fld"><label>Salutation <span className="req">*</span></label><select required value={mSal} onChange={(e) => setMSal(e.target.value)}><option>Dr.</option><option>Prof.</option><option>Mr.</option><option>Ms.</option></select></div>
                      <div className="fld"><label>Full Name <span className="req">*</span></label><input required value={mName} onChange={(e) => setMName(e.target.value)} /></div>
                      <div className="fld"><label>Email <span className="req">*</span></label><input type="email" required value={mEmail} onChange={(e) => setMEmail(e.target.value)} /></div>
                      <div className="fld"><label>Mobile <span className="req">*</span></label><input required value={mMobile} onChange={(e) => setMMobile(e.target.value)} /></div>
                      <div className="fld"><label>City <span className="req">*</span></label><input required value={mCity} onChange={(e) => setMCity(e.target.value)} /></div>
                      <div className="fld"><label>Highest Qualification <span className="req">*</span></label><select required value={mQual} onChange={(e) => setMQual(e.target.value)}>{MN_QUAL.map(([k, en]) => <option key={k} value={en}>{en}</option>)}</select></div>
                    </div>
                  )}
                  {mStep === 2 && (
                    <div className="fgrid">
                      <div className="fld"><label>Organisation <span className="req">*</span></label><input required value={mOrg} onChange={(e) => setMOrg(e.target.value)} /></div>
                      <div className="fld"><label>Organisation Type <span className="req">*</span></label><select required value={mOrgT} onChange={(e) => setMOrgT(e.target.value)}>{MN_ORGT.map(([k, en]) => <option key={k} value={k}>{en}</option>)}</select></div>
                      <div className="fld"><label>Designation <span className="req">*</span></label><input required value={mDesig} onChange={(e) => setMDesig(e.target.value)} /></div>
                      <div className="fld"><label>Years Experience <span className="req">*</span></label><input type="number" min={1} required value={mExp} onChange={(e) => setMExp(Number(e.target.value) || 0)} /></div>
                      <div className="fld full">
                        <label>Mentoring Areas <span className="req">*</span></label>
                        <div className="ev-chips">
                          {MN_EXP.map(([k, en]) => (
                            <button key={k} type="button" className={`chip${mAreas.includes(k) ? ' on' : ''}`} onClick={() => setMAreas(mAreas.includes(k) ? mAreas.filter((x) => x !== k) : [...mAreas, k])}>{en}</button>
                          ))}
                        </div>
                      </div>
                      <div className="fld full"><label>Brief Bio <span className="req">*</span></label><textarea required rows={3} value={mBio} onChange={(e) => setMBio(e.target.value)} /></div>
                    </div>
                  )}
                  {mStep === 3 && (
                    <div className="fgrid">
                      <div className="fld"><label>Monthly Availability <span className="req">*</span></label><select required value={mHours} onChange={(e) => setMHours(e.target.value)}>{MN_HOURS.map(([k, en]) => <option key={k} value={k}>{en}</option>)}</select></div>
                      <div className="fld"><label>Mentoring Mode <span className="req">*</span></label><select required value={mMode} onChange={(e) => setMMode(e.target.value)}>{MN_MODE.map(([k, en]) => <option key={k} value={k}>{en}</option>)}</select></div>
                      <div className="fld full">
                        <label>Languages <span className="req">*</span></label>
                        <div className="ev-chips">
                          {MN_LANGS.map(([, en]) => (
                            <button key={en} type="button" className={`chip${mLangs.includes(en) ? ' on' : ''}`} onClick={() => setMLangs(mLangs.includes(en) ? mLangs.filter((x) => x !== en) : [...mLangs, en])}>{en}</button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                  {mError && (
                    <div className="adm-banner err" role="alert" style={{ marginTop: 14 }}>
                      {mError}
                    </div>
                  )}
                  <div className="wnav">
                    {mStep > 1 && <button type="button" className="btn btn-line btn-sm" onClick={() => goToMentorStep(mStep - 1)}>Back</button>}
                    <span className="wsp" />
                    {mStep < 3 ? (
                      <button type="button" className="btn btn-navy" onClick={() => goToMentorStep(mStep + 1)}>Continue</button>
                    ) : (
                      <button type="button" className="btn btn-honey" onClick={submitMentor}>Submit Mentor Application</button>
                    )}
                  </div>
                </>
              )}

              {approvedMentors.length > 0 && (
                <div style={{ marginTop: 28 }}>
                  <h3>Approved Mentors on this Challenge</h3>
                  <div className="grid g2">
                    {approvedMentors.map((m) => (
                      <div key={m.id} className="card">
                        <strong>{m.sal} {m.name}</strong>
                        <p className="muted">{m.desig} · {m.org}</p>
                        <p style={{ marginTop: 6 }}>{m.bio}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'results' && (
            <div className="form-card">
              <h2>{L('Published Results & Shortlists', 'प्रकाशित निकाल आणि निवड यादी')}</h2>
              {pubResult?.status === 'published' ? (
                <div className="tbl-wrap" style={{ marginTop: 14 }}>
                  <table>
                    <thead>
                      <tr><th>Rank</th><th>Ref</th><th>Team</th><th>Organisation</th><th>Title</th><th>Score</th></tr>
                    </thead>
                    <tbody>
                      {pubResult.rows.map((r) => (
                        <tr key={r.ref}>
                          <td><span className="rank">{r.rank}</span></td>
                          <td className="mono">{r.ref}</td>
                          <td><strong>{r.team}</strong></td>
                          <td>{r.org}</td>
                          <td>{r.title}</td>
                          <td><strong>{r.score}</strong></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="notice" style={{ marginTop: 14 }}>
                  <Ic name="clock" size={20} />
                  <div>
                    <strong>{L('Results will be published here after evaluation', 'मूल्यमापन पूर्ण झाल्यावर निकाल येथे प्रसिद्ध केले जातील.')}</strong>
                    <div>
                      {L(
                        'Every shortlisted application requires at least 2 independent jury scores and Superadmin/Admin approval.',
                        'निवड यादीसाठी किमान २ स्वतंत्र परीक्षकांचे गुण आवश्यक असतात.'
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </PageTransition>
  );
}