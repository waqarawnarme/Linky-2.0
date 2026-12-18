'use client';

import React from 'react';

interface Testimonial {
  id: number;
  text: string;
  author: string;
  linky: string;
  imageUrl: string;
}

export const testimonialsData: Testimonial[] = [
  {
    id: 1,
    text: 'I love the simplicity of Linky. It is so easy to use, and the platform is very clean and easy to build a link-in-bio on.',
    author: 'Party by Pepper',
    linky: 'lin.ky/partybypepper',
    imageUrl:
      '/static/landing/landing-3.webp',
  },
  {
    id: 2,
    text: "We've been using linky for our website for a while now, and it's been a great experience. Being able to change the links on the fly is a huge plus.",
    author: 'The Velvet Drone',
    linky: 'lin.ky/velvetdrone',
    imageUrl:
      '/static/landing/landing-13.webp',
  },
  {
    id: 6,
    text: 'Linky is amazing, exactly what I needed.',
    author: 'Dr. Strauss',
    linky: 'lin.ky/drstrauss',
    imageUrl:
      '/static/landing/landing-6.webp',
  },
  {
    id: 4,
    text: 'As a digital designer, it was essential to find a link-in-bio service that struck the right balance between simplicity & customisation – & Linky delivered perfectly! I really value how their platform complements my aesthetic while giving me the flexibility I need to showcase my work.',
    author: 'de LVCɅ',
    linky: 'lin.ky/delucax99',
    imageUrl:
      '/static/landing/landing-8.webp',
  },
  {
    id: 5,
    text: "Linky is the bio page I always wanted. It's clean, modern and looks great! Beats every other bland bio page I've used",
    author: 'Joe',
    linky: 'lin.ky/bis',
    imageUrl:
      '/static/landing/landing-4.webp',
  },
  {
    id: 3,
    text: 'I hate having to redeploy my site every time I change a link. Linky solves that: easy changes immediately published',
    author: 'Floffah',
    linky: 'lin.ky/floffah',
    imageUrl:
      '/static/landing/landing-10.webp',
  },
  {
    id: 7,
    text: "I particularly appreciate Linky's simplicity, its sleek and highly customizable user interface, and the fact that it's open source. The ability to dynamically display information from platforms like Spotify and GitHub is also a fantastic feature.",
    author: 'Abhi',
    linky: 'lin.ky/abhithemodder',
    imageUrl:
      '/static/landing/landing-11.webp',
  },
];

function TestimonialCard({ testimonial }: { testimonial: Testimonial }) {
  return (
    <div className="mb-4 flex w-full break-inside-avoid flex-col items-start justify-start gap-4 rounded-3xl py-6 px-8 border border-neutral-200 bg-white dark:bg-black dark:border-neutral-800">
      <div className="flex w-full select-none items-center justify-start gap-3">
        <img
          alt={testimonial.author}
          width={40}
          height={40}
          className="h-10 w-10 rounded-full ring-1 ring-border ring-offset-2 dark:ring-offset-black"
          src={testimonial.imageUrl}
        />
        <div>
          <p className="font-semibold text-base text-neutral-900 dark:text-neutral-100">
            {testimonial.author}
          </p>
          <p className="text-sm font-normal text-neutral-600 dark:text-neutral-400">
            {testimonial.linky}
          </p>
        </div>
      </div>
      <div
        className="select-none text-[17px] font-normal text-neutral-700 dark:text-neutral-400 text-left"
        style={{ fontVariationSettings: "'SERF' 10, 'wght' 500" }}
      >
        <p>{testimonial.text}</p>
      </div>
    </div>
  );
}

export function Testimonials() {
  return (
    <>
      {testimonialsData.map((testimonial, idx) => (
        <TestimonialCard
          key={testimonial.id + '-' + idx}
          testimonial={testimonial}
        />
      ))}
    </>
  );
}
