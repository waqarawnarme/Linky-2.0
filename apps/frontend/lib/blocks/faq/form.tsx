import { EditFormProps } from '../types';
import { FormField } from '@/components/FormField';
import { CaretSortIcon } from '@radix-ui/react-icons';
import { FaqBlockConfig, FaqBlockSchema } from '@trylinky/blocks';
import {
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@trylinky/ui';
import { FieldArray, Form, Formik, FormikHelpers, getIn } from 'formik';
import { Loader2 } from 'lucide-react';

export function EditForm({
  initialValues,
  onSave,
  onClose,
}: EditFormProps<FaqBlockConfig>) {
  const onSubmit = async (
    values: FaqBlockConfig,
    { setSubmitting }: FormikHelpers<FaqBlockConfig>
  ) => {
    setSubmitting(true);
    onSave(values);
  };

  return (
    <Formik
      initialValues={{
        title: initialValues?.title ?? '',
        items: initialValues?.items ?? [],
      }}
      validationSchema={FaqBlockSchema}
      onSubmit={onSubmit}
      enableReinitialize={true}
    >
      {({ isSubmitting, errors, values }) => (
        <Form className="w-full flex flex-col gap-2">
          <FormField
            label="Title"
            name="title"
            id="title"
            placeholder="Questions"
            error={errors.title}
          />
          <FieldArray name="items">
            {({ push, remove }) => (
              <div className="flex flex-col space-y-2">
                {values.items.map((item, index) => {
                  const itemErrors = getIn(errors, `items[${index}]`);
                  return (
                    <Collapsible
                      key={index}
                      defaultOpen={index === 0}
                      className="flex flex-col space-y-1 bg-stone-50 border-stone-200 border rounded-lg px-3 py-3"
                    >
                      <CollapsibleTrigger className="flex justify-between items-center text-left">
                        <span className="font-medium text-sm truncate">
                          {item.question || `Question ${index + 1}`}
                        </span>
                        <CaretSortIcon className="h-4 w-4 shrink-0" />
                      </CollapsibleTrigger>
                      <CollapsibleContent className="pt-4">
                        <FormField
                          label="Question"
                          name={`items.${index}.question`}
                          id={`items.${index}.question`}
                          error={itemErrors?.question}
                        />
                        <FormField
                          label="Answer"
                          name={`items.${index}.answer`}
                          id={`items.${index}.answer`}
                          fieldType="textarea"
                          error={itemErrors?.answer}
                        />
                        <Button
                          variant="destructive"
                          type="button"
                          className="w-full mt-2"
                          size="sm"
                          onClick={() => remove(index)}
                        >
                          Remove question
                        </Button>
                      </CollapsibleContent>
                    </Collapsible>
                  );
                })}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => push({ question: '', answer: '' })}
                >
                  Add question
                </Button>
                {typeof errors.items === 'string' && (
                  <p className="mt-2 text-sm text-red-600">{errors.items}</p>
                )}
              </div>
            )}
          </FieldArray>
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
