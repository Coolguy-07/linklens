import { useEffect, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import HeaderNav, { sections } from './components/HeaderNav'
import PreCheck from './components/PreCheck'
import UrlXRay from './components/UrlXRay'
import ComingSoon from './components/ComingSoon'
import { presets } from './data/presets'

function currentSection() {
  return sections.find(item => '#' + item.id === location.hash)?.id ?? 'pre-check'
}

export default function App() {
  const [section, setSection] = useState(currentSection)
  const [labUrl, setLabUrl] = useState<string>(presets[0].url)

  useEffect(() => {
    function onNavigate() {
      setSection(currentSection())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onNavigate)
    return () => window.removeEventListener('hashchange', onNavigate)
  }, [])

  return (
    <>
      <HeaderNav active={section} />
      <main className="wrap">
        <div hidden={section !== 'pre-check'}><PreCheck onInspect={setLabUrl} /></div>
        <div hidden={section !== 'url-x-ray'}><UrlXRay raw={labUrl} setRaw={setLabUrl} /></div>
        {section === 'attacker-forge' && <ComingSoon lab={2} />}
        {section === 'click-the-trap' && <ComingSoon lab={3} />}
      </main>
      <footer className="wrap flex items-center justify-center gap-2 text-center">
        <ShieldCheck size={17} aria-hidden="true" />
        All practice stays in your browser. No links are opened.
      </footer>
    </>
  )
}
