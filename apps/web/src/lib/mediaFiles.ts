import { apiFetch, hasApiBackend } from './api';

export function resolveDisplayFileName(raw?: string): string {
  if (!raw) return '';
  const base = raw.split('/').pop() || raw;
  return base.replace(/^\d+-[a-z0-9]+-/, '').replace(/_/g, ' ');
}

export function getFileExtension(name?: string): string {
  if (!name) return '';
  const clean = name.split('?')[0].split('/').pop() || '';
  const idx = clean.lastIndexOf('.');
  return idx > 0 ? clean.slice(idx + 1).toUpperCase() : '';
}

export async function fetchSignedMediaUrl(
  storagePath: string,
  bucket?: 'submissions' | 'mentor' | 'jury'
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const cleanPath = storagePath.trim();
  if (!cleanPath) {
    return { ok: false, error: 'No stored file reference is available for this item.' };
  }

  if (
    cleanPath.startsWith('http://') ||
    cleanPath.startsWith('https://') ||
    cleanPath.startsWith('/')
  ) {
    return { ok: true, url: cleanPath };
  }

  if (!hasApiBackend()) {
    return {
      ok: false,
      error: 'Files open from secure storage once the portal is connected to its back end.',
    };
  }

  const resolvedBucket =
    bucket ||
    (cleanPath.startsWith('mentors/')
      ? 'mentor'
      : cleanPath.startsWith('jury/')
        ? 'jury'
        : 'submissions');
  const res = await apiFetch<{ signedUrl: string }>(
    `/admin/files/signed-url?bucket=${encodeURIComponent(resolvedBucket)}&path=${encodeURIComponent(cleanPath)}`
  );

  if (!res.ok || !res.data.signedUrl) {
    return { ok: false, error: res.ok ? 'File URL unavailable' : res.error };
  }

  return { ok: true, url: res.data.signedUrl };
}

export async function openStoredMediaFile(
  storagePath: string,
  bucket?: 'submissions' | 'mentor' | 'jury'
): Promise<{ ok: true } | { ok: false; error: string }> {
  const cleanPath = storagePath.trim();
  if (!cleanPath) {
    return { ok: false, error: 'No stored file reference is available for this item.' };
  }

  if (
    cleanPath.startsWith('http://') ||
    cleanPath.startsWith('https://') ||
    cleanPath.startsWith('/')
  ) {
    window.open(cleanPath, '_blank', 'noopener,noreferrer');
    return { ok: true };
  }

  if (!hasApiBackend()) {
    return {
      ok: false,
      error: 'File preview requires the backend API and Supabase Storage to be connected.',
    };
  }

  const resolvedBucket =
    bucket ||
    (cleanPath.startsWith('mentors/')
      ? 'mentor'
      : cleanPath.startsWith('jury/')
        ? 'jury'
        : 'submissions');
  const pendingTab = window.open('', '_blank');
  const res = await apiFetch<{ signedUrl: string }>(
    `/admin/files/signed-url?bucket=${encodeURIComponent(resolvedBucket)}&path=${encodeURIComponent(cleanPath)}`
  );

  if (!res.ok || !res.data.signedUrl) {
    pendingTab?.close();
    return { ok: false, error: res.ok ? 'File URL unavailable' : res.error };
  }

  if (pendingTab) {
    pendingTab.opener = null;
    pendingTab.location.href = res.data.signedUrl;
  } else {
    window.open(res.data.signedUrl, '_blank', 'noopener,noreferrer');
  }
  return { ok: true };
}
