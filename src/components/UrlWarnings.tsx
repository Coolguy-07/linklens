import { TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import type { ParsedUrl } from '../core/types'

export default function UrlWarnings({ parsed }: { parsed: ParsedUrl }) {
  const { brandInSubdomain, brandInPath, hasUserinfoAt, isIpAddress, hasHomograph } = parsed.flags
  const warnings: (false | [string, ReactNode])[] = [
    !!brandInSubdomain && ['Brand in the subdomain', <>“{brandInSubdomain}” appears in a prefix that the domain holder can choose.</>],
    hasUserinfoAt && ['Username before @', <>The browser reads the host after the last @ in the sign-in section.</>],
    isIpAddress && ['Direct IP address', <>This link uses a network address, so there’s no domain name to compare with the site you expected.</>],
    !!brandInPath && ['Name or URL after the host', <>“{brandInPath}” appears in the path or query, where it can’t change the initial destination.</>],
    hasHomograph && ['Lookalike letters · Punycode', <>The browser reads <code>{parsed.punycodeHost}</code>. Open “Under the Hood” to inspect the letters.</>],
  ]
  return (
    <div role="status">
      {warnings.map(warning => warning && (
        <div key={warning[0]} className="warning mt-3">
          <strong className="inline-flex items-center gap-1.5"><TriangleAlert size={17} /> {warning[0]}</strong>
          <p>{warning[1]}</p>
        </div>
      ))}
    </div>
  )
}
