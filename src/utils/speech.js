// Browser speech utilities: voice input (SpeechRecognition) and
// text-to-speech readout (speechSynthesis). No API key needed.

export const SPEECH_LANGS = [
  { code: 'en-IN', label: 'English' },
  { code: 'kn-IN', label: 'ಕನ್ನಡ' },
  { code: 'hi-IN', label: 'हिंदी' }
]

export function createRecognizer(lang, { onResult, onEnd, onError }) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!SR) return null
  const rec = new SR()
  rec.lang = lang
  rec.continuous = true
  rec.interimResults = true
  rec.onresult = (e) => {
    let finalText = ''
    let interim = ''
    for (const result of e.results) {
      if (result.isFinal) finalText += result[0].transcript + ' '
      else interim += result[0].transcript
    }
    onResult(finalText, interim)
  }
  rec.onend = onEnd
  rec.onerror = (e) => onError(e.error)
  return rec
}

export function speak(text, langCode, onDone) {
  window.speechSynthesis.cancel()
  const utt = new SpeechSynthesisUtterance(text)
  utt.lang = langCode
  const voices = window.speechSynthesis.getVoices()
  const match = voices.find((v) => v.lang.replace('_', '-').startsWith(langCode.slice(0, 2)))
  if (match) utt.voice = match
  utt.rate = 0.95
  utt.onend = onDone
  utt.onerror = onDone
  window.speechSynthesis.speak(utt)
}

export function stopSpeaking() {
  window.speechSynthesis.cancel()
}
