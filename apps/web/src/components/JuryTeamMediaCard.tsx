import { useState } from 'react';
import { fmtDur, type ApplicationRecord } from '@hiive/shared';
import { Ic } from './Icons';
import { hasApiBackend } from '../lib/api';
import {
  fetchSignedMediaUrl,
  getFileExtension,
  openStoredMediaFile,
  resolveDisplayFileName,
} from '../lib/mediaFiles';

interface ExtraMediaFile {
  id: string;
  kind: string;
  title: string;
  storagePath: string;
}

export function JuryTeamMediaCard({ app }: { app: ApplicationRecord }) {
  const [openingId, setOpeningId] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [deckPreviewUrl, setDeckPreviewUrl] = useState('');
  const [fileErr, setFileErr] = useState('');

  const deckPath =
    app.deck?.storagePath || (app.deck?.name?.includes('/') ? app.deck.name : '');
  const videoPath =
    app.video?.storagePath || (app.video?.name?.includes('/') ? app.video.name : '');
  const deckName = app.deck?.name || resolveDisplayFileName(deckPath) || 'No deck uploaded';
  const videoName = app.video?.name || resolveDisplayFileName(videoPath) || 'No video uploaded';
  const deckExt = getFileExtension(deckName) || getFileExtension(deckPath);
  const canInlinePreviewDeck = deckExt === 'PDF';

  const extraFiles: ExtraMediaFile[] = [];
  app.members.forEach((m, idx) => {
    if (m.cv) {
      extraFiles.push({
        id: `member-cv-${idx}`,
        kind: m.cvt ? m.cvt.replace(/_/g, ' ') : 'Member document',
        title: `${m.name} — ${resolveDisplayFileName(m.cv)}`,
        storagePath: m.cv,
      });
    }
  });
  (app.pwFiles || []).forEach((filePath, idx) => {
    if (filePath) {
      extraFiles.push({
        id: `pw-file-${idx}`,
        kind: 'Supporting file',
        title: resolveDisplayFileName(filePath),
        storagePath: filePath,
      });
    }
  });

  const handleOpen = async (id: string, storagePath: string) => {
    setFileErr('');
    setOpeningId(id);
    try {
      const res = await openStoredMediaFile(storagePath, 'submissions');
      if (!res.ok) {
        setFileErr(res.error);
      }
    } finally {
      setOpeningId('');
    }
  };

  const handleToggleVideoPreview = async () => {
    if (videoUrl) {
      setVideoUrl('');
      return;
    }
    setFileErr('');
    setOpeningId('video-preview');
    try {
      const res = await fetchSignedMediaUrl(videoPath, 'submissions');
      if (!res.ok) {
        setFileErr(res.error);
        return;
      }
      setVideoUrl(res.url);
    } finally {
      setOpeningId('');
    }
  };

  const handleToggleDeckPreview = async () => {
    if (deckPreviewUrl) {
      setDeckPreviewUrl('');
      return;
    }
    setFileErr('');
    setOpeningId('deck-preview');
    try {
      const res = await fetchSignedMediaUrl(deckPath, 'submissions');
      if (!res.ok) {
        setFileErr(res.error);
        return;
      }
      setDeckPreviewUrl(res.url);
    } finally {
      setOpeningId('');
    }
  };

  return (
    <section
      data-section="jury-team-media"
      className="rounded-2xl border border-line bg-card p-6 shadow-hiive"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="m-0 flex items-center gap-2 font-heading text-lg font-bold text-ink">
          <Ic name="file" size={18} className="text-honey-dk" />
          <span>Solution deck and video</span>
        </h3>
        <span className="rounded-full border border-line bg-bg px-2.5 py-0.5 text-xs font-semibold text-muted">
          {[deckPath, videoPath, ...extraFiles.map((f) => f.storagePath)].filter(Boolean).length} media
          file(s)
        </span>
      </div>

      {fileErr && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
        >
          {fileErr}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-line bg-card p-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-honey-3 bg-honey-soft text-honey-dk">
              <Ic name="file" size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-heading text-sm font-bold text-ink">Solution deck</div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                <Ic name="file" size={13} />
                {deckPath ? (
                  <button
                    type="button"
                    disabled={openingId === 'solution-deck'}
                    onClick={() => void handleOpen('solution-deck', deckPath)}
                    className="cursor-pointer truncate border-0 bg-transparent p-0 text-left text-xs font-semibold text-ink underline hover:text-honey-dk disabled:opacity-50"
                  >
                    {deckName}
                  </button>
                ) : (
                  <span className="truncate font-medium text-ink">{deckName}</span>
                )}
                {app.deck?.mb ? <span>{app.deck.mb} MB</span> : null}
                {deckExt && (
                  <span className="rounded border border-line bg-bg px-1.5 py-0.5 text-[10px] font-bold text-muted">
                    {deckExt}
                  </span>
                )}
              </div>
              {deckPath && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {canInlinePreviewDeck && (
                    <button
                      type="button"
                      disabled={openingId === 'deck-preview'}
                      onClick={() => void handleToggleDeckPreview()}
                      className="cursor-pointer rounded-lg border border-line bg-bg px-2.5 py-1 text-xs font-bold text-ink hover:bg-honey-soft disabled:opacity-50"
                    >
                      {deckPreviewUrl
                        ? 'Hide preview'
                        : openingId === 'deck-preview'
                          ? 'Loading...'
                          : 'Preview deck'}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={openingId === 'solution-deck'}
                    onClick={() => void handleOpen('solution-deck', deckPath)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-line bg-bg px-2.5 py-1 text-xs font-bold text-ink hover:bg-honey-soft disabled:opacity-50"
                  >
                    <span>{openingId === 'solution-deck' ? 'Opening...' : 'Open deck'}</span>
                    <Ic name="ext" size={12} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-line bg-card p-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-honey-3 bg-honey-soft text-honey-dk">
              <Ic name="eye" size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-heading text-sm font-bold text-ink">Solution video</div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                <Ic name="file" size={13} />
                {videoPath ? (
                  <button
                    type="button"
                    disabled={openingId === 'solution-video'}
                    onClick={() => void handleOpen('solution-video', videoPath)}
                    className="cursor-pointer truncate border-0 bg-transparent p-0 text-left text-xs font-semibold text-ink underline hover:text-honey-dk disabled:opacity-50"
                  >
                    {videoName}
                  </button>
                ) : (
                  <span className="truncate font-medium text-ink">{videoName}</span>
                )}
                {app.video?.mb ? <span>{app.video.mb} MB</span> : null}
              </div>
              {app.video?.sec ? (
                <div className="mt-1 text-xs text-muted">Length {fmtDur(app.video.sec)}</div>
              ) : null}
              {videoPath && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={openingId === 'video-preview'}
                    onClick={() => void handleToggleVideoPreview()}
                    className="cursor-pointer rounded-lg border border-honey-3 bg-honey-soft px-2.5 py-1 text-xs font-bold text-honey-dk hover:opacity-90 disabled:opacity-50"
                  >
                    {videoUrl
                      ? 'Hide player'
                      : openingId === 'video-preview'
                        ? 'Loading...'
                        : 'Play video'}
                  </button>
                  <button
                    type="button"
                    disabled={openingId === 'solution-video'}
                    onClick={() => void handleOpen('solution-video', videoPath)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-line bg-bg px-2.5 py-1 text-xs font-bold text-ink hover:bg-honey-soft disabled:opacity-50"
                  >
                    <span>{openingId === 'solution-video' ? 'Opening...' : 'Open tab'}</span>
                    <Ic name="ext" size={12} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {videoUrl && (
        <div className="mt-4 overflow-hidden rounded-xl border border-line bg-bg p-3">
          <video
            controls
            src={videoUrl}
            className="max-h-96 w-full rounded-lg bg-black"
          />
        </div>
      )}

      {deckPreviewUrl && (
        <div className="mt-4 overflow-hidden rounded-xl border border-line bg-bg p-3">
          <iframe
            title="Solution deck preview"
            src={deckPreviewUrl}
            className="h-96 w-full rounded-lg border border-line bg-card"
          />
        </div>
      )}

      {extraFiles.length > 0 && (
        <div className="mt-4 border-t border-line pt-4">
          <div className="mb-2.5 text-xs font-bold uppercase tracking-wide text-muted">
            Supporting documents &amp; member media
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {extraFiles.map((item) => {
              const ext = getFileExtension(item.title) || getFileExtension(item.storagePath);
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-bg px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase text-muted">{item.kind}</div>
                    <div className="truncate text-xs font-semibold text-ink">{item.title}</div>
                  </div>
                  <button
                    type="button"
                    disabled={openingId === item.id}
                    onClick={() => void handleOpen(item.id, item.storagePath)}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-line bg-card px-2.5 py-1 text-xs font-bold text-ink hover:bg-honey-soft disabled:opacity-50"
                  >
                    <span>{openingId === item.id ? 'Opening...' : ext ? `Open ${ext}` : 'Open'}</span>
                    <Ic name="ext" size={12} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!hasApiBackend() && (
        <p className="mt-3 mb-0 flex items-center gap-1.5 text-xs text-muted">
          <Ic name="info" size={14} />
          <span>Files open from secure storage once the portal is connected to its back end.</span>
        </p>
      )}
    </section>
  );
}
