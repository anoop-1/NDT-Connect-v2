'use client';
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Mail, CheckCircle2 } from 'lucide-react';
import { Field, inputCls, btnPrimaryCls } from './ui';
import { track } from './LeadCTA';

// The AWS sign-up endpoint (stack output SignupUrl, see aws/email-campaigns). Without it the form does not show.
const ENDPOINT = process.env.NEXT_PUBLIC_EMAIL_SIGNUP_URL;

export function EmailSignup({ slug }: { slug: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [message, setMessage] = useState('');
  if (!ENDPOINT) return null;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setState('sending'); setMessage('');
    let ok = false; let text = 'Something went wrong. Please try again later.';
    try {
      const res = await fetch(ENDPOINT as string, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          company: f.get('company'), email: f.get('email'), area: f.get('area'), website: f.get('website'),
          consent: f.get('consent') === 'on', tool: slug,
        }),
      });
      ok = res.ok;
      text = (await res.json()).message ?? text;
    } catch { /* keep the general message */ }
    setMessage(text); setState(ok ? 'done' : 'idle');
    if (ok) track('email_signup', { tool: slug });
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6" aria-labelledby="email-signup-title">
      <h2 id="email-signup-title" className="flex items-center gap-2 text-xl font-bold text-slate-900"><Mail className="h-5 w-5 shrink-0 text-brand" />Get free tools for inspection companies by email</h2>
      {state === 'done' ? (
        <p role="status" className="mt-3 flex items-start gap-2 text-slate-700"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />{message}</p>
      ) : (
        <form onSubmit={submit} className="mt-2">
          <p className="text-sm text-slate-600">Up to four short emails, at least 10 days apart, about free listings, certificate and calibration reminders, and 3D thickness reports.</p>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <Field label="Company"><input name="company" required minLength={2} maxLength={80} autoComplete="organization" className={inputCls} /></Field>
            <Field label="Work email"><input name="email" type="email" required autoComplete="email" className={inputCls} /></Field>
            <Field label="State or country"><input name="area" required minLength={2} maxLength={80} className={inputCls} /></Field>
          </div>
          <div className="hidden" aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" /></div>
          <label className="mt-4 flex items-start gap-2 text-sm text-slate-700">
            <input name="consent" type="checkbox" required className="mt-1 h-4 w-4" />
            <span>I agree to receive these emails from NDT-Connect. I can unsubscribe at any time. See the <Link href="/privacy" className="text-brand hover:underline">privacy policy</Link>.</span>
          </label>
          <button type="submit" disabled={state === 'sending'} className={`${btnPrimaryCls} mt-4 disabled:opacity-60`}>{state === 'sending' ? 'Sending…' : 'Send me the emails'}</button>
          {message && <p role="alert" className="mt-3 text-sm text-red-700">{message}</p>}
        </form>
      )}
    </section>
  );
}
