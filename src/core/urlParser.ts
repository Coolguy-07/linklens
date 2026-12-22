import type { HomographDetail, ParsedUrl, SegmentRole, UrlSegment } from './types'
import { decodeLabel, encodeLabel } from './punycode'

// A teaching subset of the Public Suffix List, including common hosted sites.
const suffixes = new Set([
  'co.uk', 'org.uk', 'gov.uk', 'ac.uk', 'net.uk', 'me.uk', 'sch.uk',
  'co.in', 'gov.in', 'ac.in', 'net.in', 'org.in', 'edu.in', 'res.in',
  'com.au', 'net.au', 'gov.au', 'edu.au', 'org.au', 'co.jp', 'ne.jp', 'ac.jp',
  'com.br', 'org.br', 'net.br', 'co.nz', 'org.nz', 'co.za', 'com.cn', 'com.sg',
  'com.mx', 'com.tr', 'com.hk', 'co.kr', 'com.tw', 'co.il', 'com.ar', 'com.ph',
  'github.io', 'pages.dev', 'vercel.app', 'netlify.app', 'blogspot.com',
])
const brands = ['google', 'paypal', 'amazon', 'apple', 'microsoft', 'facebook', 'netflix', 'docusign', 'hdfcbank', 'bank']
const confusables: Record<string, string> = {
  а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', х: 'x', у: 'y', і: 'i', ј: 'j', ѕ: 's', һ: 'h', ӏ: 'l',
  А: 'A', В: 'B', Е: 'E', К: 'K', М: 'M', Н: 'H', О: 'O', Р: 'P', С: 'C', Т: 'T', Х: 'X',
  α: 'a', ο: 'o', ρ: 'p', ι: 'i', ν: 'v', κ: 'k', χ: 'x',
  Α: 'A', Β: 'B', Ε: 'E', Ζ: 'Z', Η: 'H', Ι: 'I', Κ: 'K', Μ: 'M', Ν: 'N', Ο: 'O', Ρ: 'P', Τ: 'T', Χ: 'X',
}

export function codePoint(character: string) {
  return 'U+' + character.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')
}

function inspectHost(host: string): HomographDetail[] {
  const details: HomographDetail[] = []
  for (const character of host) {
    const looksLike = confusables[character]
    if (looksLike) details.push({
      character, looksLike, codePoint: codePoint(character),
      script: /\p{Script=Cyrillic}/u.test(character) ? 'Cyrillic' : 'Greek',
    })
  }
  return details
}

function invalid(error: string): ParsedUrl {
  return {
    error, normalizedUrl: '', schemeOmitted: false, scheme: '', userinfo: '', host: '', decodedHost: '',
    subdomain: '', registrableDomain: '', tld: '', port: '', path: '', query: '', fragment: '',
    punycodeHost: '', homographDetails: [], clickableSegments: [],
    flags: {
      usesHttps: false, hasUserinfoAt: false, isIpAddress: false, hasHomograph: false,
      brandInSubdomain: null, brandInPath: null,
    },
  }
}

function findBrand(text: string, ownerLabel: string) {
  const tokens = new Set(text.toLowerCase().split(/[^\p{L}\p{N}]+/u))
  return brands.find(brand => brand !== ownerLabel && tokens.has(brand)) ?? null
}

function findPathBrand(tail: string, owner: string, ownerLabel: string) {
  let text = tail.toLowerCase()
  try {
    text = decodeURIComponent(text).toLowerCase()
  } catch {
    // A literal percent sign in a path must not break inspection.
  }
  // Remove self-references before checking for generic nested URL markers.
  const external = text.replace(/(?:https?:\/\/)?[\p{L}\p{N}.-]+/gu, address => {
    const name = address.replace(/^https?:\/\//, '')
    return name === owner || name.endsWith('.' + owner) ? ' ' : address
  })
  return findBrand(external, ownerLabel) ?? external.match(/https?:\/\/|\.com\b/)?.[0] ?? null
}

function parseWebUrl(raw: string): ParsedUrl {
  const input = raw.trim()
  if (!input) return invalid('Enter a web address to see its parts.')
  if (/[\u0000-\u001f\u007f\\]/.test(input)) return invalid('Remove the backslashes or control characters.')
  const prefix = input.match(/^([a-z][a-z\d+.-]*):\/\//i)
  if ((prefix && !/^https?$/i.test(prefix[1])) || (!prefix && /^(https?|mailto|data|javascript|file):/i.test(input))) {
    return invalid('Use a web address starting with http:// or https://.')
  }
  const normalizedUrl = prefix ? input : 'https://' + input.replace(/^\/\//, '')
  const start = prefix?.[0] ?? 'https://'
  const scheme = start.slice(0, -3).toLowerCase()

  // Split the RFC 3986 components before URL serialization can change their
  // spelling, remove a default port, collapse dot segments or insert a slash.
  const match = /^([^/?#]+)(\/[^?#]*)?(\?[^#]*)?(#[\s\S]*)?$/.exec(normalizedUrl.slice(start.length))
  if (!match || /\s/.test(match[1])) return invalid('Check the website name for spaces or missing text.')
  const [, authority, path = '', search = '', hash = ''] = match
  const at = authority.lastIndexOf('@')
  const userinfo = at < 0 ? '' : authority.slice(0, at)
  const server = authority.slice(at + 1)
  const parts = /^(\[[^\]]+\]|[^:]+)(:\d+)?$/.exec(server)
  if (!parts) return invalid('Check the host and port. Use a website name or an IP address.')
  const [, host, portText = ''] = parts

  const url = new URL(normalizedUrl)
  const punycodeHost = url.hostname.split('.').map(encodeLabel).join('.')
  const isIpAddress = /^\d+\.\d+\.\d+\.\d+$/.test(punycodeHost) || punycodeHost.startsWith('[')
  const dnsName = punycodeHost.replace(/\.$/, '')
  const asciiLabels = dnsName.split('.')
  // Preserve the exact delimiter widths when a dot is encoded or mapped by IDNA.
  const rawLabels = host.split(/([.\u3002\uff0e\uff61]|%2e|%e3%80%82|%ef%bc%8e|%ef%bd%a1)/i)
  const labels = rawLabels.filter((_, i) => i % 2 === 0).map(decodeURIComponent)
  if (labels.at(-1) === '') labels.pop()
  if (!isIpAddress && (
    labels.length !== asciiLabels.length || dnsName.length > 253 ||
    (asciiLabels.length === 1 && dnsName !== 'localhost') ||
    asciiLabels.some(l => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(l))
  )) return invalid('Enter a complete website name, such as example.com.')

  const suffixSize = suffixes.has(asciiLabels.slice(-2).join('.')) ? 2 : 1
  const ownerIndex = isIpAddress ? 0 : Math.max(0, labels.length - suffixSize - 1)
  const subdomain = labels.slice(0, ownerIndex).join('.')
  const registrableDomain = isIpAddress ? punycodeHost : labels.slice(ownerIndex).join('.')
  const tld = isIpAddress || labels.length === 1 ? '' : labels.slice(-suffixSize).join('.')
  const decodedHost = isIpAddress ? host : labels.map(decodeLabel).join('.')
  const homographDetails = isIpAddress ? [] : inspectHost(decodedHost)
  const ownerLabel = asciiLabels[ownerIndex]
  const brandInSubdomain = findBrand(subdomain, ownerLabel)

  const clickableSegments: UrlSegment[] = []
  function add(role: SegmentRole, text: string) {
    if (text) clickableSegments.push({ id: role, role, text, isRealOwner: role === 'registrableDomain' })
  }
  add('scheme', start)
  add('userinfo', authority.slice(0, at + 1))
  const boundary = rawLabels.slice(0, ownerIndex * 2).join('').length
  add('subdomain', host.slice(0, boundary))
  add('registrableDomain', host.slice(boundary))
  add('port', portText)
  add('path', path)
  add('query', search)
  add('fragment', hash)

  return {
    error: null, normalizedUrl, schemeOmitted: !prefix, scheme, userinfo, host, decodedHost, subdomain,
    registrableDomain, tld, port: portText.slice(1), path, query: search.slice(1),
    fragment: hash.slice(1), punycodeHost, homographDetails, clickableSegments,
    flags: {
      usesHttps: scheme === 'https', hasUserinfoAt: at >= 0, isIpAddress,
      hasHomograph: homographDetails.length > 0, brandInSubdomain,
      brandInPath: findPathBrand(path + search, registrableDomain.toLowerCase(), ownerLabel),
    },
  }
}

export function parseUrlAnatomy(rawInput: string): ParsedUrl {
  try {
    return parseWebUrl(rawInput)
  } catch {
    return invalid('Check the website name and port, then try again.')
  }
}
