import { useState } from 'react'
import { ArrowRight, Check, CircleCheck, Eye, Globe, LockKeyhole, Monitor, Smartphone } from 'lucide-react'
import { examples, servers, discoveries, practiceExample } from '../data/forge'
import type { Brand, Discovery, Server, Trick } from '../data/forge'

const tricks = [
  {
    id: 'subdomain', title: 'Subdomain Spoof', badge: 'Brand in prefix', tone: 'purple',
    note: 'Power users missed 74.6% of questions with the brand in a subdomain (Albakry et al., CHI 2020).',
  },
  {
    id: 'userinfo', title: '@ Userinfo Trap', badge: 'Username before @', tone: 'pink',
    note: 'Only 14.7% chose the right destination in the study’s @ example (Albakry et al., CHI 2020).',
  },
  {
    id: 'homograph', title: 'Lookalike Homograph', badge: 'Lookalike letters', tone: 'blue',
    note: 'Participants mistook lookalike domains for real ones in 42–49% of responses (Hu et al., USENIX Security 2021).',
  },
  {
    id: 'path', title: 'Path Mimicry', badge: 'URL in path', tone: 'mint',
    note: 'A familiar address after the first slash can draw your eye away from the actual host.',
  },
] as const

function explanation(active: Trick[]) {
  if (active.length > 1) return 'Familiar text can appear in several places, so isolate the host and read its last two labels here.'
  switch (active[0]) {
    case 'userinfo': return 'The name before @ looks familiar, but the browser looks after @ for the host.'
    case 'subdomain': return 'The familiar name on the left is a prefix controlled by the domain holder.'
    case 'path': return 'The second address is part of a page path on the first site.'
    case 'homograph': return 'A Cyrillic letter looks like a Latin letter, but the browser encodes the label differently.'
    default: return 'This is the starting address. Try a switch and watch which part stays the same.'
  }
}

interface ForgeProps {
  tried: Discovery[]
  onTry: (id: Discovery) => void
}

export default function AttackerForge({ tried, onTry }: ForgeProps) {
  const [brand, setBrand] = useState<Brand>('Google')
  const [server, setServer] = useState<Server>(servers[0])
  const [mobile, setMobile] = useState(false)
  const [active, setActive] = useState<Trick[]>([])
  const parsed = practiceExample(brand, server, active)
  const completed = tried.length === discoveries.length

  function toggle(id: Trick) {
    if (active.includes(id)) {
      setActive(active.filter(item => item !== id))
    } else {
      setActive([...active, id])
      if (id !== 'path' && !tried.includes(id)) onTry(id)
    }
  }

  return (
    <article className="lab forge">
      <div className="lab-heading flex items-center gap-4">
        <span className="tag eyebrow">Lab 2</span>
        <h1>Attacker Forge</h1>
      </div>
      <section className="panel forge-controls">
        <div className="forge-top">
          <div>
            <h2>Build the Disguise Yourself</h2>
            <p className="text-sm text-muted">Combine clues on reserved practice addresses.</p>
          </div>
          <label>Target Brand
            <select value={brand} onChange={event => setBrand(event.target.value as Brand)}>
              {Object.keys(examples).map(key => <option key={key}>{key}</option>)}
            </select>
          </label>
          <label>Attacker Server
            <select value={server} onChange={event => setServer(event.target.value as Server)}>
              {servers.map(host => <option key={host}>{host}</option>)}
            </select>
          </label>
        </div>
        <div className="tricks">
          {tricks.map(({ id, title, note }) => (
            <button type="button" role="switch" aria-checked={active.includes(id)} aria-label={title}
              key={id} onClick={() => toggle(id)} aria-describedby={id + '-note'}>
              <span className="switch" aria-hidden="true" />
              <span><strong>{title}</strong><span id={id + '-note'}>{note}</span></span>
            </button>
          ))}
        </div>
      </section>
      <div className="preview-grid">
        <section className="panel">
          <h2><Eye size={21} /> What a Victim Sees</h2>
          <div className="mt-4 flex gap-2" role="group" aria-label="Preview width">
            <button type="button" className="step" aria-pressed={!mobile} onClick={() => setMobile(false)}><Monitor size={16} /> Desktop</button>
            <button type="button" className="step" aria-pressed={mobile} onClick={() => setMobile(true)}><Smartphone size={16} /> Mobile</button>
          </div>
          <div className="mock-window">
            <div className={mobile ? 'demo-bar narrow' : 'demo-bar'}>
              <LockKeyhole size={16} className="shrink-0" />
              <code dir="ltr" className={mobile ? undefined : 'text-sm'}>
                {mobile ? parsed.normalizedUrl : parsed.clickableSegments.map(part => (
                  <span key={part.id} className="inline-block max-w-full">{part.text}</span>
                ))}
              </code>
            </div>
          </div>
          <p className="text-sm text-muted">
            {mobile ? 'The 260px preview can hide the end of a link. ' : ''}
            The lock means encryption. Attackers can get free HTTPS certificates too.
          </p>
        </section>
        <section className="panel" aria-live="polite">
          <h2><Globe size={21} /> Where the Browser Actually Connects</h2>
          <p className="mt-4 mb-1 text-sm font-bold">Real Owner Domain</p>
          <bdi className="owner" dir="ltr">{parsed.registrableDomain}</bdi>
          {parsed.flags.hasHomograph && (
            <p className="mt-3 text-sm"><strong>Punycode </strong><code>{parsed.punycodeHost}</code></p>
          )}
          <div className="badges">
            {tricks.filter(({ id }) => active.includes(id)).map(({ id, tone, badge }) =>
              <span key={id} data-tone={tone}>{badge}</span>)}
          </div>
          <p className="text-sm">{explanation(active)}</p>
        </section>
      </div>
      <section className="discovery">
        <div>
          <h2>Discoveries <span>{tried.length} / {discoveries.length}</span></h2>
          <div className="discovery-meter" aria-hidden="true"><i style={{ width: (tried.length / discoveries.length * 100) + '%' }} /></div>
          <ul className="flex flex-wrap gap-x-4 gap-y-2">
            {discoveries.map((id, i) => (
              <li key={id} className="flex items-center gap-1">
                {tried.includes(id) ? <CircleCheck size={16} className="text-emerald-800" aria-label="Done" /> : <span className="empty-check" />}
                Try {['Subdomain Spoof', '@ Trap', 'Homograph'][i]}
              </li>
            ))}
          </ul>
        </div>
        {completed && <a href="#click-the-trap" className="primary">
          Test Your New Eyes in Lab 3: Click-the-Trap <ArrowRight className="shrink-0" size={19} />
        </a>}
        {!completed && <p className="flex items-center gap-2 text-sm text-muted"><Check size={18} /> Try each technique on the checklist to finish this lab.</p>}
      </section>
    </article>
  )
}
