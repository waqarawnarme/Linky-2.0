import * as Yup from 'yup';

/**
 * A "support me" block: buttons that send visitors to the owner's existing
 * tipping or payment pages. Linky never handles the money itself.
 */
export type TipJarPlatform =
  | 'buymeacoffee'
  | 'kofi'
  | 'paypal'
  | 'stripe'
  | 'patreon'
  | 'cashapp'
  | 'venmo'
  | 'other';

export const tipJarPlatformNames: Record<TipJarPlatform, string> = {
  buymeacoffee: 'Buy Me a Coffee',
  kofi: 'Ko-fi',
  paypal: 'PayPal',
  stripe: 'Stripe',
  patreon: 'Patreon',
  cashapp: 'Cash App',
  venmo: 'Venmo',
  other: 'Other',
};

export interface TipJarBlockConfig {
  title: string;
  description: string;
  links: {
    platform: TipJarPlatform;
    label: string;
    url: string;
  }[];
}

export const tipJarBlockDefaults: TipJarBlockConfig = {
  title: 'Support my work',
  description: 'If you enjoy what I make, you can buy me a coffee.',
  links: [
    {
      platform: 'buymeacoffee',
      label: 'Buy me a coffee',
      url: 'https://buymeacoffee.com/',
    },
  ],
};

export const TipJarBlockSchema = Yup.object().shape({
  title: Yup.string().max(80, 'Keep the title under 80 characters').default(''),
  description: Yup.string()
    .max(280, 'Keep the description under 280 characters')
    .default(''),
  links: Yup.array()
    .min(1, 'Please add at least one way to support you')
    .max(6, 'You can add up to 6 buttons')
    .of(
      Yup.object().shape({
        platform: Yup.string()
          .oneOf(Object.keys(tipJarPlatformNames) as TipJarPlatform[])
          .required('Please pick a platform'),
        label: Yup.string()
          .required('Please provide a button label')
          .max(40, 'Keep the label under 40 characters'),
        url: Yup.string()
          .required('Please provide a link')
          .url('Please provide a valid URL')
          .matches(/^https:\/\//, 'The link must start with https://'),
      })
    )
    .required(),
});
