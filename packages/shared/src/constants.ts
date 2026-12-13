export const OBJ = [
  {
    ic: 'link',
    en: { t: 'Connect Possibilities', l: ['Connect', 'Possibilities'], d: 'One platform that brings Industry, Community, Government and Universities together — so the right people, labs and resources find each other.' },
    mr: { t: 'शक्यतांना जोडणे', l: ['शक्यतांना', 'जोडणे'], d: 'उद्योग, समुदाय, शासन आणि विद्यापीठे यांना एकत्र आणणारे एकच व्यासपीठ — जेणेकरून योग्य लोक, प्रयोगशाळा आणि संसाधने एकमेकांपर्यंत पोहोचतील.' },
  },
  {
    ic: 'bulb',
    en: { t: 'From Idea to Impact', l: ['From Idea', 'to Impact'], d: 'A clear path from concept to prototype, pilot and scale — with mentors at every stage and a route to adoption by government departments.' },
    mr: { t: 'कल्पनेपासून परिणामापर्यंत', l: ['कल्पनेपासून', 'परिणामापर्यंत'], d: 'संकल्पनेपासून प्रोटोटाइप, पायलट आणि विस्तारापर्यंत स्पष्ट मार्ग — प्रत्येक टप्प्यावर मार्गदर्शक आणि शासकीय विभागांकडून अवलंबाची संधी.' },
  },
  {
    ic: 'flask',
    en: { t: 'Space to Create', l: ['Space to', 'Create'], d: 'Labs, compute, prototyping tools and workspace ready to use — so researchers and scientists focus on the idea, not on arranging infrastructure.' },
    mr: { t: 'निर्मितीसाठी अवकाश', l: ['निर्मितीसाठी', 'अवकाश'], d: 'वापरासाठी तयार प्रयोगशाळा, संगणन, प्रोटोटाइपिंग साधने आणि कार्यक्षेत्र — जेणेकरून संशोधक आणि शास्त्रज्ञ पायाभूत सुविधांची चिंता न करता कल्पनेवर लक्ष केंद्रित करतील.' },
  },
  {
    ic: 'target',
    en: { t: 'Innovation with Purpose', l: ['Innovation', 'with Purpose'], d: "Solving Maharashtra's real challenges in AI, technology, agriculture, healthcare and education — innovation that serves citizens." },
    mr: { t: 'उद्देशपूर्ण नवोन्मेष', l: ['उद्देशपूर्ण', 'नवोन्मेष'], d: 'AI, तंत्रज्ञान, कृषी, आरोग्य आणि शिक्षण क्षेत्रातील महाराष्ट्राच्या खऱ्या आव्हानांवर उपाय — नागरिकांच्या सेवेसाठी नवोन्मेष.' },
  },
  {
    ic: 'trend',
    en: { t: 'Potential into Progress', l: ['Potential', 'into Progress'], d: 'Turning the talent in our universities, districts and startups into working solutions that reach the ground.' },
    mr: { t: 'क्षमतेतून प्रगती', l: ['क्षमतेतून', 'प्रगती'], d: 'आपल्या विद्यापीठे, जिल्हे आणि स्टार्टअप्समधील प्रतिभेचे प्रत्यक्ष जमिनीवर पोहोचणाऱ्या उपायांमध्ये रूपांतर.' },
  },
  {
    ic: 'users',
    en: { t: 'Come Together', l: ['Come', 'Together'], d: 'Hackathons, challenges and cohorts where students, researchers, MSMEs and experts collaborate across disciplines.' },
    mr: { t: 'एकत्र येऊ या', l: ['एकत्र', 'येऊ या'], d: 'हॅकेथॉन, आव्हाने आणि समूह कार्यक्रम — जिथे विद्यार्थी, संशोधक, MSMEs आणि तज्ज्ञ विविध क्षेत्रांत एकत्र काम करतात.' },
  },
  {
    ic: 'chart',
    en: { t: 'Measure What Matters', l: ['Measure What', 'Matters'], d: 'Transparent outcomes — every programme tracked on clear impact measures and published openly.' },
    mr: { t: 'महत्त्वाचे मोजमाप', l: ['महत्त्वाचे', 'मोजमाप'], d: 'पारदर्शक परिणाम — प्रत्येक कार्यक्रमाचा स्पष्ट प्रभाव-निर्देशकांवर आधारित मागोवा आणि खुले प्रकाशन.' },
  },
  {
    ic: 'sprout',
    en: { t: 'Build a Better Future', l: ['Build a Better', 'Future'], d: "Sustainable, inclusive growth for every district of Maharashtra — today's ideas shaping tomorrow's state." },
    mr: { t: 'उज्ज्वल भविष्य घडवू या', l: ['उज्ज्वल भविष्य', 'घडवू या'], d: 'महाराष्ट्राच्या प्रत्येक जिल्ह्यासाठी शाश्वत आणि समावेशक विकास — आजच्या कल्पनांतून उद्याचा महाराष्ट्र.' },
  },
] as const;

export const DOM: Record<string, {
  ic: string;
  c: string;
  en: { n: string; i: string; f: Array<[string, string]> };
  mr: { n: string; i: string; f: Array<[string, string]> };
}> = {
  ai: {
    ic: 'cpu',
    c: '#6C4CF5',
    en: {
      n: 'Artificial Intelligence',
      i: 'Build and test AI models on shared GPU compute, curated government datasets and expert mentorship.',
      f: [
        ['Governance & citizen services', 'AI that makes public services faster and simpler to use.'],
        ['Marathi & Indic language AI', 'Speech, translation and chat in the languages people speak.'],
        ['Computer vision', 'Seeing roads, crops, water bodies and infrastructure at scale.'],
        ['Responsible AI', 'Fair, explainable and privacy-preserving systems.'],
      ],
    },
    mr: {
      n: 'कृत्रिम बुद्धिमत्ता (AI)',
      i: 'सामायिक GPU संगणन, निवडक शासकीय डेटासेट आणि तज्ज्ञ मार्गदर्शनासह AI मॉडेल्स तयार करा आणि तपासा.',
      f: [
        ['शासन व नागरी सेवा', 'सार्वजनिक सेवा जलद आणि सोप्या करणारी AI.'],
        ['मराठी व भारतीय भाषा AI', 'लोक बोलतात त्या भाषांमध्ये भाषण, भाषांतर आणि संवाद.'],
        ['संगणकीय दृष्टी (Computer Vision)', 'रस्ते, पिके, जलस्रोत आणि पायाभूत सुविधांचे मोठ्या प्रमाणावर निरीक्षण.'],
        ['जबाबदार AI', 'न्याय्य, स्पष्टीकरणक्षम आणि गोपनीयता जपणाऱ्या प्रणाली.'],
      ],
    },
  },
  technology: {
    ic: 'code',
    c: '#1E7FD8',
    en: {
      n: 'Technology',
      i: 'From IoT to cloud to cybersecurity — prototype deep-tech solutions in shared labs with expert support.',
      f: [
        ['IoT & smart infrastructure', 'Sensors and connected systems for cities and villages.'],
        ['Digital public infrastructure', 'Open, interoperable platforms for government services.'],
        ['Cybersecurity', 'Protecting citizens, data and critical systems.'],
        ['Robotics, drones & materials', 'Automation, mapping, inspection and sustainable materials.'],
      ],
    },
    mr: {
      n: 'तंत्रज्ञान',
      i: 'IoT पासून क्लाउड आणि सायबर सुरक्षेपर्यंत — तज्ज्ञांच्या साहाय्याने सामायिक प्रयोगशाळांमध्ये डीप-टेक उपायांचे प्रोटोटाइप तयार करा.',
      f: [
        ['IoT व स्मार्ट पायाभूत सुविधा', 'शहरे आणि गावांसाठी सेन्सर्स व जोडलेल्या प्रणाली.'],
        ['डिजिटल सार्वजनिक पायाभूत सुविधा', 'शासकीय सेवांसाठी खुली, परस्पर-सुसंगत व्यासपीठे.'],
        ['सायबर सुरक्षा', 'नागरिक, डेटा आणि महत्त्वाच्या प्रणालींचे संरक्षण.'],
        ['रोबोटिक्स, ड्रोन व साहित्य', 'स्वयंचलन, नकाशांकन, तपासणी आणि शाश्वत साहित्य.'],
      ],
    },
  },
  agriculture: {
    ic: 'wheat',
    c: '#2E9B4E',
    en: {
      n: 'Agriculture',
      i: "Technology for Maharashtra's farmers — from soil to market.",
      f: [
        ['Precision farming & soil health', 'Data-driven inputs for better yield at lower cost.'],
        ['Weather & crop advisory', 'Timely, local advice in Marathi for every farmer.'],
        ['Water & irrigation', 'Smarter use of every drop in drought-prone regions.'],
        ['Farm-to-market supply chains', 'Better prices, less wastage, direct market access.'],
      ],
    },
    mr: {
      n: 'कृषी',
      i: 'महाराष्ट्रातील शेतकऱ्यांसाठी तंत्रज्ञान — मातीपासून बाजारपेठेपर्यंत.',
      f: [
        ['अचूक शेती व मृदा आरोग्य', 'कमी खर्चात अधिक उत्पादनासाठी डेटा-आधारित निविष्ठा.'],
        ['हवामान व पीक सल्ला', 'प्रत्येक शेतकऱ्यासाठी मराठीत वेळेवर, स्थानिक सल्ला.'],
        ['जल व सिंचन व्यवस्थापन', 'दुष्काळप्रवण भागात प्रत्येक थेंबाचा कार्यक्षम वापर.'],
        ['शेत ते बाजार पुरवठा साखळी', 'चांगला भाव, कमी नासाडी, थेट बाजारपेठ.'],
      ],
    },
  },
  healthcare: {
    ic: 'heart',
    c: '#E0464C',
    en: {
      n: 'Healthcare',
      i: 'Accessible, affordable care for every district — with a special focus on rural Maharashtra.',
      f: [
        ['AI-assisted diagnostics', 'Early screening tools for primary health centres.'],
        ['Rural & tele-health', 'Bringing specialists to villages through technology.'],
        ['Maternal & child health', 'Tracking and support for mothers and newborns.'],
        ['Health awareness', 'Reaching rural communities with the right information.'],
      ],
    },
    mr: {
      n: 'आरोग्य सेवा',
      i: 'प्रत्येक जिल्ह्यासाठी सुलभ आणि परवडणारी आरोग्य सेवा — ग्रामीण महाराष्ट्रावर विशेष भर.',
      f: [
        ['AI-आधारित निदान', 'प्राथमिक आरोग्य केंद्रांसाठी लवकर तपासणीची साधने.'],
        ['ग्रामीण व टेली-आरोग्य', 'तंत्रज्ञानाद्वारे तज्ज्ञ डॉक्टर गावांपर्यंत.'],
        ['माता व बाल आरोग्य', 'माता आणि नवजात बालकांसाठी मागोवा व सहाय्य.'],
        ['आरोग्य जनजागृती', 'ग्रामीण समुदायांपर्यंत योग्य माहिती पोहोचवणे.'],
      ],
    },
  },
  education: {
    ic: 'cap',
    c: '#D9730D',
    en: {
      n: 'Education',
      i: 'Learning that reaches every child and builds every skill.',
      f: [
        ['Marathi-first digital learning', 'Quality content in the mother tongue.'],
        ['Skilling & employability', 'Industry-aligned skills for young people.'],
        ['Tools for teachers', 'Less paperwork, more teaching.'],
        ['Inclusive learning', 'Accessible learning for every learner.'],
      ],
    },
    mr: {
      n: 'शिक्षण',
      i: 'प्रत्येक मुलापर्यंत पोहोचणारे आणि प्रत्येक कौशल्य घडवणारे शिक्षण.',
      f: [
        ['मराठी-प्रथम डिजिटल शिक्षण', 'मातृभाषेत दर्जेदार शैक्षणिक साहित्य.'],
        ['कौशल्य विकास व रोजगारक्षमता', 'युवकांसाठी उद्योगाभिमुख कौशल्ये.'],
        ['शिक्षकांसाठी साधने', 'कमी कागदपत्रे, अधिक अध्यापन.'],
        ['समावेशक शिक्षण', 'प्रत्येक विद्यार्थ्यासाठी सुलभ शिक्षण.'],
      ],
    },
  },
};

export const PROVIDES: Array<[string, string]> = [
  ['Help you understand real industry problems', 'उद्योगातील खऱ्या समस्या समजून घेण्यास मदत'],
  ['Mentoring from academia and industry', 'शैक्षणिक संस्था व उद्योगातील तज्ज्ञांचे मार्गदर्शन'],
  ['Labs, testing, and research support', 'प्रयोगशाळा, चाचणी आणि संशोधन सहाय्य'],
  ['One platform from start to finish', 'सुरुवातीपासून शेवटपर्यंत एकच व्यासपीठ'],
  ['A route to pilot and adoption', 'पायलट आणि अंमलबजावणीपर्यंतचा मार्ग'],
];

export const FAC: Array<[string, string, string]> = [
  ['cpu', 'GPU / cloud compute credits', 'GPU / क्लाउड संगणन क्रेडिट्स'],
  ['flask', 'Prototyping & fabrication labs', 'प्रोटोटाइपिंग व फॅब्रिकेशन प्रयोगशाळा'],
  ['chart', 'Datasets & sandbox APIs', 'डेटासेट व सँडबॉक्स APIs'],
  ['users', 'Mentors & domain experts', 'मार्गदर्शक व क्षेत्र तज्ज्ञ'],
  ['landmark', 'Pilots with government departments', 'शासकीय विभागांसोबत पायलट'],
  ['shield', 'IP & incubation support', 'IP व इन्क्युबेशन सहाय्य'],
];

export const PILLARS: Array<[string, string, string, string, string]> = [
  ['building', 'Industry', 'उद्योग', 'Companies, MSMEs, startups and CSR partners bringing real problems, expertise and market access.', 'कंपन्या, MSMEs, स्टार्टअप्स आणि CSR भागीदार — खऱ्या समस्या, कौशल्य आणि बाजारपेठ घेऊन येतात.'],
  ['users', 'Community', 'समुदाय', 'Citizens, innovators, NGOs and local groups who identify the problems worth solving and use the solutions.', 'नागरिक, नवोन्मेषक, स्वयंसेवी संस्था आणि स्थानिक गट — सोडवण्याजोग्या समस्या ओळखतात आणि उपाय वापरतात.'],
  ['landmark', 'Government', 'शासन', 'Government departments enabling pilots, policy support and statewide adoption.', 'शासकीय विभाग — पायलट, धोरणात्मक पाठबळ आणि राज्यव्यापी अंमलबजावणी.'],
  ['cap', 'Universities', 'विद्यापीठे', 'Universities, colleges and research institutes contributing talent, research and laboratories.', 'विद्यापीठे, महाविद्यालये आणि संशोधन संस्था — प्रतिभा, संशोधन आणि प्रयोगशाळा.'],
];

export const HACKS = [
  {
    id: 'biodegradable-packaging',
    mentorChoice: false,
    dom: 'technology',
    st: 'soon' as const,
    en: {
      n: 'Legrand-HiiVE Sustainable Packaging Solutions Challenge',
      d: 'The objective is to develop fossil-free, indigenous, bio-based, compostable, and biodegradable packaging materials as sustainable alternatives to conventional single-use plastics.',
      who: 'Universities, nodal centres, MSMEs, researchers and startups',
      when: 'Phase 1 opens November 2026',
      ph: ['Phase 1 · Ideas & solution decks', 'Phase 2 · 1-year prototype', 'Phase 3 · Top 4 & final selection'],
    },
    mr: {
      n: 'लेग्रँड-HiiVE शाश्वत पॅकेजिंग उपाय आव्हान',
      d: 'पारंपरिक एकदाच वापरल्या जाणाऱ्या (सिंगल-यूज) प्लास्टिकला शाश्वत पर्याय म्हणून जीवाश्म-इंधनमुक्त, स्वदेशी, जैव-आधारित, कंपोस्टेबल आणि जैवविघटनशील पॅकेजिंग साहित्य विकसित करणे हे उद्दिष्ट आहे.',
      who: 'विद्यापीठे, नोडल केंद्रे, MSMEs, संशोधक आणि स्टार्टअप्स',
      when: 'टप्पा 1 नोव्हेंबर 2026 मध्ये सुरू',
      ph: ['टप्पा 1 · कल्पना व सोल्यूशन डेक', 'टप्पा 2 · 1 वर्षात प्रोटोटाइप', 'टप्पा 3 · अंतिम 4 व निवड'],
    },
  },
  {
    id: 'rural-health-ai',
    mentorChoice: true,
    dom: 'healthcare',
    st: 'open' as const,
    en: {
      n: 'AI for Rural Healthcare Systems Challenge',
      d: 'Build AI solutions that improve healthcare awareness and delivery in rural Maharashtra.',
      who: 'Universities, startups and researchers',
      when: 'Dates to be announced',
      ph: ['Register', 'Idea submission', 'Shortlist', 'Build at HiiVE', 'Demo day'],
    },
    mr: {
      n: 'ग्रामीण आरोग्य प्रणालींसाठी AI आव्हान',
      d: 'ग्रामीण महाराष्ट्रातील आरोग्य जनजागृती आणि सेवा सुधारणारे AI उपाय तयार करा.',
      who: 'विद्यापीठे, स्टार्टअप्स आणि संशोधक',
      when: 'तारखा लवकरच जाहीर होतील',
      ph: ['नोंदणी', 'कल्पना सादरीकरण', 'निवड यादी', 'HiiVE मध्ये निर्मिती', 'डेमो डे'],
    },
  },
];

export const hackEn = (id: string) => HACKS.find((h) => h.id === id)?.en.n || id;
export const hackShort = (id: string) =>
  id === 'biodegradable-packaging' ? 'Legrand Packaging' : 'AI Rural Health';

export const DIST: Array<[string, string]> = [
  ['Ahilyanagar', 'अहिल्यानगर'], ['Akola', 'अकोला'], ['Amravati', 'अमरावती'], ['Beed', 'बीड'],
  ['Bhandara', 'भंडारा'], ['Buldhana', 'बुलढाणा'], ['Chandrapur', 'चंद्रपूर'],
  ['Chhatrapati Sambhajinagar', 'छत्रपती संभाजीनगर'], ['Dharashiv', 'धाराशिव'], ['Dhule', 'धुळे'],
  ['Gadchiroli', 'गडचिरोली'], ['Gondia', 'गोंदिया'], ['Hingoli', 'हिंगोली'], ['Jalgaon', 'जळगाव'],
  ['Jalna', 'जालना'], ['Kolhapur', 'कोल्हापूर'], ['Latur', 'लातूर'], ['Mumbai City', 'मुंबई शहर'],
  ['Mumbai Suburban', 'मुंबई उपनगर'], ['Nagpur', 'नागपूर'], ['Nanded', 'नांदेड'], ['Nandurbar', 'नंदुरबार'],
  ['Nashik', 'नाशिक'], ['Palghar', 'पालघर'], ['Parbhani', 'परभणी'], ['Pune', 'पुणे'],
  ['Raigad', 'रायगड'], ['Ratnagiri', 'रत्नागिरी'], ['Sangli', 'सांगली'], ['Satara', 'सातारा'],
  ['Sindhudurg', 'सिंधुदुर्ग'], ['Solapur', 'सोलापूर'], ['Thane', 'ठाणे'], ['Wardha', 'वर्धा'],
  ['Washim', 'वाशिम'], ['Yavatmal', 'यवतमाळ'],
];

export const STATES: Array<[string, string, string]> = [
  ['Andhra Pradesh', 'आंध्र प्रदेश', '5'],
  ['Arunachal Pradesh', 'अरुणाचल प्रदेश', '7'],
  ['Assam', 'आसाम', '7'],
  ['Bihar', 'बिहार', '8'],
  ['Chhattisgarh', 'छत्तीसगड', '4'],
  ['Goa', 'गोवा', '4'],
  ['Gujarat', 'गुजरात', '3'],
  ['Haryana', 'हरियाणा', '1'],
  ['Himachal Pradesh', 'हिमाचल प्रदेश', '1'],
  ['Jharkhand', 'झारखंड', '8'],
  ['Karnataka', 'कर्नाटक', '5'],
  ['Kerala', 'केरळ', '6'],
  ['Madhya Pradesh', 'मध्य प्रदेश', '4'],
  ['Maharashtra', 'महाराष्ट्र', '4'],
  ['Manipur', 'मणिपूर', '7'],
  ['Meghalaya', 'मेघालय', '7'],
  ['Mizoram', 'मिझोरम', '7'],
  ['Nagaland', 'नागालँड', '7'],
  ['Odisha', 'ओडिशा', '7'],
  ['Punjab', 'पंजाब', '1'],
  ['Rajasthan', 'राजस्थान', '3'],
  ['Sikkim', 'सिक्कीम', '7'],
  ['Tamil Nadu', 'तमिळनाडू', '6'],
  ['Telangana', 'तेलंगणा', '5'],
  ['Tripura', 'त्रिपुरा', '7'],
  ['Uttar Pradesh', 'उत्तर प्रदेश', '2'],
  ['Uttarakhand', 'उत्तराखंड', '2'],
  ['West Bengal', 'पश्चिम बंगाल', '7'],
  ['Andaman and Nicobar Islands', 'अंदमान आणि निकोबार बेटे', '7'],
  ['Chandigarh', 'चंदीगड', '1'],
  ['Dadra and Nagar Haveli and Daman and Diu', 'दादरा आणि नगर हवेली व दमण आणि दीव', '3'],
  ['Delhi', 'दिल्ली', '1'],
  ['Jammu and Kashmir', 'जम्मू आणि काश्मीर', '1'],
  ['Ladakh', 'लडाख', '1'],
  ['Lakshadweep', 'लक्षद्वीप', '6'],
  ['Puducherry', 'पुदुच्चेरी', '6'],
];

export const DISTRICTS: Record<string, string[]> = {
  'Andhra Pradesh': ['Alluri Sitharama Raju', 'Anakapalli', 'Ananthapuramu', 'Annamayya', 'Bapatla', 'Chittoor', 'Dr. B.R. Ambedkar Konaseema', 'East Godavari', 'Eluru', 'Guntur', 'Kakinada', 'Krishna', 'Kurnool', 'Nandyal', 'NTR', 'Palnadu', 'Parvathipuram Manyam', 'Prakasam', 'Sri Potti Sriramulu Nellore', 'Sri Sathya Sai', 'Srikakulam', 'Tirupati', 'Visakhapatnam', 'Vizianagaram', 'West Godavari', 'YSR Kadapa'],
  'Arunachal Pradesh': ['Anjaw', 'Changlang', 'Dibang Valley', 'East Kameng', 'East Siang', 'Kamle', 'Kra Daadi', 'Kurung Kumey', 'Lepa Rada', 'Lohit', 'Longding', 'Lower Dibang Valley', 'Lower Siang', 'Lower Subansiri', 'Namsai', 'Pakke Kessang', 'Papum Pare', 'Shi Yomi', 'Siang', 'Tawang', 'Tirap', 'Upper Siang', 'Upper Subansiri', 'West Kameng', 'West Siang'],
  Assam: ['Baksa', 'Barpeta', 'Biswanath', 'Bongaigaon', 'Cachar', 'Charaideo', 'Chirang', 'Darrang', 'Dhemaji', 'Dhubri', 'Dibrugarh', 'Dima Hasao', 'Goalpara', 'Golaghat', 'Hailakandi', 'Hojai', 'Jorhat', 'Kamrup', 'Kamrup Metropolitan', 'Karbi Anglong', 'Karimganj', 'Kokrajhar', 'Lakhimpur', 'Majuli', 'Morigaon', 'Nagaon', 'Nalbari', 'Sivasagar', 'Sonitpur', 'South Salmara-Mankachar', 'Tamulpur', 'Tinsukia', 'Udalguri', 'West Karbi Anglong'],
  Bihar: ['Araria', 'Arwal', 'Aurangabad', 'Banka', 'Begusarai', 'Bhagalpur', 'Bhojpur', 'Buxar', 'Darbhanga', 'East Champaran', 'Gaya', 'Gopalganj', 'Jamui', 'Jehanabad', 'Kaimur', 'Katihar', 'Khagaria', 'Kishanganj', 'Lakhisarai', 'Madhepura', 'Madhubani', 'Munger', 'Muzaffarpur', 'Nalanda', 'Nawada', 'Patna', 'Purnia', 'Rohtas', 'Saharsa', 'Samastipur', 'Saran', 'Sheikhpura', 'Sheohar', 'Sitamarhi', 'Siwan', 'Supaul', 'Vaishali', 'West Champaran'],
  Chhattisgarh: ['Balod', 'Baloda Bazar', 'Balrampur', 'Bastar', 'Bemetara', 'Bijapur', 'Bilaspur', 'Dantewada', 'Dhamtari', 'Durg', 'Gariaband', 'Gaurela-Pendra-Marwahi', 'Janjgir-Champa', 'Jashpur', 'Kabirdham', 'Kanker', 'Khairagarh-Chhuikhadan-Gandai', 'Kondagaon', 'Korba', 'Koriya', 'Mahasamund', 'Manendragarh-Chirmiri-Bharatpur', 'Mohla-Manpur-Ambagarh Chowki', 'Mungeli', 'Narayanpur', 'Raigarh', 'Raipur', 'Rajnandgaon', 'Sakti', 'Sarangarh-Bilaigarh', 'Sukma', 'Surajpur', 'Surguja'],
  Goa: ['North Goa', 'South Goa'],
  Gujarat: ['Ahmedabad', 'Amreli', 'Anand', 'Aravalli', 'Banaskantha', 'Bharuch', 'Bhavnagar', 'Botad', 'Chhota Udaipur', 'Dahod', 'Dang', 'Devbhoomi Dwarka', 'Gandhinagar', 'Gir Somnath', 'Jamnagar', 'Junagadh', 'Kheda', 'Kutch', 'Mahisagar', 'Mehsana', 'Morbi', 'Narmada', 'Navsari', 'Panchmahal', 'Patan', 'Porbandar', 'Rajkot', 'Sabarkantha', 'Surat', 'Surendranagar', 'Tapi', 'Vadodara', 'Valsad'],
  Haryana: ['Ambala', 'Bhiwani', 'Charkhi Dadri', 'Faridabad', 'Fatehabad', 'Gurugram', 'Hisar', 'Jhajjar', 'Jind', 'Kaithal', 'Karnal', 'Kurukshetra', 'Mahendragarh', 'Nuh', 'Palwal', 'Panchkula', 'Panipat', 'Rewari', 'Rohtak', 'Sirsa', 'Sonipat', 'Yamunanagar'],
  'Himachal Pradesh': ['Bilaspur', 'Chamba', 'Hamirpur', 'Kangra', 'Kinnaur', 'Kullu', 'Lahaul and Spiti', 'Mandi', 'Shimla', 'Sirmaur', 'Solan', 'Una'],
  Jharkhand: ['Bokaro', 'Chatra', 'Deoghar', 'Dhanbad', 'Dumka', 'East Singhbhum', 'Garhwa', 'Giridih', 'Godda', 'Gumla', 'Hazaribag', 'Jamtara', 'Khunti', 'Koderma', 'Latehar', 'Lohardaga', 'Pakur', 'Palamu', 'Ramgarh', 'Ranchi', 'Sahibganj', 'Seraikela Kharsawan', 'Simdega', 'West Singhbhum'],
  Karnataka: ['Bagalkote', 'Ballari', 'Belagavi', 'Bengaluru Rural', 'Bengaluru Urban', 'Bidar', 'Chamarajanagar', 'Chikkaballapura', 'Chikkamagaluru', 'Chitradurga', 'Dakshina Kannada', 'Davanagere', 'Dharwad', 'Gadag', 'Hassan', 'Haveri', 'Kalaburagi', 'Kodagu', 'Kolar', 'Koppal', 'Mandya', 'Mysuru', 'Raichur', 'Ramanagara', 'Shivamogga', 'Tumakuru', 'Udupi', 'Uttara Kannada', 'Vijayanagara', 'Vijayapura', 'Yadgir'],
  Kerala: ['Alappuzha', 'Ernakulam', 'Idukki', 'Kannur', 'Kasaragod', 'Kollam', 'Kottayam', 'Kozhikode', 'Malappuram', 'Palakkad', 'Pathanamthitta', 'Thiruvananthapuram', 'Thrissur', 'Wayanad'],
  'Madhya Pradesh': ['Agar Malwa', 'Alirajpur', 'Anuppur', 'Ashoknagar', 'Balaghat', 'Barwani', 'Betul', 'Bhind', 'Bhopal', 'Burhanpur', 'Chhatarpur', 'Chhindwara', 'Damoh', 'Datia', 'Dewas', 'Dhar', 'Dindori', 'Guna', 'Gwalior', 'Harda', 'Hoshangabad', 'Indore', 'Jabalpur', 'Jhabua', 'Katni', 'Khandwa', 'Khargone', 'Maihar', 'Mandla', 'Mandsaur', 'Mauganj', 'Morena', 'Narsinghpur', 'Neemuch', 'Niwari', 'Pandhurna', 'Panna', 'Raisen', 'Rajgarh', 'Ratlam', 'Rewa', 'Sagar', 'Satna', 'Sehore', 'Seoni', 'Shahdol', 'Shajapur', 'Sheopur', 'Shivpuri', 'Sidhi', 'Singrauli', 'Tikamgarh', 'Ujjain', 'Umaria', 'Vidisha'],
  Maharashtra: DIST.map(([en]) => en),
  Manipur: ['Bishnupur', 'Chandel', 'Churachandpur', 'Imphal East', 'Imphal West', 'Jiribam', 'Kakching', 'Kamjong', 'Kangpokpi', 'Noney', 'Pherzawl', 'Senapati', 'Tamenglong', 'Tengnoupal', 'Thoubal', 'Ukhrul'],
  Meghalaya: ['East Garo Hills', 'East Jaintia Hills', 'East Khasi Hills', 'Eastern West Khasi Hills', 'North Garo Hills', 'Ri-Bhoi', 'South Garo Hills', 'South West Garo Hills', 'South West Khasi Hills', 'West Garo Hills', 'West Jaintia Hills', 'West Khasi Hills'],
  Mizoram: ['Aizawl', 'Champhai', 'Hnahthial', 'Khawzawl', 'Kolasib', 'Lawngtlai', 'Lunglei', 'Mamit', 'Saitual', 'Serchhip', 'Siaha'],
  Nagaland: ['Chumoukedima', 'Dimapur', 'Kiphire', 'Kohima', 'Longleng', 'Mokokchung', 'Mon', 'Niuland', 'Noklak', 'Peren', 'Phek', 'Shamator', 'Tseminyu', 'Tuensang', 'Wokha', 'Zunheboto'],
  Odisha: ['Angul', 'Balangir', 'Balasore', 'Bargarh', 'Bhadrak', 'Boudh', 'Cuttack', 'Deogarh', 'Dhenkanal', 'Gajapati', 'Ganjam', 'Jagatsinghpur', 'Jajpur', 'Jharsuguda', 'Kalahandi', 'Kandhamal', 'Kendrapara', 'Kendujhar', 'Khordha', 'Koraput', 'Malkangiri', 'Mayurbhanj', 'Nabarangpur', 'Nayagarh', 'Nuapada', 'Puri', 'Rayagada', 'Sambalpur', 'Subarnapur', 'Sundargarh'],
  Punjab: ['Amritsar', 'Barnala', 'Bathinda', 'Faridkot', 'Fatehgarh Sahib', 'Fazilka', 'Ferozepur', 'Gurdaspur', 'Hoshiarpur', 'Jalandhar', 'Kapurthala', 'Ludhiana', 'Malerkotla', 'Mansa', 'Moga', 'Muktsar', 'Pathankot', 'Patiala', 'Rupnagar', 'SAS Nagar (Mohali)', 'Sangrur', 'SBS Nagar', 'Tarn Taran'],
  Rajasthan: ['Ajmer', 'Alwar', 'Anupgarh', 'Balotra', 'Banswara', 'Baran', 'Barmer', 'Beawar', 'Bharatpur', 'Bhilwara', 'Bikaner', 'Bundi', 'Chittorgarh', 'Churu', 'Dausa', 'Deeg', 'Dholpur', 'Didwana-Kuchaman', 'Dudu', 'Dungarpur', 'Gangapur City', 'Hanumangarh', 'Jaipur', 'Jaipur Rural', 'Jaisalmer', 'Jalore', 'Jhalawar', 'Jhunjhunu', 'Jodhpur', 'Jodhpur Rural', 'Karauli', 'Kekri', 'Khairthal-Tijara', 'Kota', 'Kotputli-Behror', 'Nagaur', 'Neem Ka Thana', 'Pali', 'Phalodi', 'Pratapgarh', 'Rajsamand', 'Salumbar', 'Sanchore', 'Sawai Madhopur', 'Shahpura', 'Sikar', 'Sirohi', 'Sri Ganganagar', 'Tonk', 'Udaipur'],
  Sikkim: ['Gangtok', 'Gyalshing', 'Mangan', 'Namchi', 'Pakyong', 'Soreng'],
  'Tamil Nadu': ['Ariyalur', 'Chengalpattu', 'Chennai', 'Coimbatore', 'Cuddalore', 'Dharmapuri', 'Dindigul', 'Erode', 'Kallakurichi', 'Kancheepuram', 'Kanniyakumari', 'Karur', 'Krishnagiri', 'Madurai', 'Mayiladuthurai', 'Nagapattinam', 'Namakkal', 'Nilgiris', 'Perambalur', 'Pudukkottai', 'Ramanathapuram', 'Ranipet', 'Salem', 'Sivaganga', 'Tenkasi', 'Thanjavur', 'Theni', 'Thoothukudi', 'Tiruchirappalli', 'Tirunelveli', 'Tirupathur', 'Tiruppur', 'Tiruvallur', 'Tiruvannamalai', 'Tiruvarur', 'Vellore', 'Viluppuram', 'Virudhunagar'],
  Telangana: ['Adilabad', 'Bhadradri Kothagudem', 'Hanumakonda', 'Hyderabad', 'Jagtial', 'Jangaon', 'Jayashankar Bhupalpally', 'Jogulamba Gadwal', 'Kamareddy', 'Karimnagar', 'Khammam', 'Kumuram Bheem Asifabad', 'Mahabubabad', 'Mahabubnagar', 'Mancherial', 'Medak', 'Medchal-Malkajgiri', 'Mulugu', 'Nagarkurnool', 'Nalgonda', 'Narayanpet', 'Nirmal', 'Nizamabad', 'Peddapalli', 'Rajanna Sircilla', 'Rangareddy', 'Sangareddy', 'Siddipet', 'Suryapet', 'Vikarabad', 'Wanaparthy', 'Warangal', 'Yadadri Bhuvanagiri'],
  Tripura: ['Dhalai', 'Gomati', 'Khowai', 'North Tripura', 'Sepahijala', 'South Tripura', 'Unakoti', 'West Tripura'],
  'Uttar Pradesh': ['Agra', 'Aligarh', 'Ambedkar Nagar', 'Amethi', 'Amroha', 'Auraiya', 'Ayodhya', 'Azamgarh', 'Baghpat', 'Bahraich', 'Ballia', 'Balrampur', 'Banda', 'Barabanki', 'Bareilly', 'Basti', 'Bhadohi', 'Bijnor', 'Budaun', 'Bulandshahr', 'Chandauli', 'Chitrakoot', 'Deoria', 'Etah', 'Etawah', 'Farrukhabad', 'Fatehpur', 'Firozabad', 'Gautam Buddha Nagar', 'Ghaziabad', 'Ghazipur', 'Gonda', 'Gorakhpur', 'Hamirpur', 'Hapur', 'Hardoi', 'Hathras', 'Jalaun', 'Jaunpur', 'Jhansi', 'Kannauj', 'Kanpur Dehat', 'Kanpur Nagar', 'Kasganj', 'Kaushambi', 'Kheri', 'Kushinagar', 'Lalitpur', 'Lucknow', 'Maharajganj', 'Mahoba', 'Mainpuri', 'Mathura', 'Mau', 'Meerut', 'Mirzapur', 'Moradabad', 'Muzaffarnagar', 'Pilibhit', 'Pratapgarh', 'Prayagraj', 'Raebareli', 'Rampur', 'Saharanpur', 'Sambhal', 'Sant Kabir Nagar', 'Shahjahanpur', 'Shamli', 'Shravasti', 'Siddharthnagar', 'Sitapur', 'Sonbhadra', 'Sultanpur', 'Unnao', 'Varanasi'],
  Uttarakhand: ['Almora', 'Bageshwar', 'Chamoli', 'Champawat', 'Dehradun', 'Haridwar', 'Nainital', 'Pauri Garhwal', 'Pithoragarh', 'Rudraprayag', 'Tehri Garhwal', 'Udham Singh Nagar', 'Uttarkashi'],
  'West Bengal': ['Alipurduar', 'Bankura', 'Birbhum', 'Cooch Behar', 'Dakshin Dinajpur', 'Darjeeling', 'Hooghly', 'Howrah', 'Jalpaiguri', 'Jhargram', 'Kalimpong', 'Kolkata', 'Malda', 'Murshidabad', 'Nadia', 'North 24 Parganas', 'Paschim Bardhaman', 'Paschim Medinipur', 'Purba Bardhaman', 'Purba Medinipur', 'Purulia', 'South 24 Parganas', 'Uttar Dinajpur'],
  'Andaman and Nicobar Islands': ['Nicobar', 'North and Middle Andaman', 'South Andaman'],
  Chandigarh: ['Chandigarh'],
  'Dadra and Nagar Haveli and Daman and Diu': ['Dadra and Nagar Haveli', 'Daman', 'Diu'],
  Delhi: ['Central Delhi', 'East Delhi', 'New Delhi', 'North Delhi', 'North East Delhi', 'North West Delhi', 'Shahdara', 'South Delhi', 'South East Delhi', 'South West Delhi', 'West Delhi'],
  'Jammu and Kashmir': ['Anantnag', 'Bandipora', 'Baramulla', 'Budgam', 'Doda', 'Ganderbal', 'Jammu', 'Kathua', 'Kishtwar', 'Kulgam', 'Kupwara', 'Poonch', 'Pulwama', 'Rajouri', 'Ramban', 'Reasi', 'Samba', 'Shopian', 'Srinagar', 'Udhampur'],
  Ladakh: ['Kargil', 'Leh'],
  Lakshadweep: ['Lakshadweep'],
  Puducherry: ['Karaikal', 'Mahe', 'Puducherry', 'Yanam'],
};

export const ID_TYPES: Array<[string, string, string]> = [
  ['aadhaar', 'Aadhaar card (masked — only last 4 digits visible)', 'आधार कार्ड (मास्क्ड — फक्त शेवटचे ४ अंक दिसणारे)'],
  ['voter', 'Voter ID (EPIC)', 'मतदार ओळखपत्र (EPIC)'],
  ['passport', 'Indian passport', 'भारतीय पासपोर्ट'],
  ['dl', 'Driving licence (Maharashtra)', 'वाहन चालक परवाना (महाराष्ट्र)'],
  ['domicile', 'Maharashtra domicile certificate', 'महाराष्ट्र अधिवास प्रमाणपत्र'],
  ['pan', 'PAN card (also needs a Maharashtra address proof)', 'पॅन कार्ड (सोबत महाराष्ट्र पत्त्याचा पुरावा आवश्यक)'],
];

export const PREV_TYPES: Array<[string, string, string]> = [
  ['work_deck', 'Previously done work deck', 'पूर्वी केलेल्या कामाचा डेक'],
  ['resume', 'Resume / CV', 'रेझ्युमे / CV'],
  ['company_profile', 'Company profile', 'कंपनी प्रोफाइल'],
  ['catalogue', 'Company catalogue', 'कंपनी कॅटलॉग'],
  ['research', 'Previous research deck or paper', 'पूर्वीचा संशोधन डेक किंवा शोधनिबंध'],
];

export const PW_TYPES: Array<[string, string, string]> = [
  ['project', 'Project / pilot', 'प्रकल्प / पायलट'],
  ['research', 'Research paper', 'संशोधन निबंध'],
  ['publication', 'Publication / patent', 'प्रकाशन / पेटंट'],
  ['product', 'Commercial product', 'व्यावसायिक उत्पादन'],
];

export const QUESTIONS: Record<string, Array<[string, string]>> = {
  'biodegradable-packaging': [
    ['Why does your team want to take part in the Legrand-HiiVE Sustainable Packaging Solutions Challenge?', 'तुमच्या संघाला लेग्रँड-HiiVE शाश्वत पॅकेजिंग उपाय आव्हान मध्ये का सहभागी व्हायचे आहे?'],
    ['What experience does your team have with materials, polymers or packaging?', 'साहित्य, पॉलिमर किंवा पॅकेजिंग या क्षेत्रात तुमच्या संघाला कोणता अनुभव आहे?'],
    ['What makes your solution better than the biodegradable packaging available today?', 'आज उपलब्ध असलेल्या जैवविघटनशील पॅकेजिंगपेक्षा तुमचा उपाय कसा चांगला आहे?'],
    ['How will you prove more than 90% biodegradability? Which tests or labs will you use?', '९०% पेक्षा जास्त जैवविघटनशीलता तुम्ही कशी सिद्ध कराल? कोणत्या चाचण्या किंवा प्रयोगशाळा वापराल?'],
    ['How can your solution be made at scale in India, and how will its cost compare with current plastic packaging?', 'तुमचा उपाय भारतात मोठ्या प्रमाणावर कसा तयार करता येईल, आणि त्याचा खर्च सध्याच्या प्लास्टिक पॅकेजिंगच्या तुलनेत कसा असेल?'],
    ['What support do you need from HiiVE and Legrand (labs, testing, mentoring)?', 'HiiVE आणि लेग्रँडकडून तुम्हाला कोणते सहाय्य हवे आहे (प्रयोगशाळा, चाचणी, मार्गदर्शन)?'],
  ],
  'rural-health-ai': [
    ['Why does your team want to take part in this hackathon?', 'तुमच्या संघाला या हॅकेथॉनमध्ये का सहभागी व्हायचे आहे?'],
    ['Which rural health problem have you seen first-hand, and who is most affected?', 'ग्रामीण आरोग्याची कोणती समस्या तुम्ही प्रत्यक्ष पाहिली आहे, आणि तिचा सर्वाधिक फटका कोणाला बसतो?'],
    ["What data will your solution need, and how will you protect patients' privacy?", 'तुमच्या उपायाला कोणता डेटा लागेल, आणि रुग्णांची गोपनीयता तुम्ही कशी जपाल?'],
    ['How will your solution work with poor internet and for people who speak only Marathi?', 'कमकुवत इंटरनेटमध्ये आणि फक्त मराठी बोलणाऱ्या लोकांसाठी तुमचा उपाय कसा काम करेल?'],
    ['How will you know your solution is working? What will you measure?', 'तुमचा उपाय काम करत आहे हे तुम्हाला कसे कळेल? तुम्ही काय मोजाल?'],
    ['What support do you need from HiiVE (data, computing, mentors, field access)?', 'HiiVE कडून तुम्हाला कोणते सहाय्य हवे आहे (डेटा, संगणन, मार्गदर्शक, प्रत्यक्ष क्षेत्रात प्रवेश)?'],
  ],
};

export const MN_EXP: Array<[string, string, string]> = [
  ['materials', 'Materials science and polymers', 'साहित्य विज्ञान व पॉलिमर'],
  ['packaging', 'Packaging design and testing', 'पॅकेजिंग डिझाइन व चाचणी'],
  ['manufacturing', 'Manufacturing and scale-up', 'उत्पादन व विस्तार'],
  ['sustainability', 'Sustainability and life-cycle assessment', 'शाश्वतता व जीवनचक्र मूल्यांकन'],
  ['regulatory', 'Standards, regulation and certification', 'मानके, नियमन व प्रमाणन'],
  ['ai', 'AI and machine learning', 'AI व मशीन लर्निंग'],
  ['data', 'Data science and analytics', 'डेटा सायन्स व विश्लेषण'],
  ['software', 'Software and mobile apps', 'सॉफ्टवेअर व मोबाइल ॲप्स'],
  ['health', 'Public health and clinical practice', 'सार्वजनिक आरोग्य व वैद्यकीय सेवा'],
  ['product', 'Product design and user research', 'उत्पादन डिझाइन व वापरकर्ता संशोधन'],
  ['business', 'Business model and go-to-market', 'व्यवसाय मॉडेल व बाजार प्रवेश'],
  ['ip', 'IP, patents and legal', 'IP, पेटंट व कायदा'],
  ['funding', 'Funding and investment', 'निधी व गुंतवणूक'],
];

export const MN_QUAL: Array<[string, string, string]> = [
  ['diploma', 'Diploma', 'पदविका'],
  ['bachelor', "Bachelor's degree", 'पदवी'],
  ['master', "Master's degree", 'पदव्युत्तर पदवी'],
  ['phd', 'PhD', 'पीएचडी'],
  ['postdoc', 'Post-doctoral research', 'पोस्ट-डॉक्टरल संशोधन'],
  ['other', 'Other', 'इतर'],
];

export const MN_ORGT: Array<[string, string, string]> = [
  ['academic', 'Academic institution / university', 'शैक्षणिक संस्था / विद्यापीठ'],
  ['research', 'Research institute / laboratory', 'संशोधन संस्था / प्रयोगशाळा'],
  ['central', 'Central government ministry / department', 'केंद्र शासन मंत्रालय / विभाग'],
  ['state', 'State government department', 'राज्य शासन विभाग'],
  ['psu', 'Public sector undertaking (PSU)', 'सार्वजनिक क्षेत्र उपक्रम (PSU)'],
  ['enterprise', 'Large enterprise', 'मोठा उद्योग'],
  ['msme', 'MSME', 'MSME'],
  ['startup', 'Startup', 'स्टार्टअप'],
  ['incubator', 'Incubator / accelerator', 'इनक्युबेटर / ॲक्सिलरेटर'],
  ['ngo', 'NGO / foundation', 'स्वयंसेवी संस्था / फाउंडेशन'],
  ['other', 'Other', 'इतर'],
];

export const MN_FREE: Array<[string, string, string]> = [
  ['consultant', 'Independent consultant', 'स्वतंत्र सल्लागार'],
  ['retired', 'Retired professional', 'निवृत्त व्यावसायिक'],
  ['self', 'Self-employed / entrepreneur', 'स्वयंरोजगार / उद्योजक'],
  ['other', 'Other', 'इतर'],
];

export const MN_MODE: Array<[string, string, string]> = [
  ['online', 'Online', 'ऑनलाइन'],
  ['inperson', 'In person at a HiiVE center', 'HiiVE केंद्रात प्रत्यक्ष'],
  ['both', 'Online and in person', 'ऑनलाइन व प्रत्यक्ष'],
];

export const MN_LANGS: Array<[string, string, string]> = [
  ['en', 'English', 'इंग्रजी'],
  ['mr', 'Marathi', 'मराठी'],
  ['hi', 'Hindi', 'हिंदी'],
];

export const MN_ST: Record<string, [string, string]> = {
  pending: ['Pending review', 'soon'],
  approved: ['Approved', 'open'],
  rejected: ['Rejected', 'bad'],
};

export const MN_REJ = [
  'Experience not relevant to the hackathon',
  'Documents could not be verified',
  'Conflict of interest with participating teams',
  'Incomplete application',
  'Other',
];

export const PARTNERS = [
  {
    id: 'legrand',
    name: 'Legrand',
    url: 'https://www.legrand.co.in/about-us',
    role: ['Industry partner, Legrand-HiiVE Sustainable Packaging Solutions Challenge', 'उद्योग भागीदार, लेग्रँड-HiiVE शाश्वत पॅकेजिंग उपाय आव्हान'] as [string, string],
    go: ['About Legrand', 'लेग्रँडविषयी'] as [string, string],
  },
  {
    id: 'new-partner',
    name: 'IHDL',
    url: 'https://ihdl.org/',
    role: null,
    go: ['About IHDL', 'IHDL विषयी'] as [string, string],
  },
  {
    id: 'iicare',
    name: 'IICARE Foundation',
    url: 'https://www.iicare.org/',
    role: null,
    go: ['About IICARE Foundation', 'IICARE फाउंडेशनविषयी'] as [string, string],
  },
  {
    id: 'shivaji',
    name: 'Shivaji University, Kolhapur',
    url: 'https://www.unishivaji.ac.in/online_portal/',
    role: null,
    go: ['About Shivaji University', 'शिवाजी विद्यापीठाविषयी'] as [string, string],
  },
  {
    id: 'dbatu',
    name: 'Dr. Babasaheb Ambedkar Technological University',
    url: 'https://dbatu.ac.in/',
    role: null,
    go: ['About DBATU', 'DBATU विषयी'] as [string, string],
  },
];
export const FAQ: Array<[string, string, string, string]> = [
  ['What is HiiVE?', 'HiiVE म्हणजे काय?', 'HiiVE brings its four pillars — Industry, Community, Government and Universities — together, and gives innovators the space and infrastructure to turn ideas into reality.', 'HiiVE उद्योग, समुदाय, शासन आणि विद्यापीठे या चार स्तंभांना एकत्र आणते आणि नवोन्मेषकांना कल्पना प्रत्यक्षात आणण्यासाठी जागा व पायाभूत सुविधा देतो.'],
  ['Who can participate?', 'कोण सहभागी होऊ शकते?', 'Individuals, students, researchers, scientists, startups, MSMEs and institutions working in AI, technology, agriculture, healthcare or education.', 'AI, तंत्रज्ञान, कृषी, आरोग्य किंवा शिक्षण क्षेत्रात काम करणाऱ्या व्यक्ती, विद्यार्थी, संशोधक, शास्त्रज्ञ, स्टार्टअप्स, MSMEs आणि संस्था.'],
  ['Do I need my own lab or equipment?', 'मला स्वतःची प्रयोगशाळा किंवा उपकरणे लागतील का?', "No — that's the point of HiiVE. Labs, compute, prototyping tools and workspace are provided so you can focus on your idea.", 'नाही — हाच HiiVE चा उद्देश आहे. प्रयोगशाळा, संगणन, प्रोटोटाइपिंग साधने आणि कार्यक्षेत्र उपलब्ध करून दिले जाते.'],
  ['Is there a fee?', 'काही शुल्क आहे का?', 'Details on fees and eligibility will be announced on this website.', 'शुल्क व पात्रतेचा तपशील या संकेतस्थळावर जाहीर केला जाईल.'],
  ['How do I book a center visit?', 'केंद्र भेट कशी बुक करावी?', 'Use "Book a Visit", choose a date and time slot, and you will receive a reference number. Center locations are to be announced.', '"भेट बुक करा" वापरा, तारीख व वेळ निवडा; तुम्हाला संदर्भ क्रमांक मिळेल. केंद्रांची ठिकाणे लवकरच जाहीर होतील.'],
  ['How do I register for a hackathon?', 'हॅकेथॉनसाठी नोंदणी कशी करावी?', 'Go to Hackathons → Register, pick the hackathon and fill in your team details.', 'हॅकेथॉन → नोंदणी येथे जा, हॅकेथॉन निवडा आणि तुमच्या संघाची माहिती भरा.'],
  ['Where can I see hackathon results?', 'हॅकेथॉनचे निकाल कुठे पाहता येतील?', 'Under Hackathons → Results, once the jury evaluation is complete.', 'परीक्षकांचे मूल्यमापन पूर्ण झाल्यावर हॅकेथॉन → निकाल येथे.'],
  ['Who owns the intellectual property (IP)?', 'बौद्धिक संपदेची (IP) मालकी कोणाची?', 'The HiiVE IP policy will be published here before programmes begin.', 'कार्यक्रम सुरू होण्यापूर्वी HiiVE चे बौद्धिक संपदा (IP) धोरण येथे प्रकाशित केले जाईल.'],
  ['How do I raise a grievance or give feedback?', 'तक्रार किंवा अभिप्राय कसा नोंदवावा?', 'Use Grievance & Feedback. You will receive a ticket number to track the status.', 'तक्रार व अभिप्राय पर्याय वापरा. स्थितीचा मागोवा घेण्यासाठी तुम्हाला तिकीट क्रमांक मिळेल.'],
];

export const EVENTS = [
  {
    id: 'ev-legrand-launch', type: 'hack', mode: 'online', date: '2026-11-18', t: ['16:00', '17:30'],
    n: ['Legrand-HiiVE Sustainable Packaging Solutions Challenge — launch & info session', 'लेग्रँड-HiiVE शाश्वत पॅकेजिंग उपाय आव्हान — शुभारंभ व माहिती सत्र'],
    d: ['Meet the Legrand and HiiVE teams, walk through the problem statement, phases and evaluation, and get your questions answered live.', 'लेग्रँड व HiiVE टीमला भेटा, समस्या विधान, टप्पे व मूल्यमापन समजून घ्या आणि थेट प्रश्न विचारा.'],
    who: ['Universities, MSMEs, researchers and startups', 'विद्यापीठे, MSMEs, संशोधक आणि स्टार्टअप्स'],
    where: ['Online · link shared after registration', 'ऑनलाइन · नोंदणीनंतर लिंक पाठवली जाईल'],
    cta: ['/hackathons/biodegradable-packaging/register', ['Register for the challenge', 'आव्हानासाठी नोंदणी']],
    guide: 'biodegradable-packaging',
  },
  {
    id: 'ev-pitch-workshop', type: 'work', mode: 'online', date: '2026-11-26', t: ['11:00', '12:30'],
    n: ['Workshop: from idea to a winning solution deck', 'कार्यशाळा: कल्पनेपासून प्रभावी सोल्यूशन डेकपर्यंत'],
    d: ['How to frame the problem, show evidence and structure a solution video of up to 5 minutes that evaluators remember.', 'समस्या मांडणी, पुरावे सादर करणे आणि लक्षात राहील असा कमाल ५ मिनिटांचा सोल्यूशन व्हिडिओ कसा तयार करावा.'],
    who: ['Anyone registering for a HiiVE hackathon', 'HiiVE हॅकेथॉनसाठी नोंदणी करणारे सर्वजण'],
    where: ['Online', 'ऑनलाइन'],
  },
  {
    id: 'ev-open-house', type: 'open', mode: 'inperson', date: '2026-12-05', t: ['10:00', '16:00'],
    n: ['HiiVE Center open house', 'HiiVE केंद्र खुला दिवस'],
    d: ['Walk through the labs, compute and workspace, meet the center team and see what you can build at HiiVE.', 'प्रयोगशाळा, संगणन व कार्यक्षेत्र पाहा, केंद्र टीमला भेटा आणि HiiVE मध्ये काय घडवू शकता ते जाणून घ्या.'],
    who: ['Students, researchers, startups and the public', 'विद्यार्थी, संशोधक, स्टार्टअप्स आणि नागरिक'],
    where: ['HiiVE Center · venue to be announced', 'HiiVE केंद्र · ठिकाण लवकरच जाहीर'],
    cta: ['/visit', ['Book a visit slot', 'भेटीची वेळ बुक करा']],
  },
  {
    id: 'ev-rha-orientation', type: 'hack', mode: 'online', date: '2026-12-10', t: ['15:00', '16:30'],
    n: ['AI for Rural Healthcare Systems Challenge — orientation webinar', 'ग्रामीण आरोग्य प्रणालींसाठी AI आव्हान — परिचय वेबिनार'],
    d: ['The problem areas, data access, team rules and timelines for the hackathon, with a live Q&A.', 'हॅकेथॉनमधील समस्या क्षेत्रे, डेटा उपलब्धता, संघ नियम आणि वेळापत्रक — थेट प्रश्नोत्तरांसह.'],
    who: ['Registered and prospective teams', 'नोंदणीकृत व इच्छुक संघ'],
    where: ['Online · link shared after registration', 'ऑनलाइन · नोंदणीनंतर लिंक पाठवली जाईल'],
    cta: ['/hackathons/rural-health-ai/register', ['Register for the hackathon', 'हॅकेथॉनसाठी नोंदणी']],
  },
  {
    id: 'ev-pillars-connect', type: 'meet', mode: 'inperson', date: '2026-12-17', t: ['14:00', '18:00'],
    n: ['HiiVE Connect: Industry × Universities', 'HiiVE कनेक्ट: उद्योग × विद्यापीठे'],
    d: ['Industry partners share real problem statements; universities and researchers pitch capabilities. Matchmaking for future challenges.', 'उद्योग भागीदार खऱ्या समस्या मांडतील; विद्यापीठे व संशोधक आपली क्षमता सादर करतील. पुढील आव्हानांसाठी जोडणी.'],
    who: ['Industry, universities, government departments', 'उद्योग, विद्यापीठे, शासकीय विभाग'],
    where: ['HiiVE Center · venue to be announced', 'HiiVE केंद्र · ठिकाण लवकरच जाहीर'],
  },
  {
    id: 'ev-packaging-masterclass', type: 'work', mode: 'online', date: '2027-01-08', t: ['16:00', '17:30'],
    n: ['Masterclass: sustainable packaging materials 101', 'मास्टरक्लास: शाश्वत पॅकेजिंग साहित्याची ओळख'],
    d: ['Biopolymers, moulded fibre and recyclable mono-materials — what works at scale, and how to test it.', 'बायोपॉलिमर, मोल्डेड फायबर आणि पुनर्वापरयोग्य साहित्य — मोठ्या प्रमाणावर काय चालते आणि त्याची चाचणी कशी करावी.'],
    who: ['Packaging challenge teams and materials researchers', 'पॅकेजिंग आव्हानातील संघ व साहित्य संशोधक'],
    where: ['Online', 'ऑनलाइन'],
  },
  {
    id: 'ev-ai-health-masterclass', type: 'work', mode: 'online', date: '2027-01-21', t: ['15:00', '16:30'],
    n: ['Masterclass: responsible AI in healthcare', 'मास्टरक्लास: आरोग्य क्षेत्रातील जबाबदार AI'],
    d: ['Data privacy, consent and bias — building AI that rural health workers and patients can trust.', 'डेटा गोपनीयता, संमती आणि पूर्वग्रह — ग्रामीण आरोग्य कर्मचारी व रुग्णांना विश्वास वाटेल असे AI.'],
    who: ['AI hackathon teams, clinicians and developers', 'AI हॅकेथॉन संघ, डॉक्टर आणि विकसक'],
    where: ['Online', 'ऑनलाइन'],
  },
  {
    id: 'ev-rha-demo-day', type: 'hack', mode: 'inperson', date: null, month: '2027-02', t: null,
    n: ['AI for Rural Healthcare — demo day', 'ग्रामीण आरोग्यासाठी AI — डेमो डे'],
    d: ['Shortlisted teams present working solutions to the jury, health department officials and partners.', 'निवडक संघ परीक्षक, आरोग्य विभागाचे अधिकारी व भागीदारांसमोर कार्यरत उपाय सादर करतील.'],
    who: ['Shortlisted teams; open to invited guests', 'निवडक संघ; निमंत्रित पाहुण्यांसाठी खुले'],
    where: ['HiiVE Center · venue to be announced', 'HiiVE केंद्र · ठिकाण लवकरच जाहीर'],
  },
];

export const GUIDE_KEY: Array<[string, string]> = [
  ['24-month programme in 4 phases (Mobilise, Innovate, Validate, Scale)', '२४ महिन्यांचा कार्यक्रम, ४ टप्प्यांत'],
  ['5 tracks: Students, Researchers, Startups / Innovators, MSMEs, Open', '५ गट: विद्यार्थी, संशोधक, स्टार्टअप्स, MSME, खुला गट'],
  ['≥ 90% bio-based content (C14) and ≥ 90% biodegradation (ISO 14855)', '≥ ९०% जैव-आधारित आणि ≥ ९०% जैवविघटन'],
  ['Qualify: ≥ 18/25 in Biodegradability, ≥ 14/20 in Performance, ≥ 70/100 total', 'पात्रता: A ≥ १८/२५, B ≥ १४/२०, एकूण ≥ ७०/१००'],
];
