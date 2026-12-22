import { useRef } from 'react'
import { Check, CircleHelp, ClipboardCheck, X } from 'lucide-react'

export const sections = [
  { id: 'pre-check', name: 'Pre-Check' },
  { id: 'url-x-ray', name: 'URL X-Ray' },
  { id: 'attacker-forge', name: 'Attacker Forge' },
  { id: 'click-the-trap', name: 'Click-the-Trap' },
] as const

export type Section = typeof sections[number]['id']

export default function HeaderNav({ active, completed }: { active: Section, completed: Record<Section, boolean> }) {
  const help = useRef<HTMLDialogElement>(null)
  return (
    <header className="topbar">
      <div className="wrap nav-layout">
        <a className="wordmark inline-flex items-center gap-2" href="#pre-check">
          <img src="./lens.svg" alt="" width="41" height="41" fetchPriority="high" decoding="sync" />LinkLens
        </a>
        <nav aria-label="Learning path" className="flex items-center">
          {sections.map(({ id, name }, i) => (
            <a key={id} href={'#' + id} aria-description={completed[id] ? 'Completed' : undefined} aria-current={active === id ? 'page' : undefined}
              aria-label={i ? `${i}. ${name}` : name} className="nav-item inline-flex items-center">
              {completed[id] ? <span className="nav-index done" title="Completed"><Check size={13} strokeWidth={3} /></span>
                : i === 0 ? <ClipboardCheck size={18} strokeWidth={2.3} /> : <span className="nav-index">{i}</span>}
              {name}
            </a>
          ))}
        </nav>
        <button type="button" className="help-trigger inline-flex items-center gap-2" onClick={() => help.current?.showModal()}>
          <CircleHelp size={19} strokeWidth={2.2} /> How it works
        </button>
      </div>
      <dialog className="panel help-dialog" ref={help} aria-labelledby="help-heading"
        onClick={event => {
          if (event.target !== event.currentTarget) return
          const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect()
          if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
            event.currentTarget.close()
          }
        }}>
        <div className="flex items-center justify-between gap-4">
          <h2 id="help-heading" className="text-2xl font-extrabold">How it works</h2>
          <button type="button" onClick={() => help.current?.close()} className="close-button" aria-label="Close"><X size={22} /></button>
        </div>
        <ol className="my-5 grid list-decimal gap-3 pl-5 leading-relaxed">
          <li><strong>Try the Pre-Check.</strong> Pick the part that identifies each site and rate how sure you feel. You can change your choice until you lock it in.</li>
          <li><strong>Explore URL X-Ray.</strong> Try an example or enter a web address to see how a browser reads it. Choose Step 3 to finish the guide.</li>
          <li><strong>Try Attacker Forge.</strong> Switch on each trick to see which part of the practice address stays the same.</li>
          <li><strong>Play Click-the-Trap.</strong> Answer six new questions, compare your scores and download your results.</li>
        </ol>
        <p className="text-sm text-muted">LinkLens explains addresses. It cannot verify a site’s safety or legal owner. Avoid pasting private links or passwords.</p>
        <button type="button" className="primary mt-6" onClick={() => help.current?.close()}>Got it</button>
      </dialog>
    </header>
  )
}
