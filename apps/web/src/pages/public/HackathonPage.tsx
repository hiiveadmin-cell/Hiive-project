import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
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
  PREV_TYPES,
  PROVIDES,
  PW_TYPES,
  PreviousWorkItem,
  QUESTIONS,
  STATES,
  TEAM_SIZE,
  TeamMember,
  fmtDur,
  getTeamInviteSummary,
  findHackathonAppForUser,
  initializeTeamInvites,
  isRegistrationComplete,
} from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { HackathonTeamManagePanel } from '../../components/HackathonTeamManagePanel';
import { Ic } from '../../components/Icons';
import { InlineAuthCard } from '../../components/InlineAuthCard';
import { PageTransition } from '../../components/MotionPrimitives';
import { apiFetch, hasApiBackend } from '../../lib/api';
import { getDashboardPathForRole } from '../../lib/portalRoutes';
import { uploadSubmissionFile } from '../../lib/upload';
import '../../styles/hackathonTeamManage.css';
import {
  getVisibleHackathonTabs,
  resolveHackathonActiveTab,
  resolveHackathonSelection,
  type HackathonTabMode,
} from '../../lib/hackathonTabs';

type TabMode = HackathonTabMode;

export function HackathonPage({ defaultTab }: { defaultTab?: TabMode }) {
  const { id, tab: paramTab } = useParams();
  const [searchParams] = useSearchParams();
  const { lang, L, adm, updateAdm, logAudit, user, refreshAdminState } = useApp();
  const nav = useNavigate();
  const lockedLeadEmail = user?.email?.trim() || '';

  const { hackId, hack, visibleHacks } = resolveHackathonSelection(id);
  const ht = lang === 'mr' ? hack.mr : hack.en;
  const D = DOM[hack.dom];
  const activeTab = resolveHackathonActiveTab(defaultTab, paramTab, user);
  const visibleTabs = getVisibleHackathonTabs(user);
  const draftKey = `hiive-reg-draft-${hackId}`;
  const requestedStep = Number(searchParams.get('step'));
  const requestedNewTeam = searchParams.get('newTeam') === '1';
  const [registerNewTeam, setRegisterNewTeam] = useState(requestedNewTeam);

  const loadDraft = () => {
    try {
      const raw = sessionStorage.getItem(draftKey);
      return raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
    } catch {
      return null;
    }
  };
  const initialDraft = useMemo(loadDraft, [draftKey]);

  const [guideAck, setGuideAck] = useState(() =>
    hackId !== 'biodegradable-packaging' || sessionStorage.getItem('hiive-ack-biodegradable-packaging') === '1'
  );
  const [rulebookAck, setRulebookAck] = useState(() =>
    hackId !== 'biodegradable-packaging' || sessionStorage.getItem('hiive-rulebook-biodegradable-packaging') === '1'
  );
  const [demoOn, setDemoOn] = useState(false);

  const [rStep, setRStep] = useState(() =>
    requestedStep >= 1 && requestedStep <= 5 ? requestedStep : 1
  );
  const [rTeam, setRTeam] = useState(() => String(initialDraft?.rTeam || ''));
  const [rTitle, setRTitle] = useState(() => String(initialDraft?.rTitle || ''));
  const [rCat, setRCat] = useState(() => String(initialDraft?.rCat || 'Startup'));
  const [rState, setRState] = useState(() => String(initialDraft?.rState || ''));
  const [rDist, setRDist] = useState(() => String(initialDraft?.rDist || ''));
  const [rCity, setRCity] = useState(() => String(initialDraft?.rCity || ''));
  const [rPin, setRPin] = useState(() => String(initialDraft?.rPin || ''));
  const [rDom, setRDom] = useState(() => String(initialDraft?.rDom || D.en.n));
  const [rStage, setRStage] = useState(() => String(initialDraft?.rStage || 'Proof of concept'));
  const [rProb, setRProb] = useState(() => String(initialDraft?.rProb || ''));
  const [rSol, setRSol] = useState(() => String(initialDraft?.rSol || ''));
  const [rTech, setRTech] = useState(() => String(initialDraft?.rTech || ''));
  const [rAnswers, setRAnswers] = useState<string[]>(() =>
    Array.isArray(initialDraft?.rAnswers) && initialDraft.rAnswers.length
      ? (initialDraft.rAnswers as string[])
      : ['', '', '', '', '', '']
  );
  const [rMembers, setRMembers] = useState<TeamMember[]>(() => {
    const initialCat = String(initialDraft?.rCat || 'Startup');
    const minInit = initialCat === 'Open category' ? 1 : 2;
    const base: TeamMember[] =
      Array.isArray(initialDraft?.rMembers) && initialDraft.rMembers.length
        ? (initialDraft.rMembers as TeamMember[]).slice(0, 4).map((m, i) => ({
            ...m,
            lead: i === 0,
            ...(i === 0 && lockedLeadEmail ? { email: lockedLeadEmail } : {}),
          }))
        : [
            {
              name: '', email: lockedLeadEmail, mobile: '', org: '', role: '', lead: true,
              cv: '', cvt: '', li: '', idt: 'aadhaar', idf: '', addr: '',
            },
            {
              name: '', email: '', mobile: '', org: '', role: '', lead: false,
              cv: '', cvt: '', li: '', idt: '', idf: '', addr: '',
            },
          ];
    while (base.length < minInit) {
      base.push({
        name: '', email: '', mobile: '', org: '', role: '', lead: false,
        cv: '', cvt: '', li: '', idt: '', idf: '', addr: '',
      });
    }
    return base;
  });
  const [rPw, setRPw] = useState<PreviousWorkItem[]>(() =>
    Array.isArray(initialDraft?.rPw) ? (initialDraft.rPw as PreviousWorkItem[]) : []
  );
  const [rDeck, setRDeck] = useState(() => String(initialDraft?.rDeck || ''));
  const [rDeckMb, setRDeckMb] = useState(() => Number(initialDraft?.rDeckMb || 0));
  const [rDeckPath, setRDeckPath] = useState(() => String(initialDraft?.rDeckPath || ''));
  const [rVideo, setRVideo] = useState(() => String(initialDraft?.rVideo || ''));
  const [rVideoMb, setRVideoMb] = useState(() => Number(initialDraft?.rVideoMb || 0));
  const [rVideoPath, setRVideoPath] = useState(() => String(initialDraft?.rVideoPath || ''));
  const [rVideoSec, setRVideoSec] = useState(() => Number(initialDraft?.rVideoSec || 0));
  const [rDeckGuideOpen, setRDeckGuideOpen] = useState(false);
  const [rVideoGuideOpen, setRVideoGuideOpen] = useState(false);
  const [uploadingField, setUploadingField] = useState('');
  const [rProd, setRProd] = useState(() => String(initialDraft?.rProd || 'No'));
  const [rProdDet, setRProdDet] = useState(() => String(initialDraft?.rProdDet || ''));
  const [rCitizen, setRCitizen] = useState(() => Boolean(initialDraft?.rCitizen));
  const [rGuideChecked, setRGuideChecked] = useState(
    () =>
      Boolean(initialDraft?.rGuideChecked) ||
      (requestedStep === 5 && sessionStorage.getItem('hiive-ack-biodegradable-packaging') === '1')
  );
  const [rRulebookChecked, setRRulebookChecked] = useState(
    () =>
      Boolean(initialDraft?.rRulebookChecked) ||
      (requestedStep === 5 && sessionStorage.getItem('hiive-rulebook-biodegradable-packaging') === '1')
  );
  const [rInfoChecked, setRInfoChecked] = useState(() => Boolean(initialDraft?.rInfoChecked));
  const [rSubmittedRef, setRSubmittedRef] = useState('');
  const [rError, setRError] = useState('');
  const [rSubmitting, setRSubmitting] = useState(false);

  useEffect(() => {
    if (!initialDraft?.rDom) setRDom(D.en.n);
  }, [hackId, D.en.n, initialDraft]);

  useEffect(() => {
    if (requestedStep >= 1 && requestedStep <= 5) {
      setRStep(requestedStep);
    } else {
      setRStep(1);
    }
  }, [requestedStep]);

  useEffect(() => {
    if (!lockedLeadEmail) return;
    setRMembers((prev) => {
      if (!prev.length) return prev;
      if (prev[0].lead && prev[0].email === lockedLeadEmail) return prev;
      const next = [...prev];
      next[0] = { ...next[0], lead: true, email: lockedLeadEmail };
      return next;
    });
  }, [lockedLeadEmail]);

  const activeUserId = user?.id;

  useEffect(() => {
    if (activeUserId && activeTab === 'register') {
      void refreshAdminState();
    }
  }, [activeUserId, activeTab, refreshAdminState]);

  useEffect(() => {
    setRSubmittedRef('');
    setRError('');
    setRegisterNewTeam(requestedNewTeam);
  }, [hackId, requestedNewTeam]);

  const { activeApp, declinedApp } = useMemo(() => {
    if (!user) return {};
    if (rSubmittedRef) {
      const justSubmitted = adm.apps.find((a) => a.ref === rSubmittedRef && a.hack === hackId);
      if (justSubmitted) {
        return { activeApp: justSubmitted, declinedApp: undefined };
      }
    }
    return findHackathonAppForUser(adm.apps, hackId, user.email);
  }, [adm.apps, hackId, rSubmittedRef, user]);

  const shownApp = activeApp || (!registerNewTeam ? declinedApp : undefined);
  const declinedThisApp = Boolean(
    shownApp && !activeApp && declinedApp && shownApp.ref === declinedApp.ref
  );

  useEffect(() => {
    if (rSubmittedRef) return;
    try {
      sessionStorage.setItem(
        draftKey,
        JSON.stringify({
          rTeam,
          rTitle,
          rCat,
          rState,
          rDist,
          rCity,
          rPin,
          rDom,
          rStage,
          rProb,
          rSol,
          rTech,
          rAnswers,
          rMembers,
          rPw,
          rDeck,
          rDeckMb,
          rDeckPath,
          rVideo,
          rVideoMb,
          rVideoPath,
          rVideoSec,
          rProd,
          rProdDet,
          rCitizen,
          rGuideChecked,
          rRulebookChecked,
          rInfoChecked,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [
    draftKey,
    rSubmittedRef,
    rTeam,
    rTitle,
    rCat,
    rState,
    rDist,
    rCity,
    rPin,
    rDom,
    rStage,
    rProb,
    rSol,
    rTech,
    rAnswers,
    rMembers,
    rPw,
    rDeck,
    rDeckMb,
    rDeckPath,
    rVideo,
    rVideoMb,
    rVideoPath,
    rVideoSec,
    rProd,
    rProdDet,
    rCitizen,
    rGuideChecked,
    rRulebookChecked,
    rInfoChecked,
  ]);

  useEffect(() => {
    const syncGuide = () => {
      const ack =
        hackId !== 'biodegradable-packaging' ||
        sessionStorage.getItem('hiive-ack-biodegradable-packaging') === '1';
      const rbAck =
        hackId !== 'biodegradable-packaging' ||
        sessionStorage.getItem('hiive-rulebook-biodegradable-packaging') === '1';
      setGuideAck(ack);
      setRulebookAck(rbAck);
      if (ack && requestedStep === 5) {
        setRGuideChecked(true);
      }
      if (rbAck && requestedStep === 5) {
        setRRulebookChecked(true);
      }
    };
    syncGuide();
    window.addEventListener('focus', syncGuide);
    return () => window.removeEventListener('focus', syncGuide);
  }, [hackId]);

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
      setRDom(D.en.n);
      setRStage('Proof of concept');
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
          email: lockedLeadEmail || 'tanvi@biowrap.in',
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
          li: 'https://linkedin.com/in/rohan-joshi',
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
      setRVideoSec(185);
      setRVideoPath('');
      setRCitizen(false);
      setRGuideChecked(false);
      setRRulebookChecked(false);
      setRInfoChecked(false);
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
      setRVideoSec(0);
      setRVideoPath('');
      setRCitizen(false);
      setRGuideChecked(false);
      setRRulebookChecked(false);
      setRInfoChecked(false);
    }
  };

  const displayFileName = (raw: string): string => {
    if (!raw) return '';
    const base = raw.split('/').pop() || raw;
    return base.replace(/^\d+-[a-z0-9]+-/, '').replace(/_/g, ' ');
  };

  const handleMemberPrevDocUpload = async (idx: number, file: File | undefined) => {
    if (!file) return;
    setRError('');
    if (file.size > 20 * 1024 * 1024) {
      setRError(L(`Member #${idx + 1} previous work document must be 20 MB or less.`, `सदस्य #${idx + 1} चे कागदपत्र २० MB पेक्षा कमी असावे.`));
      return;
    }
    const key = `prev-${idx}`;
    setUploadingField(key);
    try {
      const meta = await uploadSubmissionFile(file, 'prev', {
        entityRef: rTeam || user?.id || 'draft',
        ownerId: user?.id,
        ownerEmail: rMembers[idx]?.email || user?.email,
        ownerLabel: rMembers[idx]?.name || user?.name,
        memberIndex: idx + 1,
        field: 'prev_doc',
      });
      setRMembers((prev) => prev.map((m, i) => (i === idx ? { ...m, cv: meta.storagePath } : m)));
    } catch (err) {
      setRError(err instanceof Error ? err.message : 'Failed to upload previous work document.');
    } finally {
      setUploadingField((cur) => (cur === key ? '' : cur));
    }
  };

  const handleMemberIdUpload = async (idx: number, file: File | undefined) => {
    if (!file) return;
    setRError('');
    const extOk = /\.(pdf|jpe?g|png)$/i.test(file.name);
    const mime = file.type.toLowerCase();
    const mimeOk = !mime || ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'].includes(mime);
    if (!extOk || !mimeOk) {
      setRError(
        L(
          `Member #${idx + 1} Government ID must be a PDF, JPG, JPEG, or PNG file.`,
          `सदस्य #${idx + 1} चे शासकीय ओळखपत्र PDF, JPG, JPEG किंवा PNG स्वरूपात असावे.`
        )
      );
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setRError(
        L(
          `Member #${idx + 1} Government ID must be 10 MB or less.`,
          `सदस्य #${idx + 1} चे शासकीय ओळखपत्र १० MB पेक्षा कमी असावे.`
        )
      );
      return;
    }
    const key = `id-${idx}`;
    setUploadingField(key);
    try {
      const meta = await uploadSubmissionFile(file, 'ids', {
        entityRef: rTeam || user?.id || 'draft',
        ownerId: user?.id,
        ownerEmail: rMembers[idx]?.email || user?.email,
        ownerLabel: rMembers[idx]?.name || user?.name,
        memberIndex: idx + 1,
        field: 'id_file',
      });
      setRMembers((prev) => prev.map((m, i) => (i === idx ? { ...m, idf: meta.storagePath } : m)));
    } catch (err) {
      setRError(err instanceof Error ? err.message : 'Failed to upload Government ID.');
    } finally {
      setUploadingField((cur) => (cur === key ? '' : cur));
    }
  };

  const handleDeckUpload = async (file: File | undefined) => {
    if (!file) return;
    setRError('');
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.pdf') && !lower.endsWith('.ppt') && !lower.endsWith('.pptx')) {
      setRError(L('Solution Deck must be a PPT, PPTX, or PDF file.', 'सोल्यूशन डेक PPT, PPTX किंवा PDF स्वरूपात असावा.'));
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setRError(L('Solution Deck must be 20 MB or less.', 'सोल्यूशन डेक २० MB पेक्षा कमी असावा.'));
      return;
    }
    setUploadingField('deck');
    try {
      const meta = await uploadSubmissionFile(file, 'deck', {
        entityRef: rTeam || user?.id || 'draft',
        ownerId: user?.id,
        ownerEmail: rMembers[0]?.email || user?.email,
        ownerLabel: rMembers[0]?.name || user?.name,
        field: 'deck',
      });
      setRDeck(meta.name);
      setRDeckMb(meta.mb);
      setRDeckPath(meta.storagePath);
    } catch (err) {
      setRError(err instanceof Error ? err.message : 'Failed to upload Solution Deck.');
    } finally {
      setUploadingField((cur) => (cur === 'deck' ? '' : cur));
    }
  };

  const readVideoDuration = (file: File): Promise<number> =>
    new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const vid = document.createElement('video');
      vid.preload = 'metadata';
      vid.onloadedmetadata = () => {
        const secs = Math.round(vid.duration || 0);
        URL.revokeObjectURL(url);
        resolve(secs);
      };
      vid.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(0);
      };
      vid.src = url;
    });

  const handleVideoUpload = async (file: File | undefined) => {
    if (!file) return;
    setRError('');
    if (file.size > 50 * 1024 * 1024) {
      setRError(L('Solution Video must be 50 MB or less.', 'सोल्यूशन व्हिडिओ ५० MB पेक्षा कमी असावा.'));
      return;
    }
    const measuredSec = await readVideoDuration(file);
    if (measuredSec > 300) {
      setRError(L('Solution Video must be 5 minutes (300 seconds) or less.', 'सोल्यूशन व्हिडिओ ५ मिनिटांपेक्षा (३०० सेकंद) कमी असावा.'));
      return;
    }
    setUploadingField('video');
    try {
      const meta = await uploadSubmissionFile(file, 'video', {
        entityRef: rTeam || user?.id || 'draft',
        ownerId: user?.id,
        ownerEmail: rMembers[0]?.email || user?.email,
        ownerLabel: rMembers[0]?.name || user?.name,
        field: 'video',
      });
      setRVideo(meta.name);
      setRVideoMb(meta.mb);
      setRVideoPath(meta.storagePath);
      setRVideoSec(measuredSec || 1);
    } catch (err) {
      setRError(err instanceof Error ? err.message : 'Failed to upload Solution Video.');
    } finally {
      setUploadingField((cur) => (cur === 'video' ? '' : cur));
    }
  };

  const isOpenCategory = rCat === 'Open category';
  const minTeamSize = isOpenCategory ? 1 : 2;
  const maxTeamSize = 4;
  const teamSizeOptions = isOpenCategory ? [1, 2, 3, 4] : [2, 3, 4];

  const handleParticipantCountChange = (count: number, categoryOverride?: string) => {
    const minAllowed = (categoryOverride ?? rCat) === 'Open category' ? 1 : 2;
    const clamped = Math.min(4, Math.max(minAllowed, count));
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
          role: '',
          lead: false,
          cv: '',
          cvt: '',
          li: '',
          idt: '',
          idf: '',
          addr: '',
        });
      }
      return next;
    });
  };

  const handleCategoryChange = (nextCat: string) => {
    setRCat(nextCat);
    setRError('');
    if (nextCat !== 'Open category' && rMembers.length < 2) {
      handleParticipantCountChange(2, nextCat);
    }
  };

  const validateRegStep = (step: number): string | null => {
    if (step === 1) {
      if (!rTeam.trim()) return L('Please enter Team name.', 'कृपया संघाचे नाव भरा.');
      if (rMembers.length < minTeamSize || rMembers.length > maxTeamSize) {
        return isOpenCategory
          ? L('Please select Team size (1–4).', 'कृपया संघाचा आकार (१–४) निवडा.')
          : L('Please select Team size (2–4) for this category.', 'कृपया या गटासाठी संघाचा आकार (२–४) निवडा.');
      }
      if (!rCat.trim()) return L('Please select Category.', 'कृपया गट निवडा.');
      if (!rState) return L('Please select State / Union Territory.', 'कृपया राज्य / केंद्रशासित प्रदेश निवडा.');
      if (!rDist) return L('Please select District.', 'कृपया जिल्हा निवडा.');
      if (!rCity.trim()) return L('Please enter City / Town / Village.', 'कृपया शहर / गाव भरा.');
      if (!/^[1-9][0-9]{5}$/.test(rPin.trim())) {
        return L('Please enter a valid 6-digit Pincode.', 'कृपया वैध ६-अंकी पिनकोड भरा.');
      }
    } else if (step === 2) {
      if (uploadingField.startsWith('id-') || uploadingField.startsWith('prev-')) {
        return L('Please wait for file upload to finish.', 'कृपया फाइल अपलोड पूर्ण होईपर्यंत थांबा.');
      }
      const effectiveMembers = rMembers.map((m, i) =>
        i === 0
          ? { ...m, lead: true, email: lockedLeadEmail || m.email.trim() }
          : { ...m, lead: false }
      );
      const seenEmails = new Set<string>();
      for (let i = 0; i < effectiveMembers.length; i += 1) {
        const m = effectiveMembers[i];
        const label = i === 0 ? 'Team Lead' : `Member #${i + 1}`;
        const normEmail = m.email.trim().toLowerCase();
        if (!m.name.trim()) return L(`Please enter Name for ${label}.`, `कृपया ${label} चे नाव भरा.`);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email.trim())) {
          return L(`Please enter a valid Email for ${label}.`, `कृपया ${label} चा वैध ईमेल भरा.`);
        }
        if (seenEmails.has(normEmail)) {
          return L(
            `Please enter a distinct Email for ${label} so each member can accept their team invite.`,
            `कृपया ${label} साठी वेगळा ईमेल भरा जेणेकरून प्रत्येक सदस्य निमंत्रण स्वीकारू शकेल.`
          );
        }
        seenEmails.add(normEmail);
        if (i === 0) {
          const cleanMobile = m.mobile.trim();
          if (!/^\d{10}$/.test(cleanMobile)) {
            return L(
              'Please enter a valid 10-digit Mobile number for Team Lead.',
              'कृपया संघ प्रमुखाचा वैध १०-अंकी मोबाईल क्रमांक भरा.'
            );
          }
          if (!m.org.trim()) {
            return L('Please enter Institution / organisation for Team Lead.', 'कृपया संघ प्रमुखाची संस्था भरा.');
          }
          if (!m.role.trim()) {
            return L('Please enter Course / designation for Team Lead.', 'कृपया संघ प्रमुखाचा अभ्यासक्रम / पदनाम भरा.');
          }
          if (!m.cvt.trim()) {
            return L('Please select Document type for Team Lead.', 'कृपया संघ प्रमुखाच्या कागदपत्राचा प्रकार निवडा.');
          }
          if (!m.cv.trim()) {
            return L('Please upload Previous work document for Team Lead.', 'कृपया संघ प्रमुखाचे मागील कामाचे दस्तऐवज अपलोड करा.');
          }
          if (!m.li.trim()) return L('Please enter LinkedIn profile for Team Lead.', 'कृपया संघ प्रमुखाचा LinkedIn प्रोफाइल भरा.');
          if (!/^https?:\/\/.+\..+/i.test(m.li.trim())) {
            return L('Please enter a valid LinkedIn URL (starting with https://) for Team Lead.', 'कृपया संघ प्रमुखासाठी वैध LinkedIn URL भरा.');
          }
          if (!m.idt.trim()) return L('Please select Government ID type for Team Lead.', 'कृपया संघ प्रमुखाचे शासकीय ओळखपत्र निवडा.');
          if (!m.idf.trim()) {
            return L(
              'Please upload Government ID (PDF, JPG, JPEG, or PNG) for Team Lead.',
              'कृपया संघ प्रमुखाचे शासकीय ओळखपत्र (PDF, JPG, JPEG किंवा PNG) अपलोड करा.'
            );
          }
        } else if (m.li.trim() && !/^https?:\/\/.+\..+/i.test(m.li.trim())) {
          return L(`Please enter a valid LinkedIn URL (starting with https://) for ${label}.`, `कृपया ${label} साठी वैध LinkedIn URL भरा.`);
        }
      }
    } else if (step === 3) {
      if (uploadingField === 'deck' || uploadingField === 'video') {
        return L('Please wait for file upload to finish.', 'कृपया फाइल अपलोड पूर्ण होईपर्यंत थांबा.');
      }
      if (!rDom.trim()) return L('Please select a Domain.', 'कृपया क्षेत्र निवडा.');
      if (!rStage.trim()) return L('Please select Current stage.', 'कृपया सद्य टप्पा निवडा.');
      if (!rTitle.trim()) return L('Please enter Idea title.', 'कृपया कल्पनेचे शीर्षक भरा.');
      if (!rProb.trim()) return L('Please describe the problem you are solving.', 'कृपया समस्या विधान भरा.');
      if (!rSol.trim()) return L('Please describe your proposed solution.', 'कृपया प्रस्तावित उपाय भरा.');
      if (!rDeck.trim()) return L('Please upload your Solution deck (mandatory).', 'कृपया सोल्यूशन डेक अपलोड करा (अनिवार्य).');
      if (!rVideo.trim()) return L('Please upload your Solution video (mandatory).', 'कृपया सोल्यूशन व्हिडिओ अपलोड करा (अनिवार्य).');
      if (rVideoSec > 300) {
        return L('Solution video must be 5 minutes (300 seconds) or less.', 'सोल्यूशन व्हिडिओ ५ मिनिटांपेक्षा (३०० सेकंद) कमी असावा.');
      }
    } else if (step === 4) {
      for (let i = 0; i < qs.length; i += 1) {
        const len = (rAnswers[i] || '').trim().length;
        if (len < 50) {
          return L(`Please enter at least 50 characters for Q${i + 1} (${len}/50).`, `कृपया Q${i + 1} साठी किमान ५० अक्षरे लिहा (${len}/50).`);
        }
      }
    } else if (step === 5) {
      if (!rCitizen) {
        return L('Please confirm citizenship, residency, and genuine ID documents.', 'कृपया नागरिकत्व, निवास आणि कागदपत्रांची खात्री टिक करा.');
      }
      if (hackId === 'biodegradable-packaging' && !rGuideChecked) {
        return L('Please read and confirm the Participant Guide first.', 'कृपया प्रथम सहभागी मार्गदर्शक वाचून पुष्टी करा.');
      }
      if (hackId === 'biodegradable-packaging' && !rRulebookChecked) {
        return L('Please read and mark the Rule Book as read first.', 'कृपया प्रथम नियमपुस्तिका वाचून पूर्ण करा.');
      }
      if (!rInfoChecked) {
        return L('Please confirm the information is correct and agree to be contacted.', 'कृपया माहिती अचूक असल्याची पुष्टी टिक करा.');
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
      if (!/^\d{10}$/.test(mMobile.trim())) return 'Please enter a valid 10-digit Mobile number.';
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
    for (let s = 1; s <= 5; s += 1) {
      const err = validateRegStep(s);
      if (err) {
        setRStep(s);
        setRError(err);
        return;
      }
    }
    const pinVal = rPin.trim();
    if (!rState) {
      setRError(L('Please select a State in Step 1.', 'कृपया टप्पा १ मध्ये राज्य निवडा.'));
      return;
    }

    const num = 1013 + adm.apps.length;
    const prefix = hackId === 'biodegradable-packaging' ? 'LG' : 'RH';
    let ref = `HIV-HK-${prefix}-${num}`;
    let submittedAt = new Date().toISOString();
    const membersForSubmit = rMembers.map((m, i) =>
      i === 0
        ? { ...m, lead: true, email: lockedLeadEmail || m.email.trim() }
        : { ...m, lead: false }
    );
    let initializedMembers = initializeTeamInvites(membersForSubmit, submittedAt);
    let inviteCompletion: 'pending' | 'complete' = isRegistrationComplete({
      hack: hackId,
      cat: rCat,
      members: initializedMembers,
    })
      ? 'complete'
      : 'pending';

    setRSubmitting(true);
    try {
      if (hasApiBackend()) {
        const idemKey =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `reg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const apiRes = await apiFetch<{
          ref: string;
          submitted?: string;
          inviteCompletion?: 'pending' | 'complete';
          members?: TeamMember[];
        }>('/public/registrations', {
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
            dom: rDom,
            prob: rProb.trim(),
            sol: rSol.trim(),
            tech: rTech.trim(),
            prod: rProd,
            prodDet: rProdDet.trim(),
            members: membersForSubmit,
            deck: { name: rDeck, mb: rDeckMb || 0, ...(rDeckPath ? { storagePath: rDeckPath } : {}) },
            video: { name: rVideo, mb: rVideoMb || 0, sec: rVideo ? rVideoSec : 0, ...(rVideoPath ? { storagePath: rVideoPath } : {}) },
            pw: rPw,
            pwFiles: [],
            answers: rAnswers,
            citizen: rCitizen && (hackId !== 'biodegradable-packaging' || (rGuideChecked && rRulebookChecked)) && rInfoChecked,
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
        if (Array.isArray(apiRes.data.members) && apiRes.data.members.length > 0) {
          initializedMembers = apiRes.data.members;
        } else {
          initializedMembers = initializeTeamInvites(membersForSubmit, submittedAt);
        }
        inviteCompletion =
          apiRes.data.inviteCompletion ||
          (isRegistrationComplete({ hack: hackId, cat: rCat, members: initializedMembers }) ? 'complete' : 'pending');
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
        dom: rDom,
        prob: rProb.trim(),
        sol: rSol.trim(),
        tech: rTech.trim(),
        members: initializedMembers,
        deck: { name: rDeck, mb: rDeckMb || 0, ...(rDeckPath ? { storagePath: rDeckPath } : {}) },
        video: { name: rVideo, mb: rVideoMb || 0, sec: rVideo ? rVideoSec : 0, ...(rVideoPath ? { storagePath: rVideoPath } : {}) },
        prod: rProd,
        prodDet: rProdDet.trim(),
        pw: rPw,
        pwFiles: [],
        answers: rAnswers,
        citizen: rCitizen && (hackId !== 'biodegradable-packaging' || (rGuideChecked && rRulebookChecked)) && rInfoChecked,
        mentors: [],
        status: 'submitted',
        inviteCompletion,
        screen: null,
      };

      updateAdm((prev) => ({
        ...prev,
        apps: [newApp, ...prev.apps],
      }));
      logAudit('Team registered', `${ref} · ${newApp.team}`, newApp.members[0]?.name || newApp.team);
      try {
        sessionStorage.removeItem(draftKey);
      } catch {
        // ignore
      }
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
                {hack.st === 'open' ? L('Open for registration', 'नोंदणीसाठी खुले') : L('Opening soon', 'लवकरच सुरू')}
              </span>
              <div style={{ display: 'flex', gap: '.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="dtag">
                  <Ic name={D.ic} size={14} /> {lang === 'mr' ? D.mr.n : D.en.n}
                </span>
              {hackId === 'biodegradable-packaging' && (
  <>
    <Link className="btn btn-line btn-sm" to="/hackathons/biodegradable-packaging/guide">
      <Ic name="shield" size={15} /> {L('Participant guide', 'सहभागी मार्गदर्शिका')}
    </Link>
    <Link className="btn btn-line btn-sm" to="/hackathons/biodegradable-packaging/rulebook">
      <Ic name="file" size={15} /> {L('Rule Book', 'नियमपुस्तिका')}
    </Link>
  </>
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
            {visibleTabs.map((tabItem) => (
              <Link
                key={tabItem.id}
                to={`/hackathons/${hackId}/${tabItem.id}`}
                className={activeTab === tabItem.id ? 'on' : ''}
              >
                <Ic name={tabItem.icon} size={16} /> {L(tabItem.en, tabItem.mr)}
              </Link>
            ))}
          </div>

          {activeTab === 'register' && (
            <div className="form-wrap">
              {/* Left 5-step wizard card */}
              <div className="form-card">
                {!user ? (
                  <InlineAuthCard roleHint="participant" nextPath={`/hackathons/${hackId}/register`} />
                ) : shownApp ? (
                  <HackathonTeamManagePanel
                    app={shownApp}
                    user={user}
                    hasDeclinedInvite={declinedThisApp}
                    onRegisterNewTeam={() => setRegisterNewTeam(true)}
                  />
                ) : (
                  <>
                    {!activeApp && declinedApp && (
                      <div className="adm-banner" style={{ marginBottom: 14 }}>
                        {L(
                          `You declined team "${declinedApp.team}". Register your new team below using your account email as Team Lead.`,
                          `तुम्ही "${declinedApp.team}" संघाचे निमंत्रण नाकारले आहे. खाली तुमचा नवीन संघ नोंदवा.`
                        )}
                      </div>
                    )}
                    <div className="fc-head">
                      <h2>{L('Hackathon registration', 'हॅकेथॉन नोंदणी')}</h2>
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
                    </div>

                    {/* Hexagon Stepper matching screenshot */}
                    <ol className="stepper">
                      {['Hackathon & team', 'Team members', 'Your idea', 'Questions', 'Review & submit'].map((lbl, idx) => (
                        <li
                          key={lbl}
                          className={rStep === idx + 1 ? 'on' : rStep > idx + 1 ? 'done' : ''}
                          onClick={() => goToRegStep(idx + 1)}
                        >
                          {lbl}
                        </li>
                      ))}
                    </ol>

                    {rSubmittedRef ? (() => {
                  const submittedApp = adm.apps.find((a) => a.ref === rSubmittedRef);
                  const invSummary = submittedApp
                    ? getTeamInviteSummary(submittedApp)
                    : getTeamInviteSummary({ members: initializeTeamInvites(rMembers) });
                  const complete = invSummary.status === 'complete';
                  return (
                  <div className="success">
                    <div className="tick"><Ic name="check" size={32} /></div>
                    <h2>
                      {complete
                        ? L('Application Submitted & Complete', 'अर्ज सादर व नोंदणी पूर्ण')
                        : L('Application Submitted — Pending Team Acceptance', 'अर्ज सादर — संघ सहमती प्रलंबित')}
                    </h2>
                    <div className="refid">{rSubmittedRef}</div>
                    <p className="muted">
                      {complete
                        ? L(
                            'Your application is complete and has been recorded in the portal.',
                            'तुमची नोंदणी पूर्ण झाली असून पोर्टलमध्ये नोंदवली गेली आहे.'
                          )
                        : L(
                            `Invites sent to added team members (${invSummary.accepted}/${invSummary.total} confirmed). Each added member must accept the invite from their Participant Dashboard before this registration is marked complete.`,
                            `इतर संघ सदस्यांना निमंत्रण पाठवले आहे (${invSummary.accepted}/${invSummary.total} सहमत). नोंदणी पूर्ण होण्यासाठी प्रत्येक सदस्याने डॅशबोर्डवरून निमंत्रण स्वीकारणे आवश्यक आहे.`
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
                      <Link
                        to={user ? getDashboardPathForRole(user.role) : '/admin/login'}
                        className="btn btn-navy btn-sm"
                      >
                        {user?.role === 'participant'
                          ? L('Open Participant Dashboard', 'सहभागी डॅशबोर्ड पहा')
                          : L('View in Console (Demo)', 'कन्सोलमध्ये पहा')}
                      </Link>
                    </div>
                  </div>
                  );
                })() : (
                  <div>
                    {rStep === 1 && (
                      <div className="fgrid">
                        <div className="fld">
                          <label>{L('Hackathon', 'हॅकेथॉन')} <span className="req">*</span></label>
                          <select
                            value={hackId}
                            onChange={(e) => {
                              setRError('');
                              nav(`/hackathons/${e.target.value}/register`);
                            }}
                          >
                            {visibleHacks.map((h) => (
                              <option key={h.id} value={h.id}>
                                {lang === 'mr' ? h.mr.n : h.en.n}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="fld">
                          <label>{L('Team name', 'संघाचे नाव')} <span className="req">*</span></label>
                          <input value={rTeam} onChange={(e) => setRTeam(e.target.value)} />
                        </div>
                        <div className="fld">
                          <label>{L('Team size (including lead)', 'संघाचा आकार (प्रमुखासह)')} <span className="req">*</span></label>
                          <select
                            value={rMembers.length}
                            onChange={(e) => handleParticipantCountChange(Number(e.target.value))}
                          >
                            {teamSizeOptions.map((n) => (
                              <option key={n} value={n}>{n}</option>
                            ))}
                          </select>
                        </div>
                        <div className="fld">
                          <label>{L('Category', 'गट')} <span className="req">*</span></label>
                          <select value={rCat} onChange={(e) => handleCategoryChange(e.target.value)}>
                            <option>Startup</option>
                            <option>Academic institution / nodal centre</option>
                            <option>Researcher / Scientist</option>
                            <option>Student team</option>
                            <option>MSME</option>
                            <option>Open category</option>
                          </select>
                        </div>
                        <div className="fld">
                          <label>{L('State / Union Territory', 'राज्य / केंद्रशासित प्रदेश')} <span className="req">*</span></label>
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
                          <label>{L('City / Town / Village', 'शहर / गाव')} <span className="req">*</span></label>
                          <input
                            type="text"
                            required
                            value={rCity}
                            placeholder={L('Enter city, town or village', 'शहर किंवा गाव टाका')}
                            onChange={(e) => setRCity(e.target.value)}
                          />
                        </div>
                        <div className="fld">
                          <label>{L('Pincode', 'पिनकोड')} <span className="req">*</span></label>
                          <input
                            maxLength={6}
                            inputMode="numeric"
                            placeholder="400001"
                            value={rPin}
                            onChange={(e) => setRPin(e.target.value.replace(/\D/g, ''))}
                          />
                        </div>
                      </div>
                    )}

                    {rStep === 2 && (
                      <div>
                        <p className="muted">
                          {L(
                            'Fill all required details and government ID proof for the Team Lead. Only Name and Email are mandatory for other team members; each added member must accept their invite from their Participant Dashboard for registration to be marked complete.',
                            'संघ प्रमुखाची सर्व अनिवार्य माहिती व शासकीय ओळखपत्र भरा. इतर सदस्यांसाठी फक्त नाव आणि ईमेल अनिवार्य आहे; नोंदणी पूर्ण होण्यासाठी प्रत्येक जोडलेल्या सदस्याने सहभागी डॅशबोर्डवरून निमंत्रण स्वीकारणे आवश्यक आहे.'
                          )}
                        </p>
                        {rMembers.map((m, idx) => (
                          <div key={idx} className="member">
                            <div className="mh">
                              <Ic name="users" size={16} /> Member #{idx + 1} {m.lead ? '(Team Lead)' : ''}
                            </div>
                            <div className="fgrid">
                              <div className="fld">
                                <label>{idx === 0 ? 'Full name' : 'Name'} <span className="req">*</span></label>
                                <input required value={m.name} onChange={(e) => { const n = [...rMembers]; n[idx] = { ...n[idx], name: e.target.value }; setRMembers(n); }} />
                              </div>
                              <div className="fld">
                                <label>Email <span className="req">*</span></label>
                                <input
                                  type="email"
                                  required
                                  readOnly={idx === 0 && Boolean(lockedLeadEmail)}
                                  className={idx === 0 && lockedLeadEmail ? 'locked-input' : ''}
                                  value={idx === 0 && lockedLeadEmail ? lockedLeadEmail : m.email}
                                  onChange={(e) => {
                                    if (idx === 0 && lockedLeadEmail) return;
                                    const n = [...rMembers];
                                    n[idx] = { ...n[idx], email: e.target.value };
                                    setRMembers(n);
                                  }}
                                />
                                {idx === 0 && lockedLeadEmail && (
                                  <small className="muted">
                                    {L(
                                      'Locked to your registered email address.',
                                      'तुमच्या नोंदणीकृत ईमेल पत्त्यावर लॉक केलेले आहे.'
                                    )}
                                  </small>
                                )}
                              </div>
                              {idx === 0 && (
                                <div className="fld">
                                  <label>Mobile number <span className="req">*</span></label>
                                  <input
                                    type="tel"
                                    inputMode="numeric"
                                    maxLength={10}
                                    pattern="[0-9]{10}"
                                    placeholder="10-digit mobile number"
                                    required
                                    value={m.mobile}
                                    onChange={(e) => {
                                      const n = [...rMembers];
                                      n[idx] = { ...n[idx], mobile: e.target.value.replace(/\D/g, '').slice(0, 10) };
                                      setRMembers(n);
                                    }}
                                  />
                                </div>
                              )}
                              <div className="fld">
                                <label>{idx === 0 ? <>Institution / organisation <span className="req">*</span></> : 'Institution (if different)'}</label>
                                <input required={idx === 0} value={m.org} onChange={(e) => { const n = [...rMembers]; n[idx] = { ...n[idx], org: e.target.value }; setRMembers(n); }} />
                              </div>
                              {idx === 0 && (
                                <div className="fld">
                                  <label>Course / designation <span className="req">*</span></label>
                                  <input required value={m.role} onChange={(e) => { const n = [...rMembers]; n[idx] = { ...n[idx], role: e.target.value }; setRMembers(n); }} />
                                </div>
                              )}
                              <div className="fld">
                                <label>Document type {idx === 0 && <span className="req">*</span>}</label>
                                <select required={idx === 0} value={m.cvt} onChange={(e) => { const n = [...rMembers]; n[idx] = { ...n[idx], cvt: e.target.value }; setRMembers(n); }}>
                                  <option value="">Select document type</option>
                                  {PREV_TYPES.map(([k, en, mr]) => (
                                    <option key={k} value={k}>{lang === 'mr' ? mr : en}</option>
                                  ))}
                                </select>
                              </div>
                              <div className="fld">
                                <label>Previous work document {idx === 0 && <span className="req">*</span>}</label>
                                <div className="file-picker">
                                  <span className="file-btn">Choose file</span>
                                  <span className={`file-name${m.cv ? '' : ' empty'}`}>
                                    {uploadingField === `prev-${idx}`
                                      ? 'Uploading...'
                                      : m.cv
                                        ? displayFileName(m.cv)
                                        : 'No file chosen'}
                                  </span>
                                  <input
                                    type="file"
                                    accept=".pdf,.ppt,.pptx,application/pdf"
                                    onChange={(e) => {
                                      void handleMemberPrevDocUpload(idx, e.target.files?.[0]);
                                    }}
                                  />
                                </div>
                              </div>
                              <div className="fld">
                                <label>LinkedIn profile {idx === 0 && <span className="req">*</span>}</label>
                                <input type="url" required={idx === 0} placeholder="https://linkedin.com/in/..." value={m.li} onChange={(e) => { const n = [...rMembers]; n[idx] = { ...n[idx], li: e.target.value }; setRMembers(n); }} />
                              </div>
                              <div className="fld">
                                <label>Government ID type {idx === 0 && <span className="req">*</span>}</label>
                                <select required={idx === 0} value={m.idt} onChange={(e) => { const n = [...rMembers]; n[idx] = { ...n[idx], idt: e.target.value }; setRMembers(n); }}>
                                  {idx > 0 && <option value="">Select ID type</option>}
                                  {ID_TYPES.map(([k, en, mr]) => <option key={k} value={k}>{lang === 'mr' ? mr : en}</option>)}
                                </select>
                              </div>
                              <div className="fld">
                                <label>Government ID (PDF, JPG, JPEG, PNG ≤ 10 MB) {idx === 0 && <span className="req">*</span>}</label>
                                <div className="file-picker">
                                  <span className="file-btn">Choose file</span>
                                  <span className={`file-name${m.idf ? '' : ' empty'}`}>
                                    {uploadingField === `id-${idx}`
                                      ? 'Uploading...'
                                      : m.idf
                                        ? displayFileName(m.idf)
                                        : 'No file chosen'}
                                  </span>
                                  <input
                                    type="file"
                                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                                    onChange={(e) => {
                                      void handleMemberIdUpload(idx, e.target.files?.[0]);
                                    }}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}

                        <div style={{ marginTop: 18 }}>
                          <div className="sub-h" style={{ marginBottom: 8 }}>
                            <Ic name="file" size={16} /> Previous work (optional)
                          </div>
                          {rPw.map((pw, pi) => (
                            <div key={pi} className="member" style={{ marginBottom: 10 }}>
                              <div className="mh">
                                Previous work #{pi + 1}
                                <button
                                  type="button"
                                  className="linkbtn"
                                  style={{ marginLeft: 'auto' }}
                                  onClick={() => setRPw(rPw.filter((_, j) => j !== pi))}
                                >
                                  Remove
                                </button>
                              </div>
                              <div className="fgrid">
                                <div className="fld">
                                  <label>Title</label>
                                  <input value={pw.title} onChange={(e) => { const n = [...rPw]; n[pi] = { ...n[pi], title: e.target.value }; setRPw(n); }} />
                                </div>
                                <div className="fld">
                                  <label>Type</label>
                                  <select value={pw.type} onChange={(e) => { const n = [...rPw]; n[pi] = { ...n[pi], type: e.target.value }; setRPw(n); }}>
                                    {PW_TYPES.map(([k, en, mr]) => <option key={k} value={k}>{lang === 'mr' ? mr : en}</option>)}
                                  </select>
                                </div>
                                <div className="fld">
                                  <label>Year</label>
                                  <input value={pw.year} placeholder="2025" onChange={(e) => { const n = [...rPw]; n[pi] = { ...n[pi], year: e.target.value }; setRPw(n); }} />
                                </div>
                                <div className="fld">
                                  <label>Link</label>
                                  <input type="url" placeholder="https://..." value={pw.link} onChange={(e) => { const n = [...rPw]; n[pi] = { ...n[pi], link: e.target.value }; setRPw(n); }} />
                                </div>
                              </div>
                            </div>
                          ))}
                          <button
                            type="button"
                            className="btn btn-line btn-sm"
                            onClick={() => setRPw([...rPw, { title: '', type: 'project', year: '', link: '' }])}
                          >
                            + Add previous work
                          </button>
                        </div>
                      </div>
                    )}

                    {rStep === 3 && (
                      <div>
                        <div className="fgrid">
                          <div className="fld">
                            <label>{L('Domain', 'क्षेत्र')} <span className="req">*</span></label>
                            <select value={rDom} onChange={(e) => setRDom(e.target.value)}>
                              {Object.values(DOM).map((d) => (
                                <option key={d.en.n} value={d.en.n}>
                                  {lang === 'mr' ? d.mr.n : d.en.n}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="fld">
                            <label>{L('Current stage', 'सद्य टप्पा')} <span className="req">*</span></label>
                            <select value={rStage} onChange={(e) => setRStage(e.target.value)}>
                              <option>Idea</option>
                              <option>Proof of concept</option>
                              <option>Working prototype</option>
                              <option>Validated lab prototype</option>
                              <option>Pilot-ready</option>
                            </select>
                          </div>
                          <div className="fld full">
                            <label>{L('Idea title', 'कल्पनेचे शीर्षक')} <span className="req">*</span></label>
                            <input value={rTitle} onChange={(e) => setRTitle(e.target.value)} />
                          </div>
                          <div className="fld full">
                            <label>{L('Problem you are solving', 'तुम्ही सोडवत असलेली समस्या')} <span className="req">*</span></label>
                            <textarea rows={4} maxLength={600} value={rProb} onChange={(e) => setRProb(e.target.value)} />
                            <div className="char-count">{rProb.length} / 600</div>
                          </div>
                          <div className="fld full">
                            <label>{L('Proposed solution', 'प्रस्तावित उपाय')} <span className="req">*</span></label>
                            <textarea rows={4} maxLength={800} value={rSol} onChange={(e) => setRSol(e.target.value)} />
                            <div className="char-count">{rSol.length} / 800</div>
                          </div>
                          <div className="fld full">
                            <label>{L('Technology / approach', 'तंत्रज्ञान / पद्धत')}</label>
                            <input value={rTech} onChange={(e) => setRTech(e.target.value)} />
                          </div>
                          <div className="fld full">
                            <label>{L('Do you need production support?', 'तुम्हाला उत्पादन सहाय्याची गरज आहे का?')} <span className="req">*</span></label>
                            <div className="yn-row" role="group" aria-label="Production support">
                              {(['Yes', 'No'] as const).map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  className={`yn-btn${rProd === opt ? ' on' : ''}`}
                                  onClick={() => setRProd(opt)}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                            <small>
                              {L(
                                'For example, help to make a pilot batch, moulds or tooling, machine trials, or scale-up with a manufacturing partner.',
                                'उदा. पायलट बॅच बनवणे, साचे किंवा टूलिंग, मशीन चाचण्या किंवा उत्पादकासह विस्तार करण्यासाठी मदत.'
                              )}
                            </small>
                          </div>
                          {rProd === 'Yes' && (
                            <div className="fld full">
                              <label>{L('Production support details', 'उत्पादन सहाय्याचा तपशील')}</label>
                              <textarea rows={2} value={rProdDet} onChange={(e) => setRProdDet(e.target.value)} />
                            </div>
                          )}
                        </div>

                        <div className="upload-sec-hd">
                          <Ic name="file" size={18} />
                          <span>{L('Solution deck and solution video (both mandatory)', 'सोल्यूशन डेक आणि सोल्यूशन व्हिडिओ (दोन्ही अनिवार्य)')}</span>
                        </div>
                        <p className="upload-sec-sub">
                          <Ic name="info" size={15} />
                          <span>{L('Hover over a box below (or tap "Guidelines") to see what to include.', 'काय समाविष्ट करावे हे पाहण्यासाठी खालील बॉक्सवर हॉवर करा (किंवा "Guidelines" वर क्लिक करा).')}</span>
                        </p>

                        <div className="upload-grid">
                          <div
                            className="upload-card"
                            onMouseEnter={() => setRDeckGuideOpen(true)}
                            onMouseLeave={() => setRDeckGuideOpen(false)}
                          >
                            <div className="upload-card-hd">
                              <label>Solution deck <span className="req">*</span></label>
                              <button
                                type="button"
                                className="guide-pill"
                                onClick={() => setRDeckGuideOpen((v) => !v)}
                              >
                                <Ic name="info" size={14} /> Guidelines
                              </button>
                            </div>
                            <div className="file-picker">
                              <span className="file-btn">Choose file</span>
                              <span className={`file-name${rDeck ? '' : ' empty'}`}>
                                {uploadingField === 'deck' ? 'Uploading...' : rDeck || 'No file chosen'}
                              </span>
                              <input
                                type="file"
                                accept=".pdf,.ppt,.pptx,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                                onChange={(e) => {
                                  void handleDeckUpload(e.target.files?.[0]);
                                }}
                              />
                            </div>
                            <small className="muted">PPT / PPTX (PDF export also accepted) · up to 20 MB</small>
                            {rDeckGuideOpen && (
                              <div className="guide-tip">
                                <strong>Include in your deck:</strong>
                                <ul>
                                  <li>Problem &amp; why current options fail</li>
                                  <li>Bio-based material, formulation &amp; lab evidence</li>
                                  <li>Cost, manufacturing fit &amp; team plan</li>
                                </ul>
                              </div>
                            )}
                          </div>

                          <div
                            className="upload-card"
                            onMouseEnter={() => setRVideoGuideOpen(true)}
                            onMouseLeave={() => setRVideoGuideOpen(false)}
                          >
                            <div className="upload-card-hd">
                              <label>Solution video (up to 5 minutes) <span className="req">*</span></label>
                              <button
                                type="button"
                                className="guide-pill"
                                onClick={() => setRVideoGuideOpen((v) => !v)}
                              >
                                <Ic name="info" size={14} /> Guidelines
                              </button>
                            </div>
                            <div className="file-picker">
                              <span className="file-btn">Choose file</span>
                              <span className={`file-name${rVideo ? '' : ' empty'}`}>
                                {uploadingField === 'video' ? 'Uploading...' : rVideo || 'No file chosen'}
                              </span>
                              <input
                                type="file"
                                accept="video/mp4,video/quicktime,video/webm,video/*"
                                onChange={(e) => {
                                  void handleVideoUpload(e.target.files?.[0]);
                                }}
                              />
                            </div>
                            {rVideo && rVideoSec > 0 && (
                              <div className="vid-ok">Video length {fmtDur(rVideoSec)} ✓</div>
                            )}
                            <small className="muted">MP4, MOV or WebM · up to 5 minutes · up to 50 MB</small>
                            {rVideoGuideOpen && (
                              <div className="guide-tip">
                                <strong>Include in your video:</strong>
                                <ul>
                                  <li>1–5 min team &amp; solution walkthrough</li>
                                  <li>Prototype / sample demo or test clip</li>
                                  <li>Clear voiceover in English or Marathi</li>
                                </ul>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {rStep === 4 && (
                      <div className="fgrid">
                        {qs.map(([enQ, mrQ], qi) => {
                          const val = rAnswers[qi] || '';
                          const len = val.trim().length;
                          return (
                            <div key={enQ} className="fld full q-fld">
                              <div className="q-lbl">
                                <span className="q-badge">Q{qi + 1}</span>
                                <span>
                                  {lang === 'mr' ? mrQ : enQ} <span className="req">*</span>
                                </span>
                              </div>
                              <textarea
                                rows={3}
                                maxLength={1000}
                                required
                                value={val}
                                onChange={(e) => {
                                  const next = [...rAnswers];
                                  next[qi] = e.target.value;
                                  setRAnswers(next);
                                }}
                              />
                              <div className={`char-count${len >= 50 ? ' ok' : ''}`}>
                                {val.length} / 1000 · minimum 50
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {rStep === 5 && (
                      <div>
                        <div className="rv-intro">
                          <Ic name="eye" size={16} />
                          <span>{L('Please check your details before submitting.', 'सादर करण्यापूर्वी कृपया तुमचा तपशील तपासा.')}</span>
                        </div>

                        <div className="rv-wrap">
                          <div className="rv">
                            <div className="rv-h">
                              <strong>1. Hackathon &amp; team</strong>
                              <button type="button" className="linkbtn" onClick={() => goToRegStep(1)}>Edit</button>
                            </div>
                            <dl>
                              <div><dt>Hackathon</dt><dd>{ht.n}</dd></div>
                              <div><dt>Team name</dt><dd>{rTeam || '—'}</dd></div>
                              <div><dt>Team size (including lead)</dt><dd>{rMembers.length}</dd></div>
                              <div><dt>Category</dt><dd>{rCat || '—'}</dd></div>
                              <div><dt>State / Union Territory</dt><dd>{rState || '—'}</dd></div>
                              <div><dt>District</dt><dd>{rDist || '—'}</dd></div>
                              <div><dt>City / Town / Village</dt><dd>{rCity.trim() || '—'}</dd></div>
                              <div><dt>Pincode</dt><dd>{rPin || '—'}</dd></div>
                            </dl>
                          </div>

                          <div className="rv">
                            <div className="rv-h">
                              <strong>2. Team members</strong>
                              <button type="button" className="linkbtn" onClick={() => goToRegStep(2)}>Edit</button>
                            </div>
                            <dl>
                              {rMembers.map((m, idx) => {
                                const idLabel = ID_TYPES.find(([k]) => k === m.idt)?.[1] || m.idt || '—';
                                const docTypeLabel = PREV_TYPES.find(([k]) => k === m.cvt)?.[1] || m.cvt || '—';
                                if (idx === 0) {
                                  return (
                                    <div key={idx} style={{ display: 'contents' }}>
                                      <div><dt>Full name</dt><dd>{m.name || '—'}</dd></div>
                                      <div><dt>Email</dt><dd>{m.email || '—'}</dd></div>
                                      <div><dt>Mobile number</dt><dd>{m.mobile || '—'}</dd></div>
                                      <div><dt>Institution / organisation</dt><dd>{m.org || '—'}</dd></div>
                                      <div><dt>Course / designation</dt><dd>{m.role || '—'}</dd></div>
                                      <div><dt>Team lead · Document type</dt><dd>{docTypeLabel}</dd></div>
                                      <div><dt>Team lead · Previous work document</dt><dd>{m.cv ? displayFileName(m.cv) : '—'}</dd></div>
                                      <div><dt>Team lead · LinkedIn profile</dt><dd>{m.li || '—'}</dd></div>
                                      <div><dt>Team lead · Government ID type</dt><dd>{idLabel}</dd></div>
                                      <div><dt>Team lead · Government ID</dt><dd>{m.idf ? displayFileName(m.idf) : '—'}</dd></div>
                                    </div>
                                  );
                                }
                                return (
                                  <div key={idx} style={{ display: 'contents' }}>
                                    <div><dt>Member {idx + 1} · Name</dt><dd>{m.name || '—'}</dd></div>
                                    <div><dt>Member {idx + 1} · Email</dt><dd>{m.email || '—'}</dd></div>
                                    <div><dt>Member {idx + 1} · Institution (if different)</dt><dd>{m.org || '—'}</dd></div>
                                    <div><dt>Member {idx + 1} · Document type</dt><dd>{docTypeLabel}</dd></div>
                                    <div><dt>Member {idx + 1} · Previous work document</dt><dd>{m.cv ? displayFileName(m.cv) : '—'}</dd></div>
                                    <div><dt>Member {idx + 1} · LinkedIn profile</dt><dd>{m.li || '—'}</dd></div>
                                    <div><dt>Member {idx + 1} · Government ID type</dt><dd>{idLabel}</dd></div>
                                    <div><dt>Member {idx + 1} · Government ID</dt><dd>{m.idf ? displayFileName(m.idf) : '—'}</dd></div>
                                  </div>
                                );
                              })}
                              {(rPw.length > 0 ? rPw : [{ title: '', type: '', year: '', link: '' }]).map((pw, pi) => {
                                const pwType = PW_TYPES.find(([k]) => k === pw.type)?.[1] || pw.type || '—';
                                return (
                                  <div key={`pw-${pi}`} style={{ display: 'contents' }}>
                                    <div><dt>Previous work {pi + 1} · Title</dt><dd>{pw.title || '—'}</dd></div>
                                    <div><dt>Previous work {pi + 1} · Type</dt><dd>{pwType}</dd></div>
                                    <div><dt>Previous work {pi + 1} · Year</dt><dd>{pw.year || '—'}</dd></div>
                                    <div><dt>Previous work {pi + 1} · Link</dt><dd>{pw.link || '—'}</dd></div>
                                  </div>
                                );
                              })}
                            </dl>
                          </div>

                          <div className="rv">
                            <div className="rv-h">
                              <strong>3. Your idea</strong>
                              <button type="button" className="linkbtn" onClick={() => goToRegStep(3)}>Edit</button>
                            </div>
                            <dl>
                              <div><dt>Domain</dt><dd>{rDom || '—'}</dd></div>
                              <div><dt>Current stage</dt><dd>{rStage || '—'}</dd></div>
                              <div><dt>Idea title</dt><dd>{rTitle || '—'}</dd></div>
                              <div><dt>Problem you are solving</dt><dd>{rProb || '—'}</dd></div>
                              <div><dt>Proposed solution</dt><dd>{rSol || '—'}</dd></div>
                              <div><dt>Technology / approach</dt><dd>{rTech || '—'}</dd></div>
                              <div><dt>Production support needed</dt><dd>{rProd || '—'}</dd></div>
                              <div><dt>Solution deck</dt><dd>{rDeck || '—'}</dd></div>
                              <div><dt>Solution video</dt><dd>{rVideo || '—'}</dd></div>
                            </dl>
                          </div>

                          <div className="rv">
                            <div className="rv-h">
                              <strong>4. Questions</strong>
                              <button type="button" className="linkbtn" onClick={() => goToRegStep(4)}>Edit</button>
                            </div>
                            <dl>
                              {qs.map(([enQ, mrQ], qi) => (
                                <div key={enQ}>
                                  <dt>Q{qi + 1} · {lang === 'mr' ? mrQ : enQ}</dt>
                                  <dd>{rAnswers[qi] || '—'}</dd>
                                </div>
                              ))}
                            </dl>
                          </div>
                        </div>

                        <div className="decl-list">
                          <label className="chk">
                            <input
                              type="checkbox"
                              checked={rCitizen}
                              onChange={(e) => setRCitizen(e.target.checked)}
                            />
                            <span>
                              I confirm that every team member is a citizen of India and a resident of Maharashtra, and that the ID documents uploaded are genuine. <span className="req">*</span>
                            </span>
                          </label>

                          {hackId === 'biodegradable-packaging' && (
                            <div>
                              <label className="chk">
                                <input
                                  type="checkbox"
                                  disabled={!guideAck}
                                  checked={guideAck ? rGuideChecked : false}
                                  onChange={(e) => setRGuideChecked(e.target.checked)}
                                />
                                <span>
                                  I have read and understood the{' '}
                                  <Link
                                    to="/hackathons/biodegradable-packaging/guide?from=review"
                                    onClick={(e) => e.stopPropagation()}
                                    style={{ textDecoration: 'underline', fontWeight: 600 }}
                                  >
                                    Participant Guide
                                  </Link>{' '}
                                  (version of 3 November 2026). <span className="req">*</span>
                                </span>
                              </label>
                              {!guideAck && (
                                <div className="decl-hint">
                                  <Ic name="info" size={15} />
                                  <span>
                                    Please open the{' '}
                                    <Link to="/hackathons/biodegradable-packaging/guide?from=review">
                                      Participant Guide
                                    </Link>
                                    , tick the confirmation at the bottom, and click &ldquo;Proceed to Team Registration&rdquo; to enable this checkbox.
                                  </span>
                                </div>
                              )}
                            </div>
                          )}

                          {hackId === 'biodegradable-packaging' && (
                            <div>
                              <label className="chk">
                                <input
                                  type="checkbox"
                                  disabled={!rulebookAck}
                                  checked={rulebookAck ? rRulebookChecked : false}
                                  onChange={(e) => setRRulebookChecked(e.target.checked)}
                                />
                                <span>
                                  I have read and understood the{' '}
                                  <Link
                                    to="/hackathons/biodegradable-packaging/rulebook?from=review"
                                    onClick={(e) => e.stopPropagation()}
                                    style={{ textDecoration: 'underline', fontWeight: 600 }}
                                  >
                                    Rule Book
                                  </Link>{' '}
                                  <span className="req">*</span>
                                </span>
                              </label>
                              {!rulebookAck && (
                                <div className="decl-hint">
                                  <Ic name="info" size={15} />
                                  <span>
                                    Please open the{' '}
                                    <Link to="/hackathons/biodegradable-packaging/rulebook?from=review">
                                      Rule Book
                                    </Link>
                                    , scroll to the bottom, and click &ldquo;Mark as Read&rdquo; to enable this checkbox.
                                  </span>
                                </div>
                              )}
                            </div>
                          )}

                          <label className="chk">
                            <input
                              type="checkbox"
                              checked={rInfoChecked}
                              onChange={(e) => setRInfoChecked(e.target.checked)}
                            />
                            <span>
                              I confirm the information is correct and agree to be contacted about this request. <span className="req">*</span>
                            </span>
                          </label>
                        </div>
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
                    <li><Ic name="check" size={16} /><span>Teams of {minM} to {maxM} members (1 to {maxM} for Open category)</span></li>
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
                <InlineAuthCard roleHint="mentor" nextPath={`/hackathons/${hackId}/mentor`} />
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
                      <div className="fld"><label>Mobile <span className="req">*</span></label><input type="tel" inputMode="numeric" maxLength={10} pattern="[0-9]{10}" placeholder="10-digit mobile number" required value={mMobile} onChange={(e) => setMMobile(e.target.value.replace(/\D/g, '').slice(0, 10))} /></div>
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