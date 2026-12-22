export type SegmentRole =
  | 'scheme' | 'userinfo' | 'subdomain' | 'registrableDomain'
  | 'port' | 'path' | 'query' | 'fragment'

export interface UrlSegment {
  id: string
  role: SegmentRole
  text: string
  isRealOwner: boolean
}

export interface HomographDetail {
  character: string
  codePoint: string
  script: string
  looksLike: string
}

export interface ParsedUrl {
  error: string | null
  normalizedUrl: string
  schemeOmitted: boolean
  scheme: string
  userinfo: string
  host: string
  decodedHost: string
  subdomain: string
  registrableDomain: string
  tld: string
  port: string
  path: string
  query: string
  fragment: string
  punycodeHost: string
  homographDetails: HomographDetail[]
  clickableSegments: UrlSegment[]
  flags: {
    usesHttps: boolean
    hasUserinfoAt: boolean
    isIpAddress: boolean
    hasHomograph: boolean
    brandInSubdomain: string | null
    brandInPath: string | null
  }
}

export type Misconception =
  | 'Subdomain Trust Fallacy' | '@ Userinfo Blindness' | 'Path Mimicry'
  | 'HTTPS Padlock Myth' | 'Homograph Blindness' | 'Left-to-Right Reading Bias'

export interface Attempt {
  timestamp?: string  // Day 1 records predate timestamp collection.
  phase: 'pre' | 'post'
  urlId: string
  clickedSegment: string
  correct: boolean
  confidence: number
  misconceptionTag: Misconception | null
  isRealBrand?: boolean
}
