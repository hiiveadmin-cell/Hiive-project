import { apiFetch, hasApiBackend } from './api';

export type StorageBucket = 'submissions' | 'mentor' | 'jury';

export interface UploadTraceContext {
  bucket?: StorageBucket;
  entityType?: 'application' | 'mentor' | 'jury';
  entityRef?: string;
  ownerId?: string;
  ownerEmail?: string;
  ownerLabel?: string;
  memberIndex?: number;
  field?: string;
}

export interface UploadedScopedFileMeta {
  name: string;
  mb: number;
  bucket: StorageBucket;
  storagePath: string;
}

function slugifyTrace(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
}

export function buildTraceableStoragePath(
  file: File,
  folder: string,
  context: UploadTraceContext = {}
): { bucket: StorageBucket; path: string } {
  const bucket: StorageBucket =
    context.bucket ||
    (context.entityType === 'mentor'
      ? 'mentor'
      : context.entityType === 'jury'
        ? 'jury'
        : 'submissions');
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_') || 'upload.bin';
  const uniqueStamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const fieldSlug = slugifyTrace(context.field || '');

  if (bucket === 'mentor' || bucket === 'jury') {
    const refSlug = slugifyTrace(context.entityRef || '');
    const idSlug = slugifyTrace(context.ownerId || '');
    const nameSlug = slugifyTrace(
      context.ownerEmail ? context.ownerEmail.split('@')[0] : context.ownerLabel || ''
    );
    const ownerParts = Array.from(new Set([refSlug, idSlug, nameSlug].filter(Boolean)));
    const ownerKey =
      ownerParts.join('_') || (bucket === 'jury' ? 'unassigned-jury' : 'unassigned-mentor');
    const prefix = fieldSlug ? `${fieldSlug}-` : '';
    const folderPrefix = bucket === 'jury' ? 'jury' : 'mentors';
    return {
      bucket,
      path: `${folderPrefix}/${ownerKey}/${folder}/${prefix}${uniqueStamp}-${safeName}`,
    };
  }

  const refSlug = slugifyTrace(context.entityRef || 'draft');
  const ownerSlug = slugifyTrace(context.ownerId || '');
  const ownerKey = Array.from(new Set([refSlug, ownerSlug].filter(Boolean))).join('_') || 'draft';
  const labelSlug = slugifyTrace(context.ownerLabel || '');
  const memberTag = context.memberIndex
    ? `member-${context.memberIndex}${labelSlug ? `-${labelSlug}` : ''}`
    : labelSlug;
  const prefix = memberTag ? `${memberTag}-` : fieldSlug ? `${fieldSlug}-` : '';

  return {
    bucket,
    path: `applications/${ownerKey}/${folder}/${prefix}${uniqueStamp}-${safeName}`,
  };
}

export async function uploadScopedFile(
  file: File,
  folder: string,
  context: UploadTraceContext = {}
): Promise<UploadedScopedFileMeta> {
  const { bucket, path } = buildTraceableStoragePath(file, folder, context);
  const mb = Number((file.size / (1024 * 1024)).toFixed(2));
  const mimeType = file.type || 'application/octet-stream';
  const entityType = context.entityType || (bucket === 'mentor' ? 'mentor' : 'application');

  const trace = {
    entityType,
    entityRef: context.entityRef || context.ownerId || '',
    ownerId: context.ownerId || '',
    ownerEmail: context.ownerEmail || '',
    ownerLabel: context.ownerLabel || '',
    fieldName: context.field || folder,
    fileName: file.name,
    sizeMb: mb,
    mimeType,
  };

  if (!hasApiBackend()) {
    return { name: file.name, mb, bucket, storagePath: path };
  }

  const res = await apiFetch<{
    demo: boolean;
    bucket?: StorageBucket;
    signedUrl: string | null;
    path: string;
  }>('/public/uploads/signed-url', {
    method: 'POST',
    body: JSON.stringify({ bucket, path, trace }),
  });

  if (!res.ok) {
    throw new Error(res.error || 'Could not prepare file upload');
  }

  const targetPath = res.data.path || path;
  const targetBucket = res.data.bucket || bucket;

  if (res.data.signedUrl) {
    const putRes = await fetch(res.data.signedUrl, {
      method: 'PUT',
      headers: { 'Content-Type': mimeType },
      body: file,
    });
    if (!putRes.ok) {
      await apiFetch('/public/uploads/complete', {
        method: 'POST',
        body: JSON.stringify({
          bucket: targetBucket,
          path: targetPath,
          status: 'failed',
          error: `Upload failed (${putRes.status})`,
          trace,
        }),
      });
      throw new Error(`Upload failed (${putRes.status})`);
    }
  }

  await apiFetch('/public/uploads/complete', {
    method: 'POST',
    body: JSON.stringify({
      bucket: targetBucket,
      path: targetPath,
      status: 'uploaded',
      trace,
    }),
  });

  return {
    name: file.name,
    mb,
    bucket: targetBucket,
    storagePath: targetPath,
  };
}
