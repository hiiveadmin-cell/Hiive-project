import { getSupabaseAdmin } from '../config/supabase.js';
import { dataStore } from './dataStore.js';

export type StorageBucket = 'submissions' | 'mentor' | 'jury';
export type UploadLogStatus = 'signed_url_issued' | 'uploaded' | 'failed' | 'viewed';

export interface UploadTracePayload {
  entityType?: 'application' | 'mentor' | 'jury';
  entityRef?: string;
  ownerId?: string;
  ownerEmail?: string;
  ownerLabel?: string;
  fieldName?: string;
  fileName?: string;
  sizeMb?: number;
  mimeType?: string;
}

export interface UploadLogEntry {
  id: string;
  at: string;
  actorId: string;
  actorEmail: string;
  bucket: StorageBucket;
  storagePath: string;
  fileName: string;
  sizeMb: number;
  mimeType: string;
  entityType: 'application' | 'mentor' | 'jury';
  entityRef: string;
  fieldName: string;
  status: UploadLogStatus;
  errorMessage?: string;
}

const ALLOWED_BUCKETS = new Set<StorageBucket>(['submissions', 'mentor', 'jury']);
const ensuredBuckets = new Set<StorageBucket>();
const uploadLogs: UploadLogEntry[] = [];

export function resolveBucketAndPath(
  rawPath: string,
  requestedBucket?: string
): { ok: true; bucket: StorageBucket; path: string } | { ok: false; error: string } {
  const path = rawPath.trim();
  if (!path || path.length > 360 || path.includes('..') || path.startsWith('/')) {
    return { ok: false, error: 'Valid storage path is required' };
  }

  let bucket: StorageBucket;
  if (requestedBucket) {
    if (!ALLOWED_BUCKETS.has(requestedBucket as StorageBucket)) {
      return { ok: false, error: 'Invalid storage bucket' };
    }
    bucket = requestedBucket as StorageBucket;
  } else if (path.startsWith('mentors/')) {
    bucket = 'mentor';
  } else if (path.startsWith('jury/')) {
    bucket = 'jury';
  } else {
    bucket = 'submissions';
  }

  if (bucket === 'mentor' && !path.startsWith('mentors/')) {
    return { ok: false, error: 'Mentor files must use a mentors/{owner}/... path' };
  }
  if (bucket === 'jury' && !path.startsWith('jury/')) {
    return { ok: false, error: 'Jury files must use a jury/{owner}/... path' };
  }
  if (bucket === 'submissions' && !path.startsWith('applications/')) {
    return { ok: false, error: 'Submission files must use an applications/{owner}/... path' };
  }

  return { ok: true, bucket, path };
}

export async function ensureStorageBucket(bucket: StorageBucket): Promise<void> {
  if (ensuredBuckets.has(bucket)) return;
  const sb = getSupabaseAdmin();
  if (!sb) return;

  try {
    const { data } = await sb.storage.getBucket(bucket);
    if (!data) {
      const { error } = await sb.storage.createBucket(bucket, { public: false });
      if (error && !String(error.message || '').toLowerCase().includes('already exists')) {
        console.error(`[uploadService] Failed to create bucket "${bucket}":`, error.message);
        return;
      }
    }
    ensuredBuckets.add(bucket);
  } catch (err) {
    console.error(`[uploadService] Bucket check failed for "${bucket}":`, err);
  }
}

export async function recordUploadLog(params: {
  actorId: string;
  actorEmail?: string;
  bucket: StorageBucket;
  storagePath: string;
  status: UploadLogStatus;
  trace?: UploadTracePayload;
  errorMessage?: string;
}): Promise<UploadLogEntry> {
  const fileName =
    params.trace?.fileName || params.storagePath.split('/').pop() || params.storagePath;
  const entityType: 'application' | 'mentor' | 'jury' =
    params.trace?.entityType ||
    (params.bucket === 'mentor' ? 'mentor' : params.bucket === 'jury' ? 'jury' : 'application');
  const entityRef = String(params.trace?.entityRef || params.trace?.ownerId || '').trim();
  const fieldName = String(params.trace?.fieldName || '').trim();
  const actorEmail = String(params.actorEmail || params.trace?.ownerEmail || '').trim();

  const entry: UploadLogEntry = {
    id: `upl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    at: new Date().toISOString(),
    actorId: params.actorId || actorEmail || 'public',
    actorEmail,
    bucket: params.bucket,
    storagePath: params.storagePath,
    fileName,
    sizeMb: Number(params.trace?.sizeMb || 0),
    mimeType: String(params.trace?.mimeType || ''),
    entityType,
    entityRef,
    fieldName,
    status: params.status,
    ...(params.errorMessage ? { errorMessage: params.errorMessage } : {}),
  };

  uploadLogs.unshift(entry);
  if (uploadLogs.length > 5000) uploadLogs.length = 5000;

  const actionLabel =
    params.status === 'uploaded'
      ? 'File uploaded'
      : params.status === 'failed'
        ? 'File upload failed'
        : params.status === 'viewed'
          ? 'File accessed'
          : 'Upload URL issued';

  const details = [
    `${params.bucket}:${params.storagePath}`,
    fieldName ? `field=${fieldName}` : '',
    entityRef ? `ref=${entityRef}` : '',
    params.errorMessage ? `err=${params.errorMessage}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  dataStore.logAudit(entry.actorId, actionLabel, details);

  const sb = getSupabaseAdmin();
  if (sb) {
    try {
      const { error } = await sb.from('upload_logs').insert({
        actor_id: entry.actorId,
        actor_email: entry.actorEmail || null,
        bucket: entry.bucket,
        storage_path: entry.storagePath,
        file_name: entry.fileName,
        size_mb: entry.sizeMb,
        mime_type: entry.mimeType || null,
        entity_type: entry.entityType,
        entity_ref: entry.entityRef || null,
        field_name: entry.fieldName || null,
        status: entry.status,
        error_message: entry.errorMessage || null,
      });
      if (error && error.code !== '42P01') {
        console.error('[uploadService] Failed to persist upload_logs:', error.message);
      }
    } catch {
      return entry;
    }
  }

  return entry;
}

export async function getUploadLogs(): Promise<UploadLogEntry[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    try {
      const { data, error } = await sb
        .from('upload_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500);
      if (!error && Array.isArray(data)) {
        const dbEntries: UploadLogEntry[] = (data as Array<Record<string, unknown>>).map((row) => ({
          id: String(row.id || ''),
          at: String(row.created_at || ''),
          actorId: String(row.actor_id || 'public'),
          actorEmail: String(row.actor_email || ''),
          bucket: (row.bucket === 'mentor' ? 'mentor' : row.bucket === 'jury' ? 'jury' : 'submissions') as StorageBucket,
          storagePath: String(row.storage_path || ''),
          fileName: String(row.file_name || ''),
          sizeMb: Number(row.size_mb || 0),
          mimeType: String(row.mime_type || ''),
          entityType: row.entity_type === 'mentor' ? 'mentor' : row.entity_type === 'jury' ? 'jury' : 'application',
          entityRef: String(row.entity_ref || ''),
          fieldName: String(row.field_name || ''),
          status: (row.status as UploadLogStatus) || 'uploaded',
          ...(row.error_message ? { errorMessage: String(row.error_message) } : {}),
        }));
        const seen = new Set(dbEntries.map((x) => `${x.storagePath}|${x.status}|${x.at.slice(0, 19)}`));
        const memOnly = uploadLogs.filter(
          (x) => !seen.has(`${x.storagePath}|${x.status}|${x.at.slice(0, 19)}`)
        );
        return [...memOnly, ...dbEntries].sort((a, b) => b.at.localeCompare(a.at));
      }
    } catch {
      return uploadLogs;
    }
  }
  return uploadLogs;
}
