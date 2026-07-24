import { useEffect, useState } from 'react'
import { speak, stopSpeaking } from '../utils/speech.js'

const LANGS = [
  { key: 'en', label: 'English', tts: 'en-IN' },
  { key: 'kn', label: 'ಕನ್ನಡ', tts: 'kn-IN' },
  { key: 'hi', label: 'हिंदी', tts: 'hi-IN' }
]

const DEPT_INFO = {
  BBMP: 'Bruhat Bengaluru Mahanagara Palike — civic body for roads, garbage, streetlights',
  BWSSB: 'Bangalore Water Supply and Sewerage Board',
  BESCOM: 'Bangalore Electricity Supply Company'
}

export default function ResultCard({ result }) {
  const [lang, setLang] = useState('en')
  const [speaking, setSpeaking] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => () => stopSpeaking(), [])
  useEffect(() => {
    setSpeaking(false)
    stopSpeaking()
  }, [lang, result])

  const active = LANGS.find((l) => l.key === lang)
  const letter = result.complaint?.[lang] || ''

  function toggleSpeak() {
    if (speaking) {
      stopSpeaking()
      setSpeaking(false)
    } else {
      setSpeaking(true)
      speak(`${result.title?.[lang] || ''}. ${letter}`, active.tts, () => setSpeaking(false))
    }
  }

  async function copyLetter() {
    await navigator.clipboard.writeText(letter)
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  function download() {
    const blob = new Blob([letter], { type: 'text/plain;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `complaint-${lang}.txt`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  if (result.valid === false) {
    return (
      <div className="card result-card">
        <h2>Hmm, that doesn't look like a civic issue</h2>
        <p>{result.reason || 'Please describe a problem like potholes, garbage, water, or electricity issues.'}</p>
      </div>
    )
  }

  return (
    <div className="card result-card" lang={lang === 'kn' ? 'kn' : lang === 'hi' ? 'hi' : 'en'}>
      {result._mock && (
        <div className="mock-banner">
          Demo mode — showing a sample response. Add your Gemini API key in <code>.env</code> for live generation.
        </div>
      )}

      <div className="badges">
        <span className="badge dept" title={DEPT_INFO[result.department] || ''}>{result.department}</span>
        <span className="badge">{result.category}</span>
        <span className={`badge severity-${(result.severity || '').toLowerCase()}`}>{result.severity} severity</span>
      </div>

      <h2 className="result-title">{result.title?.[lang]}</h2>
      {result.location && <p className="location">📍 {result.location}</p>}
      {result.photo_evidence && <p className="evidence">🖼️ Photo evidence: {result.photo_evidence}</p>}
      <p className="summary">{result.summary?.[lang]}</p>

      <div className="lang-tabs" role="tablist">
        {LANGS.map((l) => (
          <button
            key={l.key}
            role="tab"
            aria-selected={lang === l.key}
            className={`tab ${lang === l.key ? 'active' : ''}`}
            onClick={() => setLang(l.key)}
          >
            {l.label}
          </button>
        ))}
      </div>

      <pre className="letter">{letter}</pre>

      <div className="result-actions">
        <button className="btn ghost" onClick={toggleSpeak}>
          {speaking ? '⏹ Stop audio' : '🔊 Read aloud'}
        </button>
        <button className="btn ghost" onClick={copyLetter}>{copied ? '✓ Copied' : '📋 Copy'}</button>
        <button className="btn ghost" onClick={download}>⬇ Download .txt</button>
      </div>

      {result.next_steps?.[lang]?.length > 0 && (
        <div className="next-steps">
          <h3>Next steps</h3>
          <ol>
            {result.next_steps[lang].map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  )
}
