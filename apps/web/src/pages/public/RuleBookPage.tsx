import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import * as pdfjsLib from 'pdfjs-dist';
import { useApp } from '../../context/AppContext';
import { Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.mjs',
  import.meta.url
).href;

const RULEBOOK_PDF_URL = '/assets/rulebook.pdf';

export function RuleBookPage() {
  const { L } = useApp();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const fromReview = sp.get('from') === 'review';
  const registerTarget = fromReview
    ? '/hackathons/biodegradable-packaging/register?step=5'
    : '/hackathons/biodegradable-packaging/register';

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const pagesHostRef = useRef<HTMLDivElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState('');
  const [numPages, setNumPages] = useState(0);
  const [scrolledToBottom, setScrolledToBottom] = useState(false);

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el || loading || loadErr || numPages === 0) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight <= 24) {
      setScrolledToBottom(true);
    }
  };

  useEffect(() => {
    let cancelled = false;

    async function renderPdf() {
      setLoading(true);
      setLoadErr('');
      setScrolledToBottom(false);
      try {
        const loadingTask = pdfjsLib.getDocument({ url: RULEBOOK_PDF_URL });
        const pdf = await loadingTask.promise;
        if (cancelled) return;
        setNumPages(pdf.numPages);

        const host = pagesHostRef.current;
        if (!host) return;
        host.innerHTML = '';

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const containerWidth = Math.max(300, Math.min(host.clientWidth || 820, 900));

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
          if (cancelled) return;
          const page = await pdf.getPage(pageNum);
          const unscaled = page.getViewport({ scale: 1 });
          const scale = containerWidth / unscaled.width;
          const viewport = page.getViewport({ scale });

          const canvas = document.createElement('canvas');
          canvas.width = Math.floor(viewport.width * dpr);
          canvas.height = Math.floor(viewport.height * dpr);
          canvas.style.width = `${Math.floor(viewport.width)}px`;
          canvas.style.height = `${Math.floor(viewport.height)}px`;
          canvas.style.display = 'block';
          canvas.style.margin = '0 auto 16px';
          canvas.style.boxShadow = '0 2px 10px rgba(10, 26, 51, 0.08)';
          canvas.style.background = '#fff';

          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          host.appendChild(canvas);
          await page.render({ canvasContext: ctx, viewport, canvas }).promise;
        }
      } catch (err) {
        if (!cancelled) {
          setLoadErr(
            err instanceof Error
              ? err.message
              : 'Unable to load Rule Book PDF. Make sure /assets/rulebook.pdf exists.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void renderPdf();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, [loading, loadErr, numPages]);

  const handleMarkAsRead = () => {
    if (!scrolledToBottom || loading || Boolean(loadErr)) return;
    sessionStorage.setItem('hiive-rulebook-biodegradable-packaging', '1');
    nav(registerTarget);
  };

  return (
    <PageTransition keyId="rulebook">
      <section className="page-hd">
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <Link to="/hackathons/biodegradable-packaging">Hackathon</Link>
            <span>/</span>
            <span aria-current="page">Rule Book</span>
          </nav>
          <h1>Rule Book</h1>
          <p className="lead">
            Please read the complete HiiVE - Legrand Innovation Challenge Rulebook &amp; Participation Guide below.
          </p>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div
              ref={scrollRef}
              onScroll={checkScroll}
              style={{
                maxHeight: '72vh',
                overflowY: 'auto',
                padding: '20px',
                background: '#eef2f7',
              }}
            >
              {loading && (
                <p className="muted" style={{ textAlign: 'center', margin: '24px 0' }}>
                  Loading Rule Book PDF...
                </p>
              )}
              {loadErr && (
                <div className="adm-banner err" role="alert">
                  {loadErr} (Expected file at <code>apps/web/public/assets/rulebook.pdf</code>)
                </div>
              )}
              <div ref={pagesHostRef} style={{ maxWidth: 900, margin: '0 auto' }} />
            </div>

            {fromReview && (
              <div
                style={{
                  borderTop: '1px solid var(--line)',
                  padding: '16px 24px',
                  background: '#fffdf7',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <span className="muted" style={{ fontSize: '0.9rem' }}>
                  {scrolledToBottom
                    ? L(
                        'You have reached the end of the Rule Book. Click "Mark as Read" to return to your registration.',
                        'तुम्ही नियमपुस्तिकेच्या शेवटापर्यंत वाचले आहे. नोंदणीकडे परत जाण्यासाठी "Mark as Read" वर क्लिक करा.'
                      )
                    : L(
                        `Scroll down to the last page${numPages ? ` (${numPages} pages)` : ''} to enable "Mark as Read".`,
                        `शेवटच्या पानापर्यंत स्क्रोल करा म्हणजे "Mark as Read" बटण सुरू होईल.`
                      )}
                </span>
                <button
                  type="button"
                  disabled={!scrolledToBottom || loading || Boolean(loadErr)}
                  onClick={handleMarkAsRead}
                  className={`btn btn-p btn-sm${scrolledToBottom && !loading && !loadErr ? '' : ' muted-btn'}`}
                >
                  <Ic name="check" size={15} /> {L('Mark as Read', 'वाचले म्हणून चिन्हांकित करा')}
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </PageTransition>
  );
}