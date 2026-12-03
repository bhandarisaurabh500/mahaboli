export const DIALECTS = [
  'वऱ्हाडी',
  'नागपुरी',
  'झाडीबोली',
  'अहिराणी',
  'तावडी',
  'मराठवाडी',
  'मालवणी',
  'संगमेश्वरी',
  'कोल्हापुरी',
  'आगरी',
  'कोळी',
  'वाडवळी',
  'चंदगडी',
  'पोवारी',
  'डांगी',
  'कातकरी',
];

/** Chip value meaning "my dialect is not in the list". */
export const OTHER_DIALECT = 'इतर';

export const REGIONS = [
  'विदर्भ',
  'मराठवाडा',
  'खानदेश',
  'उत्तर महाराष्ट्र',
  'पश्चिम महाराष्ट्र',
  'कोकण',
];

export const ENTRY_TYPES = [
  { key: 'word', label: 'शब्द' },
  { key: 'phrase', label: 'वाक्प्रचार / म्हण' },
  { key: 'sentence', label: 'वाक्य / संवाद' },
  { key: 'song', label: 'गाणे / ओवी' },
  { key: 'story', label: 'कथा / किस्सा' },
] as const;

export type EntryType = (typeof ENTRY_TYPES)[number]['key'];

export function typeLabel(key: string) {
  return ENTRY_TYPES.find((t) => t.key === key)?.label ?? key;
}
