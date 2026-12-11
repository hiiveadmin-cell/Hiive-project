import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';

export function IgJourney() {
  const { L } = useApp();
  const steps = [
    [L('Idea', 'कल्पना'), L('Register on HiiVE', 'HiiVE वर नोंदणी'), '#F2A007'],
    [L('Screen', 'छाननी'), L('Eligibility & scope', 'पात्रता तपासणी'), '#1E7FD8'],
    [L('Build', 'निर्मिती'), L('Mentors & HiiVE labs', 'मार्गदर्शक व प्रयोगशाळा'), '#6C4CF5'],
    [L('Evaluate', 'मूल्यमापन'), L('Independent jury', 'निष्पक्ष परीक्षक'), '#D9730D'],
    [L('Adopt', 'अंमलबजावणी'), L('Govt & industry pilot', 'शासन व उद्योग पायलट'), '#2E9B4E'],
  ];

  return (
    <div className="ig-card">
      <div className="ig-title">{L('From Idea to Impact', 'कल्पनेपासून परिणामापर्यंत')}</div>
      <div className="ig-flow">
        {steps.map(([t, s, c], idx) => (
          <motion.div
            key={t}
            className="ig-step"
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: idx * 0.08, duration: 0.3 }}
          >
            <div className="ig-num" style={{ background: c }}>
              {idx + 1}
            </div>
            <div className="ig-lbl">
              <strong>{t}</strong>
              <span>{s}</span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export function IgEco() {
  const { L } = useApp();
  const nodes = [
    [L('Universities', 'विद्यापीठे'), L('Research & talent', 'संशोधन व प्रतिभा'), '#1E7FD8'],
    [L('Industry', 'उद्योग'), L('Problems & scale', 'समस्या व विस्तार'), '#F2A007'],
    [L('Government', 'शासन'), L('Pilots & policy', 'पायलट व धोरण'), '#2E9B4E'],
    [L('Community', 'समुदाय'), L('Citizens & grassroot needs', 'नागरिक व स्थानिक गरजा'), '#6C4CF5'],
  ];

  return (
    <div className="ig-card">
      <div className="ig-title">{L('Four Pillars, One Platform', 'चार स्तंभ, एक व्यासपीठ')}</div>
      <div className="ig-eco">
        {nodes.map(([t, s, c], i) => (
          <motion.div
            key={t}
            className="ig-node"
            style={{ borderColor: c }}
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.07, duration: 0.28 }}
          >
            <span className="ig-dot" style={{ background: c }} />
            <div>
              <strong>{t}</strong>
              <p>{s}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
