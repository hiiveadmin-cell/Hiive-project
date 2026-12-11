import { apiFetch, hasApiBackend } from './api';

export interface UploadedFileMeta {
  name: string;
  mb: number;
  storagePath: string;
}

/**
 * Requests a signed upload URL from Express and uploads the file directly
 * from the browser into the private `submissions` bucket in Supabase Storage.
 */
export async function uploadSubmissionFile(
  file: File,
  folder: 'ids' | 'deck' | 'video' | 'prev'
): Promise<UploadedFileMeta> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_') || 'upload.bin';
  const path = `applications/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;
  const mb = Number((file.size / (1024 * 1024)).toFixed(2));

  if (!hasApiBackend()) {
    return { name: file.name, mb, storagePath: file.name };
  }

  const res = await apiFetch<{ demo: boolean; signedUrl: string | null; path: string }>(
    '/public/uploads/signed-url',
    {
      method: 'POST',
      body: JSON.stringify({ bucket: 'submissions', path }),
    }
  );
  if (!res.ok) {
    throw new Error(res.error || 'Could not prepare file upload');
  }

  if (res.data.signedUrl) {
    const putRes = await fetch(res.data.signedUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
      },
      body: file,
    });
    if (!putRes.ok) {
      throw new Error(`Upload failed (${putRes.status})`);
    }
  }

  return {
    name: file.name,
    mb,
    storagePath: res.data.path || path,
  };
}
