import * as Yup from 'yup';

export interface FaqBlockConfig {
  title: string;
  items: {
    question: string;
    answer: string;
  }[];
}

export const faqBlockDefaults: FaqBlockConfig = {
  title: 'Questions',
  items: [
    {
      question: 'How can I work with you?',
      answer: 'Send me a message using the links on this page.',
    },
  ],
};

export const FaqBlockSchema = Yup.object().shape({
  title: Yup.string().max(80, 'Keep the title under 80 characters').default(''),
  items: Yup.array()
    .min(1, 'Please add at least one question')
    .max(20, 'You can add up to 20 questions')
    .of(
      Yup.object().shape({
        question: Yup.string()
          .required('Please write the question')
          .max(200, 'Keep the question under 200 characters'),
        answer: Yup.string()
          .required('Please write the answer')
          .max(2000, 'Keep the answer under 2000 characters'),
      })
    )
    .required(),
});
