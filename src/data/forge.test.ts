import { expect, it } from 'vitest'
import { discoveries, examples, practiceExample, servers } from './forge'
import type { Brand } from './forge'

it.each(Object.keys(examples) as Brand[])('keeps all %s previews inert and consistent', brand => {
  const tricks = [...discoveries, 'path'] as const
  for (const server of servers) {
    for (let mask = 0; mask < 16; mask++) {
      const active = tricks.filter((_, i) => mask & (1 << i))
      const parsed = practiceExample(brand, server, active)
      expect(parsed.error).toBeNull()
      expect(parsed.registrableDomain).toBe(server)
      expect(parsed.punycodeHost.endsWith('.invalid')).toBe(true)
      expect(parsed.flags.hasHomograph).toBe(active.includes('homograph'))
      expect(parsed.flags.hasUserinfoAt).toBe(active.includes('userinfo'))
      expect(!!parsed.flags.brandInPath).toBe(active.includes('path'))
      expect(parsed.subdomain.startsWith('accounts.')).toBe(active.includes('subdomain'))
      expect(parsed.clickableSegments.map(s => s.text).join('')).toBe(parsed.normalizedUrl)
    }
  }
})
