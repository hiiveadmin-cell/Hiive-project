import { HACKS, type AdminUser } from '@hiive/shared';

export type HackathonTabMode = 'overview' | 'register' | 'mentor' | 'results';

export interface HackathonTabMeta {
  id: 'register' | 'mentor' | 'results';
  icon: string;
  en: string;
  mr: string;
}

const ALL_HACKATHON_TABS: HackathonTabMeta[] = [
  { id: 'register', icon: 'file', en: 'Participant Registration', mr: 'सहभागी नोंदणी' },
  { id: 'mentor', icon: 'users', en: 'Mentor Registration', mr: 'मार्गदर्शक नोंदणी' },
  { id: 'results', icon: 'trophy', en: 'Results', mr: 'निकाल' },
];

export function isMentorTabVisible(user: AdminUser | null | undefined): boolean {
  return user?.role !== 'participant';
}

export function getVisibleHackathonTabs(user: AdminUser | null | undefined): HackathonTabMeta[] {
  return isMentorTabVisible(user)
    ? ALL_HACKATHON_TABS
    : ALL_HACKATHON_TABS.filter((tab) => tab.id !== 'mentor');
}

export function resolveHackathonSelection(id: string | undefined) {
  const defaultVisible = HACKS.filter((h) => h.id === 'biodegradable-packaging');
  const hackId = id && HACKS.some((h) => h.id === id) ? id : defaultVisible[0].id;
  const hack = HACKS.find((h) => h.id === hackId) || defaultVisible[0];
  const visibleHacks = defaultVisible.some((h) => h.id === hack.id)
    ? defaultVisible
    : [hack, ...defaultVisible];
  return { hackId, hack, visibleHacks };
}

export function resolveHackathonActiveTab(
  defaultTab: HackathonTabMode | undefined,
  paramTab: string | undefined,
  user: AdminUser | null | undefined
): HackathonTabMode {
  if (defaultTab) {
    if (defaultTab === 'mentor' && !isMentorTabVisible(user)) return 'register';
    return defaultTab;
  }
  if (paramTab === 'results' || paramTab === 'register') {
    return paramTab;
  }
  if (paramTab === 'mentor' && isMentorTabVisible(user)) {
    return 'mentor';
  }
  return 'register';
}
