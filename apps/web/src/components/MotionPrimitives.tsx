import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

export function PageTransition({ children, keyId }: { children: React.ReactNode; keyId?: string }) {
  return (
    <motion.div
      key={keyId}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGrid({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-40px' }}
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: 0.05 } },
      }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 14 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.28, ease: 'easeOut' } },
      }}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedCounter({ value }: { value: number | string }) {
  const numeric = typeof value === 'number' ? value : null;
  const [display, setDisplay] = useState(numeric === null ? value : 0);

  useEffect(() => {
    if (numeric === null) {
      setDisplay(value);
      return;
    }
    const start = performance.now();
    const dur = 380;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / dur);
      setDisplay(Math.round(numeric * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [numeric, value]);

  return <>{numeric === null ? value : display}</>;
}

export function AnimatedBar({ value, max, color }: { value: number; max: number; color?: string }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <span className="adm-bar">
      <motion.span
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        style={color ? { background: color } : undefined}
      />
    </span>
  );
}
