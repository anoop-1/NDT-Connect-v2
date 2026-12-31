import type { Metadata } from 'next';
import Link from 'next/link';
import { readFile } from 'fs/promises';

// The list is rewritten every 2 days by scripts/job-ingest/jobscan.py, so read it on each request.
export const dynamic = 'force-dynamic';

const BASE = 'https://ndt-connect.com';
export const metadata: Metadata = {
  title: 'NDT Jobs: Technician, Inspector & Level III Openings',
  description: 'Current NDT job openings for UT, RT, MT, PT and ET technicians, welding inspectors and Level III personnel, collected every two days with a link to the original posting.',
  alternates: { canonical: `${BASE}/ndt-jobs` },
  openGraph: { title: 'NDT Jobs | NDT Connect', url: `${BASE}/ndt-jobs`, type: 'website' },
};

type Job = { id: string; source: string; url: string; title: string; company?: string; location?: string; country?: string; posted?: string; keywords?: string[]; first_seen?: string };
type Feed = { updated?: string; jobs: Job[] };

const PAGE_SIZE = 50;
const SOURCE_NAMES: Record<string, string> = { ndt_org: 'NDT.org', adzuna: 'Adzuna' };
const SEARCHES = ['NDT technician', 'NDT Level III', 'UT technician', 'welding inspector'];

async function loadFeed(): Promise<Feed> {
  try {
    const data = JSON.parse(await readFile(process.env.NDT_JOBS_FILE || '/var/lib/ndt-jobs/jobs.json', 'utf8'));
    return { updated: data.updated, jobs: (data.jobs || []).filter((j: Job) => j.url?.startsWith('https://')) };
  } catch {
    return { jobs: [] };
  }
}

const day = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '');
const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) || '';

export default async function NdtJobsPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const { updated, jobs } = await loadFeed();
  const q = one(searchParams.q).trim().slice(0, 80);
  const country = one(searchParams.country);
  const countries = Array.from(new Set(jobs.map((j) => j.country).filter(Boolean) as string[])).sort();
  const needle = q.toLowerCase();
  const shown = jobs.filter((j) => (!country || j.country === country)
    && (!needle || [j.title, j.company, j.location, ...(j.keywords || [])].join(' ').toLowerCase().includes(needle)));
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, parseInt(one(searchParams.page), 10) || 1));
  const href = (p: number) => `/ndt-jobs?${new URLSearchParams({ ...(q && { q }), ...(country && { country }), ...(p > 1 && { page: String(p) }) })}`;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold text-slate-900">NDT jobs</h1>
      <p className="mt-2 text-slate-600">
        Openings for NDT technicians, inspectors and Level III personnel, collected automatically every two days.
        Each one links to the original posting, where you apply.{updated && ` Last updated ${day(updated)}.`}
      </p>

      <form action="/ndt-jobs" className="mt-6 flex flex-col gap-3 sm:flex-row">
        <input name="q" defaultValue={q} placeholder="UT technician, Level III, Houston..." aria-label="Search jobs" className="flex-1 rounded-lg border border-slate-300 px-3 py-2" />
        <select name="country" defaultValue={country} aria-label="Country" className="rounded-lg border border-slate-300 bg-white px-3 py-2">
          <option value="">All countries</option>
          {countries.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <button type="submit" className="rounded-lg bg-brand px-5 py-2 font-semibold text-white">Search</button>
      </form>

      <p className="mt-4 text-sm text-slate-500">{shown.length} {shown.length === 1 ? 'job' : 'jobs'}</p>

      <ul className="mt-2 space-y-3">
        {shown.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((j) => (
          <li key={j.id} className="rounded-xl border border-slate-200 bg-white p-4">
            <a href={j.url} target="_blank" rel="nofollow noopener noreferrer" className="font-semibold text-slate-900 hover:text-brand">{j.title}</a>
            <p className="mt-1 text-sm text-slate-600">{[j.company, j.location, j.country].filter(Boolean).join(' · ')}</p>
            <p className="mt-1 text-xs text-slate-500">
              {SOURCE_NAMES[j.source] || j.source}{j.first_seen && ` · added ${day(j.first_seen)}`}
            </p>
            {j.source === 'adzuna' && (
              <a href="https://www.adzuna.com" target="_blank" rel="noopener" className="mt-2 inline-flex h-6 min-w-[120px] items-center text-sm font-semibold text-slate-700 underline">Jobs by Adzuna</a>
            )}
          </li>
        ))}
      </ul>
      {shown.length === 0 && <p className="mt-6 text-slate-600">No jobs match. Try a shorter search or all countries.</p>}

      {pages > 1 && (
        <nav className="mt-6 flex items-center justify-between text-sm" aria-label="Pages">
          {page > 1 ? <Link href={href(page - 1)} className="font-semibold text-brand">Previous</Link> : <span />}
          <span className="text-slate-500">Page {page} of {pages}</span>
          {page < pages ? <Link href={href(page + 1)} className="font-semibold text-brand">Next</Link> : <span />}
        </nav>
      )}

      <section className="mt-10 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <h2 className="font-semibold text-slate-900">Search other job sites</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {SEARCHES.map((s) => (
            <li key={s}>
              {s}:{' '}
              <a className="text-brand underline" rel="nofollow noopener" target="_blank" href={`https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(s)}`}>LinkedIn</a>
              {' · '}
              <a className="text-brand underline" rel="nofollow noopener" target="_blank" href={`https://www.indeed.com/jobs?q=${encodeURIComponent(s)}`}>Indeed</a>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-slate-600">Hiring? <Link href="/request-service" className="text-brand underline">Post an inspection request</Link> or <Link href="/register" className="text-brand underline">create a free account</Link>.</p>
      </section>
    </div>
  );
}
