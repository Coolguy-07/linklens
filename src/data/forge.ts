import { parseUrlAnatomy } from '../core/urlParser'

// Fixed, inert teaching examples. All combinations stay under .invalid.
export const examples = {
  Google: { name: 'google.example', lookalike: 'g\u043eogle.example' },
  PayPal: { name: 'paypal.example', lookalike: 'p\u0430ypal.example' },
  DocuSign: { name: 'docusign.example', lookalike: 'd\u043ecusign.example' },
  'HDFC Bank': { name: 'hdfcbank.example', lookalike: 'hdfcb\u0430nk.example' },
}
export const servers = ['evil-login.invalid', 'account-verify.invalid'] as const
export const discoveries = ['subdomain', 'userinfo', 'homograph'] as const
export type Discovery = typeof discoveries[number]
export type Trick = Discovery | 'path'
export type Brand = keyof typeof examples
export type Server = typeof servers[number]

export function practiceExample(brand: Brand, server: Server, active: readonly Trick[]) {
  const { name, lookalike } = examples[brand]
  const prefix = active.includes('subdomain') ? 'accounts.' : ''
  const sample = active.includes('homograph') ? lookalike : name
  const label = prefix || active.includes('homograph') ? sample + '.' : ''
  const username = active.includes('userinfo') ? name + '@' : ''
  const path = active.includes('path') ? '/https://' + name + '/verify' : '/login'
  return parseUrlAnatomy('https://' + username + prefix + label + server + path)
}
