'use client';

import { auth } from '../auth/auth';
import { LoginProviderButton } from './login-provider-button';
import { Button, Input, toast } from '@trylinky/ui';
import { useState } from 'react';

interface Props {
  onComplete?: () => void;
  redirectTo?: string;
  initialMode?: 'signin' | 'signup';
}

// Social sign-in buttons only show when their keys are configured at build time.
const socialProviders = (process.env.NEXT_PUBLIC_SOCIAL_LOGIN_PROVIDERS || '')
  .split(',')
  .map((p) => p.trim())
  .filter(Boolean) as Array<'twitter' | 'tiktok'>;

export function LoginForm({
  onComplete,
  redirectTo = `${process.env.NEXT_PUBLIC_APP_URL || ''}/edit`,
  initialMode = 'signup',
}: Props) {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!email || !password) {
      toast({ title: 'Please enter your email and password' });
      return;
    }

    if (mode === 'signup' && password.length < 8) {
      toast({ title: 'Your password needs at least 8 characters' });
      return;
    }

    setIsSubmitting(true);

    const result =
      mode === 'signup'
        ? await auth.signUp.email({
            email,
            password,
            name: name || email.split('@')[0],
          })
        : await auth.signIn.email({ email, password });

    setIsSubmitting(false);

    if (result.error) {
      toast({
        title:
          result.error.message ||
          (mode === 'signup'
            ? 'We could not create your account'
            : 'Wrong email or password'),
      });
      return;
    }

    if (onComplete) {
      onComplete();
    }

    window.location.href = redirectTo;
  };

  return (
    <div className="flex flex-col gap-2 w-full">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        {mode === 'signup' && (
          <Input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            autoComplete="name"
          />
        )}
        <Input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          autoComplete="email"
          required
        />
        <Input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={
            mode === 'signup' ? 'Password (8+ characters)' : 'Password'
          }
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
          required
        />
        <Button
          size="lg"
          type="submit"
          className="w-full mt-1"
          disabled={isSubmitting}
        >
          {isSubmitting
            ? 'Please wait…'
            : mode === 'signup'
              ? 'Create account'
              : 'Sign in'}
        </Button>
      </form>

      <button
        type="button"
        className="text-sm text-zinc-500 hover:text-zinc-800 mt-2"
        onClick={() => setMode(mode === 'signup' ? 'signin' : 'signup')}
      >
        {mode === 'signup'
          ? 'Already have an account? Sign in'
          : 'New here? Create an account'}
      </button>

      {socialProviders.length > 0 && (
        <>
          <div className="flex items-center my-4">
            <span className="h-[1px] w-full bg-zinc-200" />
            <span className="text-zinc-400 text-sm mx-4 uppercase font-semibold">
              Or
            </span>
            <span className="h-[1px] w-full bg-zinc-200" />
          </div>
          <div className="flex flex-col md:flex-row gap-2">
            {socialProviders.map((provider) => (
              <LoginProviderButton
                key={provider}
                provider={provider}
                redirectTo={redirectTo}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
