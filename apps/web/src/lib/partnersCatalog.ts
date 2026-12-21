export type PartnerCategoryId = 'corporates' | 'education' | 'ngo';

export interface PartnerCategoryMeta {
  id: PartnerCategoryId;
  label: [string, string];
}

export interface PartnerEntry {
  id: string;
  category: PartnerCategoryId;
  name: string;
  url: string;
  logo: string;
  logoAlt: string;
  logoStyle?: 'legrand';
  role: [string, string] | null;
  go: [string, string];
}

export const PARTNER_CATEGORIES: PartnerCategoryMeta[] = [
  { id: 'corporates', label: ['Corporates', 'कॉर्पोरेट'] },
  { id: 'education', label: ['Education', 'शिक्षण'] },
  { id: 'ngo', label: ['NGO', 'NGO'] },
];

export const PARTNERS_CATALOG: PartnerEntry[] = [
  {
    id: 'dbs',
    category: 'corporates',
    name: 'DBS Bank India',
    url: 'https://www.dbs.com/in/',
    logo: '/assets/dbs.png',
    logoAlt: 'DBS Bank India',
    role: null,
    go: ['About DBS Bank India', 'DBS बँक इंडियाविषयी'],
  },
  {
    id: 'legrand',
    category: 'corporates',
    name: 'Legrand',
    url: 'https://www.legrand.co.in/about-us',
    logo: '/assets/logo.jpeg',
    logoAlt: 'Legrand',
    logoStyle: 'legrand',
    role: [
      'Industry partner, Legrand-HiiVE Sustainable Packaging Solutions Challenge',
      'उद्योग भागीदार, लेग्रँड-HiiVE शाश्वत पॅकेजिंग उपाय आव्हान',
    ],
    go: ['About Legrand', 'लेग्रँडविषयी'],
  },
  {
    id: 'new-partner',
    category: 'education',
    name: 'Institute of Higher and Digital Learning, Maharashtra',
    url: 'https://ihdl.org/',
    logo: '/assets/logooo.jpeg',
    logoAlt: 'Institute of Higher and Digital Learning, Maharashtra',
    role: null,
    go: ['About IHDL', 'IHDL विषयी'],
  },
  {
    id: 'dbatu',
    category: 'education',
    name: 'Dr. Babasaheb Ambedkar Technological University, Lonere',
    url: 'https://dbatu.ac.in/',
    logo: '/assets/logo5.jpeg',
    logoAlt: 'Dr. Babasaheb Ambedkar Technological University, Lonere',
    role: null,
    go: ['About DBATU', 'DBATU विषयी'],
  },
  {
    id: 'shivaji',
    category: 'education',
    name: 'Shivaji University, Kolhapur',
    url: 'https://www.unishivaji.ac.in/online_portal/',
    logo: '/assets/logo4.jpeg',
    logoAlt: 'Shivaji University, Kolhapur',
    role: null,
    go: ['About Shivaji University', 'शिवाजी विद्यापीठाविषयी'],
  },
  {
    id: 'iicare',
    category: 'ngo',
    name: 'IICARE Foundation',
    url: 'https://www.iicare.org/',
    logo: '/assets/iicare-logo.png',
    logoAlt: 'IICARE Foundation',
    role: null,
    go: ['About IICARE Foundation', 'IICARE फाउंडेशनविषयी'],
  },
];

export function getPartnersByCategory(category: PartnerCategoryId): PartnerEntry[] {
  return PARTNERS_CATALOG.filter((partner) => partner.category === category);
}

export function getPartnerCategoryCounts(): Record<PartnerCategoryId, number> {
  return PARTNER_CATEGORIES.reduce(
    (counts, cat) => {
      counts[cat.id] = PARTNERS_CATALOG.filter((partner) => partner.category === cat.id).length;
      return counts;
    },
    { corporates: 0, education: 0, ngo: 0 } as Record<PartnerCategoryId, number>
  );
}
