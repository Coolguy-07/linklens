import { describe, expect, it, vi } from 'vitest'
import { parseUrlAnatomy as parse } from './urlParser'
import { decodeLabel, encodeLabel } from './punycode'
import { preCheckItems, presets } from '../data/presets'

describe('URL components', () => {
  it('separates a standard web address', () => {
    const url = parse('https://www.google.com/search?q=test')
    expect(url).toMatchObject({
      error: null, schemeOmitted: false, scheme: 'https', userinfo: '', host: 'www.google.com',
      subdomain: 'www', registrableDomain: 'google.com', tld: 'com', port: '',
      path: '/search', query: 'q=test', fragment: '', punycodeHost: 'www.google.com',
      flags: { usesHttps: true, hasUserinfoAt: false, isIpAddress: false, hasHomograph: false,
        brandInPath: null, brandInSubdomain: null },
    })
    expect(url.clickableSegments.map(s => s.text)).toEqual(['https://', 'www.', 'google.com', '/search', '?q=test'])
  })

  it.each([' example.com ', '//example.com', 'example.com'])('adds missing HTTPS to %s', input => {
    expect(parse(input)).toMatchObject({ schemeOmitted: true, normalizedUrl: 'https://example.com', path: '' })
  })

  it('preserves case, credentials, explicit default port, path and empty delimiters', () => {
    const raw = 'HTTPS://a:b@c@Www.Example.com:443/../abc%20d?#'
    const url = parse(raw)
    expect(url).toMatchObject({ scheme: 'https', userinfo: 'a:b@c', host: 'Www.Example.com', port: '443',
      path: '/../abc%20d', query: '', fragment: '' })
    expect(url.clickableSegments.map(s => s.role)).toEqual([
      'scheme', 'userinfo', 'subdomain', 'registrableDomain', 'port', 'path', 'query', 'fragment',
    ])
    expect(url.clickableSegments.map(s => s.text).join('')).toBe(raw)
  })

  it('distinguishes a port from a scheme and @ outside the authority from userinfo', () => {
    expect(parse('example.org:8080/users/@me?u=a@b#@top')).toMatchObject({
      port: '8080', path: '/users/@me', query: 'u=a@b', fragment: '@top',
      schemeOmitted: true, flags: { hasUserinfoAt: false },
    })
  })

  it.each([
    ['https://login.bbc.co.uk/account', 'bbc.co.uk', 'co.uk'],
    ['https://portal.sbi.co.in/netbanking', 'sbi.co.in', 'co.in'],
    ...['org.uk', 'gov.uk', 'ac.uk', 'gov.in', 'ac.in', 'com.au', 'co.jp', 'com.br', 'co.nz', 'github.io']
      .map(suffix => [`www.site.${suffix}`, `site.${suffix}`, suffix]),
  ])('recognizes the suffix in %s', (raw, owner, suffix) => {
    expect(parse(raw)).toMatchObject({ registrableDomain: owner, tld: suffix })
  })

  it('handles a fully qualified host with a trailing dot', () => {
    const result = parse('www.site.co.uk.')
    expect(result.registrableDomain).toBe('site.co.uk')
    expect(result.clickableSegments.at(-1)?.text).toBe('site.co.uk.')
  })

  it('keeps percent-encoded label boundaries aligned with the browser host', () => {
    const raw = 'https://sub%2Efoo%2eexample%2Eco.uk/login'
    const result = parse(raw)
    expect(result).toMatchObject({ subdomain: 'sub.foo', registrableDomain: 'example.co.uk' })
    expect(result.clickableSegments.find(s => s.isRealOwner)?.text).toBe('example%2Eco.uk')
    expect(result.clickableSegments.map(s => s.text).join('')).toBe(raw)
    expect(parse('https://p%D0%B0ypal.com/verify').flags.hasHomograph).toBe(true)
    expect(parse('https://bad%2fhost.com').error).toBeTruthy()
  })

  it.each(['[2001:db8::1]', '127.0.0.1'])('keeps IP address %s intact', host => {
    expect(parse(host + ':8000')).toMatchObject({
      host, port: '8000', subdomain: '', tld: '', registrableDomain: host, flags: { isIpAddress: true },
    })
  })

  it('reports the canonical destination for a shortened IPv4 input', () => {
    expect(parse('http://127.1/')).toMatchObject({ host: '127.1', registrableDomain: '127.0.0.1' })
  })
})

describe('indicators', () => {
  it.each([
    'https://support.apple.com/apple-care',
    'https://apple.apple.com/?return=https%3A%2F%2Fwww.apple.com%2Fapple',
    'https://pineapple.embankment.example.org/pineapple/embankment',
    'https://google2.example.org/?q=mybank&item=.company',
    'https://paypal.paypal.co.uk/PayPal-help',
  ])('ignores the owner and partial brand names in %s', url => {
    expect(parse(url).flags).toMatchObject({ brandInSubdomain: null, brandInPath: null })
  })

  it('retains unrelated brands in hyphenated and percent-encoded tokens', () => {
    expect(parse('payPal-help.apple.com/Apple-care?item=%47oogle-login').flags)
      .toMatchObject({ brandInSubdomain: 'paypal', brandInPath: 'google' })
  })

  it('decodes percent-encoded and ASCII hosts for code point inspection', () => {
    for (const host of ['p%D0%B0ypal.com', 'xn--pypal-4ve.com']) {
      const result = parse(host)
      expect(result.host).toBe(host)
      expect(result.decodedHost).toBe('p\u0430ypal.com')
      expect(result.homographDetails[0].codePoint).toBe('U+0430')
    }
  })
  it('looks past nested familiar names', () => {
    expect(parse('https://accounts.google.com.amp.tinyurl.com/signin')).toMatchObject({
      subdomain: 'accounts.google.com.amp', registrableDomain: 'tinyurl.com', flags: { brandInSubdomain: 'google' },
    })
    expect(parse('https://google.google.co.uk').flags.brandInSubdomain).toBeNull()
  })

  it('checks the authority for userinfo including an empty username', () => {
    expect(parse('https://facebook.com@evil-login.net/auth')).toMatchObject({
      userinfo: 'facebook.com', registrableDomain: 'evil-login.net', flags: { hasUserinfoAt: true },
    })
    expect(parse('https://@site.net/').flags.hasUserinfoAt).toBe(true)
  })

  it('finds brands in an IP address path', () => {
    expect(parse('http://192.168.1.45/paypal/login').flags)
      .toMatchObject({ usesHttps: false, isIpAddress: true, brandInPath: 'paypal' })
  })

  it('does not parse a second URL inside the path as the destination', () => {
    expect(parse('https://evil-login.net/https://google.com/login')).toMatchObject({
      registrableDomain: 'evil-login.net', path: '/https://google.com/login', flags: { brandInPath: 'google' },
    })
    expect(parse('example.org?next=https%3A%2F%2Fother.net').flags.brandInPath).toBe('https://')
    expect(parse('example.org?return=other.com').flags.brandInPath).toBe('.com')
    expect(parse('example.org#google.com').flags.brandInPath).toBeNull()
  })
})

describe('internationalized hosts', () => {
  it('identifies Cyrillic а and preserves the original characters', () => {
    const host = 'p\u0430ypal.com'
    const result = parse(`https://${host}/verify`)
    expect(result.host).toBe(host)
    expect(result.flags.hasHomograph).toBe(true)
    expect(result.punycodeHost).toMatch(/^xn--/)
    expect(result.homographDetails).toEqual([{ character: 'а', codePoint: 'U+0430', script: 'Cyrillic', looksLike: 'a' }])
    expect(parse(result.punycodeHost).homographDetails).toEqual(result.homographDetails)
  })

  it('lists repeated lookalikes in reading order across scripts', () => {
    const result = parse('а.еорсхαа.com')
    expect(result.homographDetails.map(d => d.looksLike).join('')).toBe('aeopcxaa')
    expect(result.homographDetails[6].script).toBe('Greek')
  })

  it('does not treat every international domain or Unicode path as a lookalike', () => {
    expect(parse('bücher.de/а').flags.hasHomograph).toBe(false)
    expect(parse('食狮。中国').registrableDomain).toBe('食狮.中国')
  })

  it.each(['bücher', 'pаypal', '食狮', '例え', 'mañana', '🐈'])('round-trips %s using RFC 3492', label => {
    const ascii = new URL(`https://${label}.com`).hostname.split('.')[0]
    expect(encodeLabel(label)).toBe(ascii)
    expect(decodeLabel(ascii)).toBe(label)
  })

  it('falls back if a URL implementation returns a Unicode hostname', () => {
    vi.stubGlobal('URL', class { hostname = 'bücher.de' })
    try {
      expect(parse('bücher.de').punycodeHost).toBe('xn--bcher-kva.de')
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('interface contract', () => {
  it.each([...preCheckItems, ...presets])('reconstructs $url with exactly one owner', ({ url }) => {
    const { clickableSegments } = parse(url)
    expect(clickableSegments.map(s => s.text).join('')).toBe(url)
    expect(new Set(clickableSegments.map(s => s.id)).size).toBe(clickableSegments.length)
    expect(clickableSegments.filter(s => s.isRealOwner)).toHaveLength(1)
  })

  it('grades all three questions from actual owner segments', () => {
    expect(preCheckItems.map(({ url }) => parse(url).clickableSegments.find(s => s.isRealOwner)?.text))
      .toEqual(['security-check.net', 'account-update.co', 'apple.com'])
  })

  it.each(['', '  ', 'not a url', 'broken', 'https://', 'http:/site.com', 'https:///test.com',
    'https://@', 'example..com', 'https://bad host.com', 'https://:443', 'bad.com:65536',
    'bad.com:abc', '999.0.0.1', 'javascript:alert(1)', '/foo', 'https://[::1', 'a\\b.com',
    'https://evil.net\n@site.org', 'xn--.com', '-bad.com', 'mailto:x@site.com',
  ])('returns a safe empty result for "%s"', input => {
    const url = parse(input)
    expect(url.error).toBeTruthy()
    expect(url.clickableSegments).toEqual([])
    expect(url.registrableDomain).toBe('')
  })
})
