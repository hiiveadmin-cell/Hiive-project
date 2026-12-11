import { useRef, useState } from 'react';
import { OBJ } from '@hiive/shared';
import { useApp } from '../context/AppContext';
import { ICON_PATHS, Ic } from './Icons';

function octPts(cx: number, cy: number, r: number): string {
  const k = 0.41421356 * r;
  return [
    [cx - k, cy - r],
    [cx + k, cy - r],
    [cx + r, cy - k],
    [cx + r, cy + k],
    [cx + k, cy + r],
    [cx - k, cy + r],
    [cx - r, cy + k],
    [cx - r, cy - k],
  ]
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ');
}

export function Honeycomb({ onCenterClick }: { onCenterClick?: () => void }) {
  const { lang, L } = useApp();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [tipPos, setTipPos] = useState<{ left: number; top: number; below: boolean; ax: number } | null>(null);

  const RING = 146;
  const s = 52;
  const LS = 58;
  const E = RING + s + 14;
  const vb = `${-E} ${-E} ${2 * E} ${2 * E}`;

  const centers = OBJ.map((_, i) => {
    const a = ((-90 + 45 * i) * Math.PI) / 180;
    return [RING * Math.cos(a), RING * Math.sin(a)] as const;
  });

  const showTip = (idx: number, el: SVGGElement | null) => {
    setHovered(idx);
    if (!el || !wrapRef.current) return;
    const wr = wrapRef.current.getBoundingClientRect();
    const cr = el.getBoundingClientRect();
    const tw = Math.min(290, window.innerWidth - 32);
    const th = 148;
    let left = cr.left - wr.left + cr.width / 2 - tw / 2;
    left = Math.max(Math.min(0, (wr.width - tw) / 2), Math.min(left, wr.width - tw));
    const above = cr.top - th - 14 > 84;
    const top = above ? cr.top - wr.top - th - 12 : cr.bottom - wr.top + 12;
    const ax = Math.max(22, Math.min(tw - 22, cr.left - wr.left + cr.width / 2 - left));
    setTipPos({ left, top, below: !above, ax });
  };

  const hideTip = () => {
    setHovered(null);
  };

  const tipObj = hovered !== null && hovered >= 0 ? OBJ[hovered] : null;
  const tipText = tipObj ? (lang === 'mr' ? tipObj.mr : tipObj.en) : null;

  return (
    <div className="hive-wrap" ref={wrapRef}>
      <p className="hint">
        <Ic name="info" size={16} />{' '}
        {L(
          'Hover or tap a cell · Click the HiiVE logo for all objectives',
          'सेलवर माउस न्या किंवा टॅप करा · सर्व उद्दिष्टांसाठी HiiVE लोगोवर क्लिक करा'
        )}
      </p>

      <svg
        className="hive-svg bloom"
        viewBox={vb}
        role="group"
        aria-label={L('HiiVE objectives', 'HiiVE उद्दिष्टे')}
      >
        <defs>
          <linearGradient id="hg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFD25A" />
            <stop offset="1" stopColor="#EE9200" />
          </linearGradient>
        </defs>

        <polygon
          className="oring"
          points={centers.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}
        />
        {centers.map(([x, y], i) => (
          <line
            key={`spoke-${i}`}
            className="ospoke"
            x1="0"
            y1="0"
            x2={x.toFixed(1)}
            y2={y.toFixed(1)}
          />
        ))}

        {OBJ.map((o, i) => {
          const [x, y] = centers[i];
          const t = lang === 'mr' ? o.mr : o.en;
          const isAct = hovered === i;
          return (
            <g
              key={o.ic + i}
              className={`cell${isAct ? ' active' : ''}`}
              tabIndex={0}
              role="button"
              aria-label={t.t}
              transform={`translate(${x.toFixed(1)},${y.toFixed(1)})`}
              style={{ ['--d' as string]: `${i * 70}ms` }}
              onMouseEnter={(e) => showTip(i, e.currentTarget)}
              onMouseLeave={hideTip}
              onFocus={(e) => showTip(i, e.currentTarget)}
              onBlur={hideTip}
              onClick={(e) => {
                e.stopPropagation();
                showTip(i, e.currentTarget);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  showTip(i, e.currentTarget);
                }
              }}
            >
              <g className="hx">
                <polygon className="hp" points={octPts(0, 0, s)} />
                <svg
                  className="hi"
                  x="-11"
                  y="-33"
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  dangerouslySetInnerHTML={{ __html: ICON_PATHS[o.ic] || '' }}
                />
                <text className="ht" y="5">{t.l[0]}</text>
                <text className="ht" y="19">{t.l[1] || ''}</text>
              </g>
            </g>
          );
        })}

        {/* Center HiiVE Octagon Logo */}
        <g
          className="logo"
          tabIndex={0}
          role="button"
          aria-controls="objectives"
          aria-label={L('HiiVE logo — show all objectives', 'HiiVE लोगो — सर्व उद्दिष्टे पहा')}
          onMouseEnter={(e) => showTip(-1, e.currentTarget)}
          onMouseLeave={hideTip}
          onFocus={(e) => showTip(-1, e.currentTarget)}
          onBlur={hideTip}
          onClick={(e) => {
            e.stopPropagation();
            onCenterClick?.();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onCenterClick?.();
            }
          }}
        >
          <polygon className="lp-ring" points={octPts(0, 0, LS)} />
          <g className="lg-g">
            <polygon className="lp" points={octPts(0, 0, LS)} />
            <image
              href="/assets/hiive-logo.png"
              x="-44"
              y="-24"
              width="88"
              height="30"
              preserveAspectRatio="xMidYMid meet"
            />
            <text className="ls" y="25">
              {L('CLICK ME', 'येथे क्लिक करा')}
            </text>
          </g>
        </g>
      </svg>

      {/* Floating Tooltip Card over cell */}
      {hovered !== null && tipPos && (
        <div
          className={`tip show${tipPos.below ? ' below' : ''}`}
          role="tooltip"
          style={{
            left: tipPos.left,
            top: tipPos.top,
            ['--ax' as string]: `${tipPos.ax}px`,
          }}
        >
          <div className="tip-h">
            <span className="tip-i">
              <Ic name={tipObj ? tipObj.ic : 'target'} size={20} />
            </span>
            <span className="tip-n">
              {hovered >= 0 ? `${String(hovered + 1).padStart(2, '0')} / 08` : 'HIIVE'}
            </span>
          </div>
          <h3>{tipText ? tipText.t : L('Our objectives', 'आमची उद्दिष्टे')}</h3>
          <p>
            {tipText
              ? tipText.d
              : L('Click the logo to open all eight HiiVE objectives.', 'सर्व आठ उद्दिष्टे पाहण्यासाठी लोगोवर क्लिक करा.')}
          </p>
        </div>
      )}
    </div>
  );
}
