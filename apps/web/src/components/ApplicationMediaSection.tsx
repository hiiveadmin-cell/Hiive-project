import { useState } from 'react';
import { QUESTIONS, fmtDur, type ApplicationRecord } from '@hiive/shared';
import { Ic } from './Icons';
import {
  getFileExtension,
  openStoredMediaFile,
  resolveDisplayFileName,
} from '../lib/mediaFiles';
import '../styles/applicationMediaSection.css';

interface MediaCardItem {
  id: string;
  kindLabel: string;
  variant: 'deck' | 'video' | 'doc';
  icon: string;
  title: string;
  storagePath: string;
  meta: string[];
  actionLabel: string;
}

export function ApplicationMediaSection({ app }: { app: ApplicationRecord }) {
  const [openingId, setOpeningId] = useState('');
  const [fileErr, setFileErr] = useState('');

  const deckPath =
    app.deck?.storagePath || (app.deck?.name?.includes('/') ? app.deck.name : '');
  const videoPath =
    app.video?.storagePath || (app.video?.name?.includes('/') ? app.video.name : '');

  const mediaItems: MediaCardItem[] = [
    {
      id: 'solution-deck',
      kindLabel: 'Solution Deck',
      variant: 'deck',
      icon: 'file',
      title: app.deck?.name || resolveDisplayFileName(deckPath) || 'No deck uploaded',
      storagePath: deckPath,
      meta: [
        ...(app.deck?.mb ? [`${app.deck.mb} MB`] : []),
        ...(deckPath ? ['Stored in submissions bucket'] : []),
      ],
      actionLabel: 'Open deck',
    },
    {
      id: 'solution-video',
      kindLabel: 'Solution Video',
      variant: 'video',
      icon: 'eye',
      title: app.video?.name || resolveDisplayFileName(videoPath) || 'No video uploaded',
      storagePath: videoPath,
      meta: [
        ...(app.video?.sec ? [`Length ${fmtDur(app.video.sec)}`] : []),
        ...(app.video?.mb ? [`${app.video.mb} MB`] : []),
        ...(videoPath ? ['Stored in submissions bucket'] : []),
      ],
      actionLabel: 'Open video',
    },
  ];

  app.members.forEach((m, idx) => {
    if (m.cv) {
      mediaItems.push({
        id: `member-doc-${idx}`,
        kindLabel: m.cvt ? `Previous Work · ${m.cvt.replace(/_/g, ' ')}` : 'Member Document',
        variant: 'doc',
        icon: 'file',
        title: `${m.name} — ${resolveDisplayFileName(m.cv)}`,
        storagePath: m.cv,
        meta: [m.lead ? 'Team Lead' : `Member #${idx + 1}`],
        actionLabel: 'Open document',
      });
    }
  });

  (app.pwFiles || []).forEach((filePath, idx) => {
    if (filePath) {
      mediaItems.push({
        id: `pw-file-${idx}`,
        kindLabel: 'Supporting File',
        variant: 'doc',
        icon: 'file',
        title: resolveDisplayFileName(filePath),
        storagePath: filePath,
        meta: [],
        actionLabel: 'Open file',
      });
    }
  });

  const handleOpenItem = async (item: MediaCardItem) => {
    setFileErr('');
    if (!item.storagePath) {
      setFileErr(`No uploaded file path was stored for ${item.kindLabel}.`);
      return;
    }
    setOpeningId(item.id);
    try {
      const result = await openStoredMediaFile(item.storagePath);
      if (!result.ok) {
        setFileErr(result.error);
      }
    } finally {
      setOpeningId('');
    }
  };

  const questions = QUESTIONS[app.hack] || QUESTIONS['biodegradable-packaging'] || [];

  return (
    <div className="adm-panel amd-wrap">
      <div className="amd-section-hd">
        <h3>Uploaded Media & Documents</h3>
        <span className="pill mute">
          {mediaItems.filter((item) => Boolean(item.storagePath)).length} file(s) available
        </span>
      </div>

      {fileErr && (
        <div className="adm-banner err" role="alert">
          {fileErr}
        </div>
      )}

      <div className="amd-media-grid">
        {mediaItems.map((item) => {
          const ext = getFileExtension(item.title) || getFileExtension(item.storagePath);
          const hasPath = Boolean(item.storagePath);
          const isOpening = openingId === item.id;

          return (
            <button
              key={item.id}
              type="button"
              disabled={isOpening || !hasPath}
              onClick={() => void handleOpenItem(item)}
              className={`amd-media-card ${item.variant}${hasPath ? ' clickable' : ' empty'}`}
            >
              <span className="amd-media-hex">
                <Ic name={item.icon} size={22} />
              </span>
              <span className="amd-media-body">
                <span className="amd-media-top">
                  <span className="amd-media-kind">{item.kindLabel}</span>
                  {ext && <span className="amd-media-ext">{ext}</span>}
                </span>
                <span className="amd-media-title">{item.title}</span>
                {item.meta.length > 0 && (
                  <span className="amd-media-meta">
                    {item.meta.map((entry, idx) => (
                      <span key={idx}>{entry}</span>
                    ))}
                  </span>
                )}
                <span className="amd-media-cta">
                  {hasPath ? (
                    <>
                      <span>{isOpening ? 'Opening file...' : item.actionLabel}</span>
                      <Ic name="ext" size={14} />
                    </>
                  ) : (
                    <span>File unavailable</span>
                  )}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="amd-sub-block">
        <h4 className="amd-sub-title">
          <Ic name="shield" size={16} /> Production Support & IP
        </h4>
        <div className="amd-ip-box">
          <div>
            <span className="amd-ip-lbl">Production Support Needed</span>
            <span className="amd-ip-val">{app.prod || '—'}</span>
          </div>
          <div>
            <span className="amd-ip-lbl">Details</span>
            <span className="amd-ip-val">{app.prodDet || 'None provided'}</span>
          </div>
        </div>
        {app.pw && app.pw.length > 0 && (
          <div className="guide-secs" style={{ marginTop: 10 }}>
            {app.pw.map((pwItem, idx) => (
              <div key={idx} className="gsec-card">
                <strong>
                  {pwItem.title} ({pwItem.type} · {pwItem.year})
                </strong>
                {pwItem.link && (
                  <div style={{ marginTop: 4 }}>
                    <a
                      href={pwItem.link.startsWith('http') ? pwItem.link : `https://${pwItem.link}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {pwItem.link}
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="amd-sub-block">
        <h4 className="amd-sub-title">
          <Ic name="msg" size={16} /> Qualitative Answers
        </h4>
        <div className="guide-secs">
          {app.answers.map((ans, idx) => (
            <div key={idx} className="gsec-card">
              <div className="amd-q-head">
                <span className="amd-q-num">Q{idx + 1}</span>
                <strong>{questions[idx]?.[0] || `Question ${idx + 1}`}</strong>
              </div>
              <p style={{ margin: 0 }}>{ans}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
