import { Ic } from './Icons';
import type { TeamProgressSummary } from '../lib/mentorPortal';

export function TeamMilestoneStrip({ progress }: { progress: TeamProgressSummary }) {
  return (
    <div className="mt-prog-wrap">
      <div>
        <div className="mt-prog-head">
          <span>Progress</span>
          <strong>{progress.percent}%</strong>
        </div>
        <div className="mt-prog-track" style={{ marginTop: 6 }}>
          <div className="mt-prog-fill" style={{ width: `${progress.percent}%` }} />
        </div>
      </div>

      <div className="mt-steps">
        {progress.milestones.map((step) => (
          <div key={step.key} className="mt-step">
            <span className={`mt-step-dot ${step.state}`} aria-hidden="true">
              {step.state === 'done' ? <Ic name="check" size={13} /> : step.state === 'bad' ? '✕' : ''}
            </span>
            <span className="mt-step-lbl">{step.label}</span>
            <span className="mt-step-sub">{step.sub}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
