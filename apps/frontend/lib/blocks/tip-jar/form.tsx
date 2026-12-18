import { EditFormProps } from '../types';
import { FormField } from '@/components/FormField';
import { CaretSortIcon } from '@radix-ui/react-icons';
import {
  TipJarBlockConfig,
  TipJarBlockSchema,
  tipJarPlatformNames,
} from '@trylinky/blocks';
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
}: EditFormProps<TipJarBlockConfig>) {
  const onSubmit = async (
    values: TipJarBlockConfig,
    { setSubmitting }: FormikHelpers<TipJarBlockConfig>
  ) => {
    setSubmitting(true);
    onSave(values);
  };

  return (
    <Formik
      initialValues={{
        title: initialValues?.title ?? '',
        description: initialValues?.description ?? '',
        links: initialValues?.links ?? [],
      }}
      validationSchema={TipJarBlockSchema}
      onSubmit={onSubmit}
      enableReinitialize={true}
    >
      {({ isSubmitting, errors, values }) => (
        <Form className="w-full flex flex-col gap-2">
          <FormField
            label="Title"
            name="title"
            id="title"
            placeholder="Support my work"
            error={errors.title}
          />
          <FormField
            label="Description"
            name="description"
            id="description"
            fieldType="textarea"
            error={errors.description}
          />
          <FieldArray name="links">
            {({ push, remove }) => (
              <div className="flex flex-col space-y-2">
                {values.links.map((_, index) => {
                  const linkErrors = getIn(errors, `links[${index}]`);
                  return (
                    <Collapsible
                      key={index}
                      defaultOpen={index === 0}
                      className="flex flex-col space-y-1 bg-stone-50 border-stone-200 border rounded-lg px-3 py-3"
                    >
                      <CollapsibleTrigger className="flex justify-between items-center">
                        <span className="font-medium text-sm">
                          Button {index + 1}
                        </span>
                        <CaretSortIcon className="h-4 w-4" />
                      </CollapsibleTrigger>
                      <CollapsibleContent className="pt-4">
                        <FormField
                          label="Platform"
                          name={`links.${index}.platform`}
                          id={`links.${index}.platform`}
                          fieldType="select"
                          error={linkErrors?.platform}
                        >
                          {Object.entries(tipJarPlatformNames).map(
                            ([value, label]) => (
                              <option key={value} value={value}>
                                {label}
                              </option>
                            )
                          )}
                        </FormField>
                        <FormField
                          label="Button label"
                          name={`links.${index}.label`}
                          id={`links.${index}.label`}
                          placeholder="Buy me a coffee"
                          error={linkErrors?.label}
                        />
                        <FormField
                          label="Link to your page"
                          name={`links.${index}.url`}
                          id={`links.${index}.url`}
                          placeholder="https://ko-fi.com/yourname"
                          error={linkErrors?.url}
                        />
                        <Button
                          variant="destructive"
                          type="button"
                          className="w-full mt-2"
                          size="sm"
                          onClick={() => remove(index)}
                        >
                          Remove button
                        </Button>
                      </CollapsibleContent>
                    </Collapsible>
                  );
                })}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    push({ platform: 'kofi', label: 'Support me', url: '' })
                  }
                >
                  Add button
                </Button>
                {typeof errors.links === 'string' && (
                  <p className="mt-2 text-sm text-red-600">{errors.links}</p>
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
