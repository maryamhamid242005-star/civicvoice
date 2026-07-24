import { useState } from 'react'
import ComplaintForm from './components/ComplaintForm.jsx'
import ResultCard from './components/ResultCard.jsx'
import { generateComplaint, hasApiKey } from './api/gemini.js'

export default function App() {
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleGenerate(input) {
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const res = await generateComplaint(input)
      setResult(res)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="app">
      <header className="hero">
        <div className="hero-inner">
          <span className="logo">🏛️ CivicVoice</span>
          <h1>Speak your problem.<br />Get a formal complaint.</h1>
          <p>
            Describe a civic issue in plain English, ಕನ್ನಡ, or हिंदी — by typing, speaking,
            or attaching a photo. AI drafts a formal complaint to the right Bengaluru
            department, in all three languages, with audio readout.
          </p>
          {!hasApiKey() && (
            <p className="key-note">
              Running in demo mode (no API key). Add <code>VITE_GEMINI_API_KEY</code> to <code>.env</code> to go live.
            </p>
          )}
        </div>
      </header>

      <main className="content">
        <ComplaintForm onGenerate={handleGenerate} loading={loading} />

        {loading && (
          <div className="card loading-card">
            <div className="spinner" />
            <p>Analyzing your report and drafting the complaint…</p>
          </div>
        )}

        {error && (
          <div className="card error-card">
            <strong>Something went wrong:</strong> {error}
          </div>
        )}

        {result && !loading && <ResultCard result={result} />}
      </main>

      <footer className="footer">
        Built with React + Google Gemini · Voice via Web Speech API · A Gen-AI course project
      </footer>
    </div>
  )
}
