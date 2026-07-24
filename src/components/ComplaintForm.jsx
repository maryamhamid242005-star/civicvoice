import { useRef, useState } from 'react'
import { SPEECH_LANGS, createRecognizer } from '../utils/speech.js'

const EXAMPLES = [
  'There is a huge pothole near the bus stop on 5th cross Indiranagar, two wheeler riders keep falling, streetlight also not working for 2 weeks',
  'Garbage not collected in our street in Koramangala 4th block for 5 days, dogs are tearing the bags, very bad smell',
  'Water leaking from a broken pipe on 80 feet road Rajajinagar since yesterday, road is flooded'
]

export default function ComplaintForm({ onGenerate, loading }) {
  const [text, setText] = useState('')
  const [image, setImage] = useState(null) // { base64, mimeType, previewUrl, name }
  const [listening, setListening] = useState(false)
  const [micLang, setMicLang] = useState('en-IN')
  const [micError, setMicError] = useState('')
  const recRef = useRef(null)
  const baseTextRef = useRef('')

  function toggleMic() {
    if (listening) {
      recRef.current?.stop()
      setListening(false)
      return
    }
    setMicError('')
    baseTextRef.current = text ? text.trim() + ' ' : ''
    const rec = createRecognizer(micLang, {
      onResult: (finalText, interim) => setText(baseTextRef.current + finalText + interim),
      onEnd: () => setListening(false),
      onError: (err) => {
        setMicError(err === 'not-allowed' ? 'Microphone permission denied' : `Mic error: ${err}`)
        setListening(false)
      }
    })
    if (!rec) {
      setMicError('Voice input is not supported in this browser (try Chrome/Edge)')
      return
    }
    recRef.current = rec
    rec.start()
    setListening(true)
  }

  function handlePhoto(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const base64 = reader.result.split(',')[1]
      setImage({ base64, mimeType: file.type, previewUrl: URL.createObjectURL(file), name: file.name })
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  function submit(e) {
    e.preventDefault()
    if (!text.trim() || loading) return
    recRef.current?.stop()
    onGenerate({ description: text.trim(), image })
  }

  return (
    <form className="card form-card" onSubmit={submit}>
      <label className="field-label" htmlFor="desc">
        Describe the problem <span className="hint">— any language, typed or spoken</span>
      </label>
      <textarea
        id="desc"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="e.g. Big pothole near the bus stop on 5th cross Indiranagar, bikes keep falling…"
        rows={5}
      />

      <div className="form-controls">
        <div className="mic-group">
          <select value={micLang} onChange={(e) => setMicLang(e.target.value)} disabled={listening} aria-label="Voice input language">
            {SPEECH_LANGS.map((l) => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>
          <button type="button" className={`btn ghost ${listening ? 'recording' : ''}`} onClick={toggleMic}>
            {listening ? '⏹ Stop listening' : '🎤 Speak'}
          </button>
        </div>

        <label className="btn ghost file-btn">
          📷 Add photo
          <input type="file" accept="image/*" onChange={handlePhoto} hidden />
        </label>
      </div>

      {micError && <p className="error-text">{micError}</p>}
      {listening && <p className="listening-text">Listening… speak now</p>}

      {image && (
        <div className="photo-preview">
          <img src={image.previewUrl} alt="Attached evidence" />
          <div>
            <p>{image.name}</p>
            <button type="button" className="link-btn" onClick={() => setImage(null)}>Remove</button>
          </div>
        </div>
      )}

      <button className="btn primary generate-btn" type="submit" disabled={!text.trim() || loading}>
        {loading ? 'Generating complaint…' : 'Generate formal complaint'}
      </button>

      <div className="examples">
        <span>Try an example:</span>
        {EXAMPLES.map((ex, i) => (
          <button key={i} type="button" className="chip" onClick={() => setText(ex)}>
            {['Pothole', 'Garbage', 'Water leak'][i]}
          </button>
        ))}
      </div>
    </form>
  )
}
