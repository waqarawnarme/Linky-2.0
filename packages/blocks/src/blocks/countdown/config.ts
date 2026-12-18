import * as Yup from 'yup';

export interface CountdownBlockConfig {
  title: string;
  /** ISO 8601 date-time the countdown runs to, e.g. 2027-01-31T18:00:00.000Z */
  targetDate: string;
  endedMessage: string;
}

export const countdownBlockDefaults: CountdownBlockConfig = {
  title: 'Launching soon',
  targetDate: '2027-01-01T00:00:00.000Z',
  endedMessage: "It's here!",
};

export const CountdownBlockSchema = Yup.object().shape({
  title: Yup.string().max(80, 'Keep the title under 80 characters').default(''),
  targetDate: Yup.string()
    .required('Please pick a date and time')
    .test(
      'is-date',
      'Please pick a valid date and time',
      (value) => !!value && !Number.isNaN(Date.parse(value))
    ),
  endedMessage: Yup.string()
    .max(80, 'Keep the message under 80 characters')
    .default(''),
});

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  ended: boolean;
}

/** Splits the time left until `target` into whole days, hours, minutes, seconds. */
export function getCountdownParts(target: string, now: number): CountdownParts {
  const diff = Date.parse(target) - now;
  if (Number.isNaN(diff) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, ended: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    ended: false,
  };
}
