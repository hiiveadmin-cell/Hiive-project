import {
  uploadScopedFile,
  type StorageBucket,
  type UploadTraceContext,
} from './uploadTracker';

export interface UploadedFileMeta {
  name: string;
  mb: number;
  storagePath: string;
  bucket?: StorageBucket;
}

export async function uploadSubmissionFile(
  file: File,
  folder: 'ids' | 'deck' | 'video' | 'prev',
  context: UploadTraceContext = {}
): Promise<UploadedFileMeta> {
  return uploadScopedFile(file, folder, {
    bucket: 'submissions',
    entityType: 'application',
    ...context,
  });
}
