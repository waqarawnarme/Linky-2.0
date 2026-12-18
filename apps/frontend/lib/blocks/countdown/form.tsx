import { EditFormProps } from '../types';
import { FormField } from '@/components/FormField';
import { CountdownBlockConfig } from '@trylinky/blocks';
import { Button, Label } from '@trylinky/ui';
import { Field, Form, Formik, FormikHelpers } from 'formik';
import { Loader2 } from 'lucide-react';
import * as Yup from 'yup';

interface FormValues {
  title: string;
  localDate: string;
  endedMessage: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** ISO string -> value for <input type="datetime-local"> in the editor's own time zone. */
function toLocalInputValue(iso: string | undefined) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const FormSchema = Yup.object().shape({
  title: Yup.string().max(80, 'Keep the title under 80 characters'),
  localDate: Yup.string()
    .required('Please pick a date and time')
    .test(
      'is-date',
      'Please pick a valid date and time',
      (value) => !!value && !Number.isNaN(new Date(value).getTime())
    ),
  endedMessage: Yup.string().max(80, 'Keep the message under 80 characters'),
});

export function EditForm({
  initialValues,
  onSave,
  onClose,
}: EditFormProps<CountdownBlockConfig>) {
  const onSubmit = async (
    values: FormValues,
    { setSubmitting }: FormikHelpers<FormValues>
  ) => {
    setSubmitting(true);
    onSave({
      title: values.title,
      // A datetime-local value has no zone, so the browser reads it as the
      // editor's local time and we store the exact instant in UTC.
      targetDate: new Date(values.localDate).toISOString(),
      endedMessage: values.endedMessage,
    });
  };

  return (
    <Formik
      initialValues={{
        title: initialValues?.title ?? '',
        localDate: toLocalInputValue(initialValues?.targetDate),
        endedMessage: initialValues?.endedMessage ?? '',
      }}
      validationSchema={FormSchema}
      onSubmit={onSubmit}
      enableReinitialize={true}
    >
      {({ isSubmitting, errors }) => (
        <Form className="w-full flex flex-col gap-2">
          <FormField
            label="Title"
            name="title"
            id="title"
            placeholder="Launching soon"
            error={errors.title}
          />
          <div>
            <Label htmlFor="localDate">Counts down to (your local time)</Label>
            <Field
              type="datetime-local"
              name="localDate"
              id="localDate"
              className="mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
            />
            <p className="mt-2 text-sm text-red-600">{errors.localDate}</p>
          </div>
          <FormField
            label="Message when it ends"
            name="endedMessage"
            id="endedMessage"
            placeholder="It's here!"
            error={errors.endedMessage}
          />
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
