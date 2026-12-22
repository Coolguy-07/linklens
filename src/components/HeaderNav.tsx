import { useRef } from 'react'
import { CircleHelp, ClipboardCheck, X } from 'lucide-react'

export const sections = [
  { id: 'pre-check', name: 'Pre-Check' },
  { id: 'url-x-ray', name: 'URL X-Ray' },
  { id: 'attacker-forge', name: 'Attacker Forge' },
  { id: 'click-the-trap', name: 'Click-the-Trap' },
] as const

export default function HeaderNav({ active }: { active: typeof sections[number]['id'] }) {
  const help = useRef<HTMLDialogElement>(null)
  return (
    <header className="topbar">
      <div className="wrap nav-layout">
        <a className="wordmark inline-flex items-center gap-2" href="#pre-check">
          <img src="./lens.svg" alt="" width="41" height="41" />LinkLens
        </a>
        <nav aria-label="Learning path" className="flex items-center">
          {sections.map(({ id, name }, i) => (
            <a key={id} href={'#' + id} aria-current={active === id ? 'page' : undefined}
              aria-label={i ? `${i}. ${name}` : name} className="nav-item inline-flex items-center">
              {i === 0 ? <ClipboardCheck size={18} strokeWidth={2.3} /> : <span className="nav-index">{i}</span>}
              {name}
            </a>
          ))}
        </nav>
        <button type="button" className="help-trigger inline-flex items-center gap-2" onClick={() => help.current?.showModal()}>
          <CircleHelp size={19} strokeWidth={2.2} /> How it works
        </button>
      </div>
      <dialog className="panel help-dialog" ref={help} aria-labelledby="help-heading">
        <div className="flex items-center justify-between gap-4">
          <h2 id="help-heading" className="text-2xl font-extrabold">How it works</h2>
          <button onClick={() => help.current?.close()} className="close-button" aria-label="Close"><X size={22} /></button>
        </div>
        <ol className="my-5 grid list-decimal gap-3 pl-5 leading-relaxed">
          <li><strong>Try the Pre-Check.</strong> Pick the part that identifies each site and rate how sure you feel. You can change your choice until you lock it in.</li>
          <li><strong>Compare your results.</strong> After three links, see how closely your confidence matches your score.</li>
          <li><strong>Explore URL X-Ray.</strong> Try an example or enter a web address to see how a browser reads it. You can jump straight to this lab at any time.</li>
        </ol>
        <p className="text-sm text-muted">LinkLens explains addresses. It cannot verify a site’s safety or legal owner. Avoid pasting private links or passwords.</p>
        <button className="primary mt-6" onClick={() => help.current?.close()}>Got it</button>
      </dialog>
    </header>
  )
}
