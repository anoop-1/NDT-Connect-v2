import { Fragment } from 'react';

/** Renders guide text: **bold**, [n] citation markers (linked to #ref-n) and [label](url) links.
 *  Links to atlantisndt.com (NDT-Connect's sister company, Atlantis NDT) get referral UTM tags. No HTML injection. */
const utm = (u: string) => u.includes('atlantisndt.com') && !u.includes('utm_') ? `${u}${u.includes('?') ? '&' : '?'}utm_source=ndt-connect&utm_medium=referral&utm_campaign=inline` : u;
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\((?:https?:\/\/|\/)[^)\s]+\)|\[\d+\])/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) => {
        const cite = p.match(/^\[(\d+)\]$/);
        if (cite) return <sup key={i}><a href={`#ref-${cite[1]}`} className="text-brand hover:underline" aria-label={`Reference ${cite[1]}`}>[{cite[1]}]</a></sup>;
        const link = p.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
        if (link) { const ext = link[2].startsWith('http'); return <a key={i} href={utm(link[2])} className="font-medium text-brand underline-offset-2 hover:underline" {...(ext ? { target: '_blank', rel: 'noopener' } : {})}>{link[1]}</a>; }
        if (p.startsWith('**') && p.endsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>;
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </>
  );
}
