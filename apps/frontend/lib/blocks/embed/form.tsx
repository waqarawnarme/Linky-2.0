import { EditFormProps } from '../types';
import { FormField } from '@/components/FormField';
import {
  EmbedBlockConfig,
  EmbedBlockSchema,
  embedProviderNames,
} from '@trylinky/blocks';
import { Button } from '@trylinky/ui';
import { Form, Formik, FormikHelpers } from 'formik';
import { Loader2 } from 'lucide-react';

const supportedList = Object.values(embedProviderNames).join(', ');

export function EditForm({
  initialValues,
  onSave,
  onClose,
}: EditFormProps<EmbedBlockConfig>) {
  const onSubmit = async (
    values: EmbedBlockConfig,
    { setSubmitting }: FormikHelpers<EmbedBlockConfig>
  ) => {
    setSubmitting(true);
    onSave({ url: values.url.trim() });
  };

  return (
    <Formik
      initialValues={{
        url: initialValues?.url ?? '',
      }}
      validationSchema={EmbedBlockSchema}
      onSubmit={onSubmit}
      enableReinitialize={true}
    >
      {({ isSubmitting, errors }) => (
        <Form className="w-full flex flex-col gap-2">
          <FormField
            label="Link"
            name="url"
            id="url"
            placeholder="https://vimeo.com/76979871"
            error={errors.url}
          />
          <p className="text-xs text-stone-500">
            Paste a share link from {supportedList}.
          </p>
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
