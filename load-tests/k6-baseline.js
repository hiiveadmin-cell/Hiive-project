import http from 'k6/http';
import { check, sleep } from 'k6';

// Baseline government-scale traffic load test
// Usage: k6 run -e BASE_URL=https://api.hiive.maharashtra.gov.in load-tests/k6-baseline.js

export const options = {
  scenarios: {
    public_browse: {
      executor: 'ramping-vus',
      startVUs: 50,
      stages: [
        { duration: '1m', target: 500 },
        { duration: '2m', target: 1000 },
        { duration: '1m', target: 0 },
      ],
      exec: 'browsePublic',
    },
    registrations: {
      executor: 'constant-arrival-rate',
      rate: 25,
      timeUnit: '1s',
      duration: '2m',
      preAllocatedVUs: 100,
      maxVUs: 400,
      exec: 'submitRegistration',
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.005'],
  },
};

const BASE = __ENV.BASE_URL || 'http://localhost:4000';

export function browsePublic() {
  const res = http.get(`${BASE}/api/public/hackathons`);
  check(res, {
    'hackathons status 200': (r) => r.status === 200,
  });
  sleep(1);
}

export function submitRegistration() {
  const idemp = `k6-${__VU}-${__ITER}-${Date.now()}`;
  const payload = JSON.stringify({
    hack: 'biodegradable-packaging',
    team: `LoadTest Team ${__VU}`,
    title: 'Bio-polymer switch box',
    cat: 'Startup',
    dist: 'Pune',
    city: 'Pune',
    state: 'Maharashtra',
    prob: 'Single-use plastic foam waste across switchgear packaging lines needs urgent replacement.',
    sol: 'Moulded bagasse pulp laminated with food-grade bio-wax achieving >92% ISO 14855 biodegradation.',
    citizen: true,
    members: [
      { name: 'Lead User', email: 'lead@example.com', mobile: '9822000001', org: 'Test Lab', idt: 'aadhaar', idf: 'id.pdf', lead: true },
      { name: 'Member Two', email: 'm2@example.com', mobile: '9822000002', org: 'Test Lab', idt: 'voter', idf: 'id2.pdf', lead: false },
    ],
    deck: { name: 'deck.pdf', mb: 3.1 },
    video: { name: 'demo.mp4', mb: 20, sec: 180 },
    answers: Array(6).fill('Detailed technical justification exceeding fifty characters for compliance testing.'),
  });

  const res = http.post(`${BASE}/api/public/applications`, payload, {
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idemp,
    },
  });
  check(res, {
    'application created or deduplicated': (r) => r.status === 201 || r.status === 200,
  });
}
