import { useMemo, useState } from 'react'
import { ArrowRight, ChevronDown, CodeXml, Globe, Info, Link2, LockKeyhole, X } from 'lucide-react'
import { codePoint, parseUrlAnatomy } from '../core/urlParser'
import UrlWarnings from './UrlWarnings'
import { presets } from '../data/presets'
import type { ParsedUrl, SegmentRole, UrlSegment } from '../core/types'

const anatomy = {
  scheme: ['Protocol', 'The browser uses this to decide how to connect, with HTTPS encrypting the connection.', 'blue'],
  userinfo: ['Userinfo@', 'The browser treats everything before the last @ here as sign-in information, even if it looks like a website.', 'pink'],
  subdomain: ['Subdomain', 'The domain holder can choose this prefix to name a section of the site, even using a familiar brand.', 'purple'],
  registrableDomain: ['Real Owner Domain', 'This is the domain someone registered, which is the part to compare with the website you intended to visit.', 'yellow'],
  port: ['Port', 'This number tells the browser which service to contact on the host.', 'blue'],
  path: ['Path & Query', 'This tells the site which page to load and what information to pass along, even when it contains another URL.', 'mint'],
  query: ['Path & Query', 'These details are sent to the site after the browser has identified the destination.', 'mint'],
  fragment: ['Fragment', 'This points to a location within the page and stays in your browser.', 'blue'],
} as const

function anatomyParts(parsed: ParsedUrl) {
  const parts: UrlSegment[] = []
  for (const segment of parsed.clickableSegments) {
    const previous = parts.at(-1)
    if (segment.role === 'query' && previous?.role === 'path') previous.text += segment.text
    else parts.push({ ...segment })
  }
  return parts
}

function Anatomy({ parsed }: { parsed: ParsedUrl }) {
  const [selected, select] = useState<SegmentRole>('registrableDomain')
  const [preview, setPreview] = useState<SegmentRole | null>(null)
  const active = preview ?? selected
  const isAddress = parsed.flags.isIpAddress || !parsed.tld || parsed.tld === parsed.registrableDomain
  function label(role: SegmentRole) {
    return isAddress && role === 'registrableDomain' ? 'Host address' : anatomy[role][0]
  }
  const description = isAddress && active === 'registrableDomain'
    ? 'The browser uses this host directly, so there is no registered domain to look up here.'
    : anatomy[active][1]
  return (
    <>
      <div className="anatomy flex flex-wrap gap-2" role="group" aria-label="URL anatomy">
        {anatomyParts(parsed).map(({ role, text }) => (
          <button type="button" key={role} data-tone={anatomy[role][2]} aria-pressed={selected === role}
            className={active === role ? 'spotlight' : ''}
            onMouseEnter={() => setPreview(role)} onMouseLeave={() => setPreview(null)}
            onFocus={() => setPreview(role)} onBlur={() => setPreview(null)}
            onClick={() => { select(role); setPreview(null) }}>
            <span>{label(role)}</span><bdi dir="ltr">{text}</bdi>
          </button>
        ))}
      </div>
      <div className="explanation flex items-start gap-2.5" aria-live="polite">
        <Info size={18} className="mt-0.5 shrink-0" />
        <p><strong>{label(active)}. </strong>{description}</p>
      </div>
      <div className="destination">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Globe size={22} /> Browser actually connects to:
          <bdi className="owner" dir="ltr">{parsed.flags.hasHomograph ? parsed.decodedHost : parsed.registrableDomain}</bdi>
          {parsed.flags.hasHomograph && (
            <span className="inline-flex min-w-0 items-center gap-2">
              <ArrowRight size={19} className="shrink-0" aria-hidden="true" />
              <span className="sr-only">Punycode</span>
              <bdi dir="ltr" className="min-w-0 font-mono">{parsed.punycodeHost}</bdi>
            </span>
          )}
        </div>
        <UrlWarnings parsed={parsed} />
        {!parsed.flags.hasHomograph && parsed.host !== parsed.punycodeHost && (
          <p className="mt-2 text-sm">Browser hostname <code>{parsed.punycodeHost}</code></p>
        )}
        {parsed.subdomain && (
          <p className="mt-2 text-sm">{parsed.flags.hasHomograph ? 'Real Owner Domain' : 'Full host'}{' '}
            <bdi dir="ltr" className="font-mono">{parsed.flags.hasHomograph ? parsed.registrableDomain : parsed.host}</bdi>
          </p>
        )}
      </div>
    </>
  )
}

function ReadingGuide({ parsed, onComplete }: { parsed: ParsedUrl, onComplete: () => void }) {
  const [step, setStep] = useState(0)
  const { flags, path, subdomain, registrableDomain, tld, clickableSegments } = parsed
  const tail = ['path', 'query', 'fragment']
  const hasTail = clickableSegments.some(part => tail.includes(part.role))
  const guides = [
    {
      title: 'Find the first / after ://',
      hint: path
        ? 'The first slash starts the path. Everything from that slash onward can be ignored when identifying the site.'
        : hasTail ? 'There’s no path. Stop at the first ? or # instead. The rest does not identify the site.'
          : 'There’s no path, query or fragment here. The host runs to the end, apart from any port number.',
      matches: (role: SegmentRole) => hasTail ? tail.includes(role) : role === 'registrableDomain',
    },
    {
      title: 'Check for @',
      hint: flags.hasUserinfoAt
        ? 'The browser treats what comes before the last @ in this section as a username or password. Start looking for the host after it.'
        : 'There’s no @ before the path, query or fragment, so there’s no username to skip. Focus on the host.',
      matches: (role: SegmentRole) => flags.hasUserinfoAt ? role === 'userinfo' : ['subdomain', 'registrableDomain'].includes(role),
    },
    {
      title: 'Read right-to-left',
      hint: flags.isIpAddress || !tld || tld === registrableDomain
        ? 'Use this host directly. There is no separate name and suffix to combine.'
        : `Start at .${tld} and take one more name to its left. That gives you ${registrableDomain}. ${subdomain ? 'Anything farther left is a subdomain the domain holder can choose.' : 'There is no subdomain here.'}`,
      matches: (role: SegmentRole) => role === 'registrableDomain',
    },
  ]
  const guide = guides[step]
  return (
    <section className="guide panel min-w-0">
      <h2>Read like a browser</h2>
      <div className="mt-4 flex gap-2" role="group" aria-label="Reading steps">
        {guides.map((item, i) => (
          <button type="button" key={item.title} className="step" aria-pressed={step === i} onClick={() => { setStep(i); if (i === 2) onComplete() }}>Step {i + 1}</button>
        ))}
      </div>
      <div aria-live="polite">
        <div className="step-url" dir="ltr">
          {clickableSegments.map(({ id, role, text }) => (
            <bdi key={id} className={guide.matches(role) ? 'lit' : ''}>{text}</bdi>
          ))}
        </div>
        <h3 className="mb-1 text-lg font-extrabold">{guide.title}</h3>
        <p>{guide.hint}</p>
      </div>
    </section>
  )
}

function Inspector({ parsed }: { parsed: ParsedUrl }) {
  return (
    <details className="inspector">
      <summary className="flex items-center gap-3 font-bold">
        <CodeXml className="shrink-0" size={22} /> Under the Hood (RFC 3986 &amp; Punycode)
        <ChevronDown size={20} className="ml-auto shrink-0" />
      </summary>
      <div className="grid gap-4 pt-5">
        <p><strong>ASCII / Punycode</strong> <code>{parsed.punycodeHost}</code></p>
        {parsed.homographDetails.length > 0 && (
          <ul>
            {parsed.homographDetails.map((detail, i) => (
              <li key={i}><mark className="rounded px-1.5">{detail.character}</mark> {detail.codePoint} · {detail.script} · looks like Latin <code>{detail.looksLike}</code></li>
            ))}
          </ul>
        )}
        <h3 className="font-bold">Host code points</h3>
        <div className="flex flex-wrap gap-1.5">
          {Array.from(parsed.decodedHost, (ch, i) => (
            <code key={i} className={parsed.homographDetails.some(d => d.character === ch) ? 'suspect' : ''}>
              {ch} {codePoint(ch)}
            </code>
          ))}
        </div>
        <p className="text-sm">Real Owner Domain estimates the registrable domain (eTLD+1) using common suffixes. Lookalike checks cover selected Cyrillic and Greek letters. Neither test establishes trust.</p>
        <pre tabIndex={0}>{JSON.stringify(parsed, null, 2)}</pre>
      </div>
    </details>
  )
}

interface XRayProps {
  raw: string
  setRaw: (url: string) => void
  onComplete: () => void
}

export default function UrlXRay({ raw, setRaw, onComplete }: XRayProps) {
  const parsed = useMemo(() => parseUrlAnatomy(raw), [raw])

  return (
    <article className="lab">
      <div className="lab-heading flex items-center gap-4">
        <span className="tag eyebrow">Lab 1</span>
        <h1>URL X-Ray</h1>
      </div>
      <section className="panel lab-main">
        <label className="text-lg font-bold" htmlFor="test-url">Try a URL or pick an example</label>
        <div className="url-entry flex items-center gap-3">
          <Link2 className="shrink-0" size={22} />
          <input id="test-url" type="text" className="min-w-0 flex-1 font-mono" dir="ltr" autoComplete="off"
            spellCheck={false} autoCapitalize="none" placeholder="Enter a web address" value={raw}
            onChange={e => setRaw(e.target.value)} aria-invalid={Boolean(parsed.error)} />
          {raw && <button type="button" className="close-button" aria-label="Clear URL" onClick={() => setRaw('')}><X size={19} /></button>}
        </div>
        <div className="presets flex flex-wrap gap-2" role="group" aria-label="Example URLs">
          {presets.map(({ label, url }) => (
            <button type="button" key={label} onClick={() => setRaw(url)} aria-pressed={raw === url}>{label}</button>
          ))}
        </div>
        {parsed.error ? <p role="status" className="mt-6 font-semibold">{parsed.error}</p> : (
          <>
            {parsed.schemeOmitted && <p className="mt-4 text-sm text-muted">No protocol entered. Showing https:// by default.</p>}
            <Anatomy key={raw} parsed={parsed} />
          </>
        )}
      </section>
      {!parsed.error && (
        <>
          <div className="lab-grid grid gap-6">
            <ReadingGuide parsed={parsed} onComplete={onComplete} />
            <aside className="myth panel">
              <span className="inline-flex items-center gap-2 font-mono text-sm"><LockKeyhole size={17} /> https://</span>
              <h2 className="mt-4 mb-2">The padlock myth</h2>
              <p>The padlock means your connection is encrypted. Attackers can also get free HTTPS certificates. Always check which domain would receive your information.</p>
            </aside>
          </div>
          <Inspector parsed={parsed} />
        </>
      )}
      <div className="mt-8 text-right">
        <a className="primary" href="#attacker-forge" onClick={onComplete}>Next: Build These Traps Yourself in Lab 2 <ArrowRight className="shrink-0" size={19} /></a>
      </div>
    </article>
  )
}
