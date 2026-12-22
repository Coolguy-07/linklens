// RFC 3492 Bootstring parameters for DNS labels. Native URL handles IDNA
// validation and mapping first. Encoding is only needed for a non-ASCII result.
const BASE = 36
const INITIAL = 128
const threshold = (k: number, bias: number) => Math.min(26, Math.max(1, k - bias))

function adapt(delta: number, points: number, first: boolean) {
  delta = Math.floor(delta / (first ? 700 : 2))
  delta += Math.floor(delta / points)
  let k = 0
  while (delta > 455) {
    delta = Math.floor(delta / 35)
    k += BASE
  }
  return k + Math.floor((36 * delta) / (delta + 38))
}

const digits = 'abcdefghijklmnopqrstuvwxyz0123456789'

export function encodeLabel(label: string): string {
  if (!/[^\x00-\x7f]/.test(label)) return label
  const points = Array.from(label.normalize('NFC'), ch => ch.codePointAt(0)!)
  if (points.length > 63) throw new RangeError('Label too long')
  const basic = points.filter(p => p < INITIAL)
  let output = basic.length ? String.fromCodePoint(...basic) + '-' : ''
  let handled = basic.length
  let n = INITIAL
  let delta = 0
  let bias = 72
  while (handled < points.length) {
    const next = Math.min(...points.filter(p => p >= n))
    delta += (next - n) * (handled + 1)
    n = next
    for (const point of points) {
      if (point < n) delta++
      if (point !== n) continue
      let q = delta
      for (let k = BASE; ; k += BASE) {
        const t = threshold(k, bias)
        if (q < t) break
        output += digits[t + (q - t) % (BASE - t)]
        q = Math.floor((q - t) / (BASE - t))
      }
      output += digits[q]
      bias = adapt(delta, handled + 1, handled === basic.length)
      delta = 0
      handled++
    }
    delta++
    n++
  }
  return 'xn--' + output
}

// Inspect an already-encoded, validated A-label without changing the URL text.
export function decodeLabel(label: string): string {
  if (!/^xn--/i.test(label)) return label
  const input = label.slice(4).toLowerCase()
  const split = input.lastIndexOf('-')
  const output = split < 0 ? [] : [...input.slice(0, split)]
  let cursor = split + 1
  let n = INITIAL
  let i = 0
  let bias = 72
  while (cursor < input.length) {
    const old = i
    let weight = 1
    for (let k = BASE; ; k += BASE) {
      const digit = digits.indexOf(input[cursor++])
      if (digit < 0) throw new RangeError('Invalid Punycode')
      i += digit * weight
      const t = threshold(k, bias)
      if (digit < t) break
      weight *= BASE - t
    }
    bias = adapt(i - old, output.length + 1, old === 0)
    n += Math.floor(i / (output.length + 1))
    i %= output.length + 1
    output.splice(i++, 0, String.fromCodePoint(n))
  }
  return output.join('')
}
