-- Seed Hackathons & Staff Profiles (Demo Credentials)
INSERT INTO hackathons (id, domain_id, status, mentor_choice, team_size_min, team_size_max, title_en, title_mr, description_en, description_mr, criteria_source, criteria)
VALUES
(
  'biodegradable-packaging',
  'technology',
  'soon',
  FALSE,
  2,
  4,
  'Legrand-HiiVE Sustainable Packaging Solutions Challenge',
  'लेग्रँड-HiiVE शाश्वत पॅकेजिंग उपाय आव्हान',
  'The objective is to develop fossil-free, indigenous, bio-based, compostable, and biodegradable packaging materials as sustainable alternatives to conventional single-use plastics.',
  'पारंपरिक एकदाच वापरल्या जाणाऱ्या (सिंगल-यूज) प्लास्टिकला शाश्वत पर्याय म्हणून जीवाश्म-इंधनमुक्त, स्वदेशी, जैव-आधारित, कंपोस्टेबल आणि जैवविघटनशील पॅकेजिंग साहित्य विकसित करणे हे उद्दिष्ट आहे.',
  'Rulebook',
  '[
    {"key":"A","label":"Biodegradability evidence","weight":25},
    {"key":"B","label":"Packaging performance","weight":20},
    {"key":"C","label":"Scalability","weight":15},
    {"key":"D","label":"Commercial viability","weight":15},
    {"key":"E","label":"Innovation and Made in India","weight":10},
    {"key":"F","label":"Regulatory readiness","weight":10},
    {"key":"G","label":"Team and execution","weight":5}
  ]'::jsonb
),
(
  'rural-health-ai',
  'healthcare',
  'open',
  TRUE,
  1,
  5,
  'AI for Rural Healthcare Systems Challenge',
  'ग्रामीण आरोग्य प्रणालींसाठी AI आव्हान',
  'Build AI solutions that improve healthcare awareness and delivery in rural Maharashtra.',
  'ग्रामीण महाराष्ट्रातील आरोग्य जनजागृती आणि सेवा सुधारणारे AI उपाय तयार करा.',
  'Proposed — confirm with the jury',
  '[
    {"key":"A","label":"Problem relevance and rural impact","weight":25},
    {"key":"B","label":"Quality of the AI approach","weight":20},
    {"key":"C","label":"Works offline and in Marathi","weight":15},
    {"key":"D","label":"Data privacy and ethics","weight":15},
    {"key":"E","label":"Feasibility and scale","weight":15},
    {"key":"F","label":"Team and execution","weight":10}
  ]'::jsonb
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO profiles (legacy_id, full_name, email, role, hackathon_scope, active)
VALUES
('u1', 'Priya Deshmukh', 'superadmin@hiive.demo', 'superadmin', ARRAY['*'], TRUE),
('u2', 'Rahul Kulkarni', 'admin@hiive.demo', 'admin', ARRAY['*'], TRUE),
('u3', 'Dr. Meera Joshi', 'jury.legrand@hiive.demo', 'jury', ARRAY['biodegradable-packaging'], TRUE),
('u4', 'Anil Patwardhan', 'anil.p@hiive.demo', 'jury', ARRAY['biodegradable-packaging'], TRUE),
('u5', 'Dr. Sameer Pawar', 'jury.health@hiive.demo', 'jury', ARRAY['rural-health-ai'], TRUE),
('u6', 'Dr. Kavita Rao', 'kavita.r@hiive.demo', 'jury', ARRAY['rural-health-ai'], TRUE),
('u7', 'Dr. Nandini Iyer', 'nandini.i@hiive.demo', 'jury', ARRAY['biodegradable-packaging'], TRUE),
('u8', 'Prof. Vikram Shah', 'vikram.s@hiive.demo', 'jury', ARRAY['rural-health-ai'], TRUE),
('u9', 'Dr. Ashwini Kale', 'mentor.packaging@hiive.demo', 'mentor', ARRAY['biodegradable-packaging'], TRUE),
('u10', 'Dr. Rajesh Nair', 'mentor.health@hiive.demo', 'mentor', ARRAY['rural-health-ai'], TRUE),
('u11', 'Sunil Mehta', 'partner.legrand@hiive.demo', 'partner', ARRAY['biodegradable-packaging'], TRUE)
ON CONFLICT (email) DO NOTHING;
