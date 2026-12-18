import * as Yup from 'yup';

/** A "save my contact" block that downloads a vCard for the visitor's phone. */
export interface ContactCardBlockConfig {
  name: string;
  jobTitle: string;
  organization: string;
  email: string;
  phone: string;
  website: string;
  note: string;
}

export const contactCardBlockDefaults: ContactCardBlockConfig = {
  name: 'Your name',
  jobTitle: '',
  organization: '',
  email: '',
  phone: '',
  website: '',
  note: '',
};

export const ContactCardBlockSchema = Yup.object().shape({
  name: Yup.string()
    .required('Please provide a name')
    .max(100, 'Keep the name under 100 characters'),
  jobTitle: Yup.string().max(100).default(''),
  organization: Yup.string().max(100).default(''),
  email: Yup.string().email('Please provide a valid email').default(''),
  phone: Yup.string()
    .matches(/^[+()\d\s.-]{0,30}$/, 'Please provide a valid phone number')
    .default(''),
  website: Yup.string().url('Please provide a valid URL').default(''),
  note: Yup.string().max(500).default(''),
});

/** Escapes a value for a vCard text field (RFC 6350 section 3.4). */
function escapeVCardValue(value: string) {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/** Builds a vCard 3.0 file, which every current phone and mail app can import. */
export function buildVCard(config: Partial<ContactCardBlockConfig>): string {
  const lines = ['BEGIN:VCARD', 'VERSION:3.0'];
  const name = (config.name ?? '').trim();
  lines.push(`FN:${escapeVCardValue(name)}`);
  const parts = name.split(/\s+/).filter(Boolean);
  const family = parts.length > 1 ? parts[parts.length - 1] : '';
  const given = parts.length > 1 ? parts.slice(0, -1).join(' ') : name;
  lines.push(`N:${escapeVCardValue(family)};${escapeVCardValue(given)};;;`);
  if (config.organization) {
    lines.push(`ORG:${escapeVCardValue(config.organization)}`);
  }
  if (config.jobTitle) lines.push(`TITLE:${escapeVCardValue(config.jobTitle)}`);
  if (config.email) {
    lines.push(`EMAIL;TYPE=INTERNET:${escapeVCardValue(config.email)}`);
  }
  if (config.phone)
    lines.push(`TEL;TYPE=CELL:${escapeVCardValue(config.phone)}`);
  if (config.website) lines.push(`URL:${escapeVCardValue(config.website)}`);
  if (config.note) lines.push(`NOTE:${escapeVCardValue(config.note)}`);
  lines.push('END:VCARD');
  return lines.join('\r\n') + '\r\n';
}
