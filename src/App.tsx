import { useEffect, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import HeaderNav, { sections } from './components/HeaderNav'
import PreCheck from './components/PreCheck'
import UrlXRay from './components/UrlXRay'
import AttackerForge from './components/AttackerForge'
import ClickTheTrap from './components/ClickTheTrap'
import { quizzes } from './core/assessment'
import { discoveries, type Discovery } from './data/forge'
import { useAttempts } from './useAttempts'
import { presets } from './data/presets'

function currentSection() {
  return sections.find(item => '#' + item.id === location.hash)?.id ?? 'pre-check'
}

const labKey = 'linklens:labs:v1'
const emptyProgress = { xray: false, tried: [] as Discovery[] }

function loadProgress() {
  try {
    const data = JSON.parse(localStorage.getItem(labKey) ?? '{}')
    const tried = discoveries.filter(id => Array.isArray(data.tried) && data.tried.includes(id))
    return { xray: data.xray === true, tried }
  } catch {
    return emptyProgress
  }
}

export default function App() {
  const pre = useAttempts('pre')
  const post = useAttempts('post')
  const [progress, setProgress] = useState(loadProgress)
  const [resetVersion, setResetVersion] = useState(0)
  const [section, setSection] = useState(currentSection)
  const [labUrl, setLabUrl] = useState<string>(presets[0].url)

  const completed = {
    'pre-check': pre.answers.length === quizzes.pre.length,
    'url-x-ray': progress.xray,
    'attacker-forge': progress.tried.length === discoveries.length,
    'click-the-trap': post.answers.length === quizzes.post.length,
  }

  function updateProgress(next: typeof progress) {
    setProgress(next)
    try {
      if (!next.xray && !next.tried.length) localStorage.removeItem(labKey)
      else localStorage.setItem(labKey, JSON.stringify(next))
    } catch {
      // Progress still works in memory when browser storage is blocked.
    }
  }

  function resetAll() {
    pre.save([])
    post.save([])
    updateProgress(emptyProgress)
    setLabUrl(presets[0].url)
    setResetVersion(version => version + 1)
    location.hash = 'pre-check'
  }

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
      <HeaderNav active={section} completed={completed} />
      <main key={resetVersion} className="wrap">
        <div hidden={section !== 'pre-check'}><PreCheck pre={pre} onInspect={setLabUrl} /></div>
        <div hidden={section !== 'url-x-ray'}>
          <UrlXRay raw={labUrl} setRaw={setLabUrl} onComplete={() => updateProgress({ ...progress, xray: true })} />
        </div>
        <div hidden={section !== 'attacker-forge'}>
          <AttackerForge tried={progress.tried} onTry={id => updateProgress({
            ...progress, tried: [...new Set([...progress.tried, id])],
          })} />
        </div>
        <div hidden={section !== 'click-the-trap'}>
          <ClickTheTrap pre={pre.answers} post={post} resetAll={resetAll} />
        </div>
      </main>
      <footer className="wrap flex items-center justify-center gap-2 text-center">
        <ShieldCheck size={17} aria-hidden="true" />
        All practice stays in your browser. Practice links never open.
      </footer>
    </>
  )
}
