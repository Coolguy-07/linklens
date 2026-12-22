import { ArrowLeft, Hammer, MousePointerClick } from 'lucide-react'
import { sections } from './HeaderNav'

export default function ComingSoon({ lab }: { lab: 2 | 3 }) {
  const Icon = lab === 2 ? Hammer : MousePointerClick
  return (
    <section className="panel mx-auto mt-14 max-w-2xl py-16 text-center">
      <div className="mx-auto mb-5 grid size-16 place-items-center rounded-full border-2 bg-sun">
        <Icon size={30} />
      </div>
      <p className="eyebrow">Lab {lab}</p>
      <h1 className="my-3 text-4xl font-extrabold tracking-tight">{sections[lab].name}</h1>
      <p className="mb-8 text-lg text-muted">Coming next (Day 2)</p>
      <a href="#url-x-ray" className="primary"><ArrowLeft size={19} /> Back to URL X-Ray</a>
    </section>
  )
}
