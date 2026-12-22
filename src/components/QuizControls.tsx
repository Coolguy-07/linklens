import { ArrowRight, LockKeyhole, Star } from 'lucide-react'
import type { UrlSegment } from '../core/types'

type AddressProps = {
  labelId: string
  parts: UrlSegment[]
  selected: UrlSegment | null
  onSelect: (part: UrlSegment) => void
  locked?: boolean
}

export function QuizAddress(props: AddressProps) {
  return (
    <>
      <h2 id={props.labelId}>Click the part of this URL that tells you who actually owns the website.</h2>
      <AddressBar {...props} />
    </>
  )
}

function AddressBar({ labelId, parts, selected, onSelect, locked }: AddressProps) {
  return (
    <div className="browser-frame flex items-center">
      <div className="window-dots flex gap-1.5" aria-hidden="true"><i /><i /><i /></div>
      <div className="address flex min-w-0 flex-1 items-center">
        <LockKeyhole className="shrink-0" size={19} aria-hidden="true" />
        <div className="tokens flex min-w-0 flex-1 flex-wrap items-center" role="group" aria-labelledby={labelId}>
          {parts.map(part => (
            <button type="button" key={part.id} disabled={locked}
              className={locked && part.isRealOwner ? 'true-owner' : ''}
              aria-pressed={selected?.id === part.id} onClick={() => onSelect(part)}>
              {part.text}
            </button>
          ))}
        </div>
        <Star className="shrink-0" size={21} aria-hidden="true" />
      </div>
    </div>
  )
}

export function LockAnswer({ disabled, onLock }: { disabled: boolean, onLock: () => void }) {
  return (
    <button type="button" className="primary lock-in" disabled={disabled} onClick={onLock}>
      Lock in answer <ArrowRight size={21} strokeWidth={2.5} />
    </button>
  )
}

export function Confidence({ id, value, onChange }: { id: string, value: number, onChange: (value: number) => void }) {
  return (
    <div className="confidence">
      <div className="flex items-center gap-3">
        <label htmlFor={id}>How sure are you?</label>
        <output htmlFor={id}>{value}%</output>
      </div>
      <input className="w-full" id={id} type="range" min={25} max={100} value={value}
        aria-valuetext={value + '%'} style={{ backgroundSize: `${(value - 25) / 75 * 100}% 100%` }}
        onChange={event => onChange(event.target.valueAsNumber)} />
      <div className="flex justify-between" aria-hidden="true"><span>25%</span><span>100%</span></div>
    </div>
  )
}
