import { EditFormProps } from '../types';
import { FormField } from '@/components/FormField';
import {
  ContactCardBlockConfig,
  ContactCardBlockSchema,
} from '@trylinky/blocks';
import { Button } from '@trylinky/ui';
import { Form, Formik, FormikHelpers } from 'formik';
import { Loader2 } from 'lucide-react';

const fields: {
  name: keyof ContactCardBlockConfig;
  label: string;
  placeholder?: string;
  type?: 'text' | 'email';
  fieldType?: 'input' | 'textarea';
}[] = [
  { name: 'name', label: 'Name', placeholder: 'Jane Doe' },
  { name: 'jobTitle', label: 'Job title', placeholder: 'Designer' },
  { name: 'organization', label: 'Company', placeholder: 'Acme' },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'phone', label: 'Phone', placeholder: '+1 555 0100' },
  { name: 'website', label: 'Website', placeholder: 'https://example.com' },
  { name: 'note', label: 'Note', fieldType: 'textarea' },
];

export function EditForm({
  initialValues,
  onSave,
  onClose,
}: EditFormProps<ContactCardBlockConfig>) {
  const onSubmit = async (
    values: ContactCardBlockConfig,
    { setSubmitting }: FormikHelpers<ContactCardBlockConfig>
  ) => {
    setSubmitting(true);
    onSave(values);
  };

  return (
    <Formik
      initialValues={{
        name: initialValues?.name ?? '',
        jobTitle: initialValues?.jobTitle ?? '',
        organization: initialValues?.organization ?? '',
        email: initialValues?.email ?? '',
        phone: initialValues?.phone ?? '',
        website: initialValues?.website ?? '',
        note: initialValues?.note ?? '',
      }}
      validationSchema={ContactCardBlockSchema}
      onSubmit={onSubmit}
      enableReinitialize={true}
    >
      {({ isSubmitting, errors }) => (
        <Form className="w-full flex flex-col gap-2">
          <p className="text-xs text-stone-500">
            Visitors can save these details straight to their phone&apos;s
            contacts. Everything you fill in here is public.
          </p>
          {fields.map((field) => (
            <FormField
              key={field.name}
              label={field.label}
              name={field.name}
              id={field.name}
              placeholder={field.placeholder}
              type={field.type}
              fieldType={field.fieldType}
              error={errors[field.name]}
            />
          ))}
          <div className="flex shrink-0 justify-between py-4 border-t border-stone-200">
            <Button type="button" variant="secondary" onClick={onClose}>
              ← Cancel
            </Button>
            <Button type="submit">
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save
            </Button>
          </div>
        </Form>
      )}
    </Formik>
  );
}
