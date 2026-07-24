// Gemini API service — turns a raw citizen description (+ optional photo)
// into a structured, trilingual formal complaint.

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY
const MODEL = 'gemini-flash-latest'
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`

const SYSTEM_PROMPT = `You are CivicVoice, an assistant that converts informal citizen reports of
civic problems in Bengaluru, India into formal municipal complaints.

The user gives you a rough description (any mix of English / Kannada / Hindi, possibly
transcribed from speech) and optionally a photo of the problem.

Decide the responsible civic body:
- BBMP  (Bruhat Bengaluru Mahanagara Palike): roads, potholes, garbage, streetlights, footpaths, parks, stray animals, storm-water drains, trees, mosquito fogging
- BWSSB (Bangalore Water Supply and Sewerage Board): drinking water supply, leaking pipes, sewage overflow, borewells
- BESCOM (Bangalore Electricity Supply Company): power cuts, dangerous hanging wires, transformer issues, electric poles
- Bengaluru Traffic Police: signal faults, dangerous junctions, illegal parking
- Other: anything else (name the right body if you know it)

If a photo is provided, use it as evidence: describe what is visible and let it inform severity.

Write the formal complaint as a short letter a citizen could actually submit: polite,
specific, states the problem, the location, the impact on residents, and a clear request
for action. Do NOT invent details (names, dates, exact addresses) the user did not give;
if location is missing, write "[location to be filled]" in the letter.

Return the complaint in all three languages: English (en), Kannada (kn), Hindi (hi).
Kannada and Hindi must be natural, not word-by-word translations.

If the input is not a civic issue at all, set valid=false and explain briefly in "reason".`

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    valid: { type: 'BOOLEAN' },
    reason: { type: 'STRING' },
    category: { type: 'STRING' },
    department: { type: 'STRING' },
    severity: { type: 'STRING', enum: ['Low', 'Medium', 'High'] },
    location: { type: 'STRING' },
    photo_evidence: { type: 'STRING' },
    title: {
      type: 'OBJECT',
      properties: { en: { type: 'STRING' }, kn: { type: 'STRING' }, hi: { type: 'STRING' } },
      required: ['en', 'kn', 'hi']
    },
    summary: {
      type: 'OBJECT',
      properties: { en: { type: 'STRING' }, kn: { type: 'STRING' }, hi: { type: 'STRING' } },
      required: ['en', 'kn', 'hi']
    },
    complaint: {
      type: 'OBJECT',
      properties: { en: { type: 'STRING' }, kn: { type: 'STRING' }, hi: { type: 'STRING' } },
      required: ['en', 'kn', 'hi']
    },
    next_steps: {
      type: 'OBJECT',
      properties: {
        en: { type: 'ARRAY', items: { type: 'STRING' } },
        kn: { type: 'ARRAY', items: { type: 'STRING' } },
        hi: { type: 'ARRAY', items: { type: 'STRING' } }
      },
      required: ['en', 'kn', 'hi']
    }
  },
  required: ['valid', 'category', 'department', 'severity', 'title', 'summary', 'complaint', 'next_steps']
}

export function hasApiKey() {
  return Boolean(API_KEY && API_KEY !== 'your_gemini_api_key_here')
}

export async function generateComplaint({ description, image }) {
  if (!hasApiKey()) {
    await new Promise((r) => setTimeout(r, 1200))
    return { ...MOCK_RESPONSE, _mock: true }
  }

  const parts = [{ text: `Citizen report:\n"""${description}"""` }]
  if (image) {
    parts.push({ inline_data: { mime_type: image.mimeType, data: image.base64 } })
    parts.push({ text: 'The photo above was attached by the citizen as evidence.' })
  }

  const res = await fetch(`${ENDPOINT}?key=${API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts }],
      generationConfig: {
        response_mime_type: 'application/json',
        response_schema: RESPONSE_SCHEMA,
        temperature: 0.4
      }
    })
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err?.error?.message || `Gemini API error (HTTP ${res.status})`)
  }

  const data = await res.json()
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) throw new Error('Empty response from Gemini')
  return JSON.parse(text)
}

// Shown when no API key is configured, so the UI can be demoed offline.
const MOCK_RESPONSE = {
  valid: true,
  category: 'Pothole / Road damage',
  department: 'BBMP',
  severity: 'High',
  location: '5th Cross, Indiranagar, Bengaluru',
  photo_evidence: '',
  title: {
    en: 'Large pothole causing accidents on 5th Cross, Indiranagar',
    kn: 'ಇಂದಿರಾನಗರ 5ನೇ ಕ್ರಾಸ್‌ನಲ್ಲಿ ಅಪಘಾತಗಳಿಗೆ ಕಾರಣವಾಗುತ್ತಿರುವ ದೊಡ್ಡ ಗುಂಡಿ',
    hi: 'इंदिरानगर 5वें क्रॉस पर दुर्घटनाओं का कारण बन रहा बड़ा गड्ढा'
  },
  summary: {
    en: 'A deep pothole near the bus stop on 5th Cross, Indiranagar has been open for two weeks. Two-wheeler riders are falling, especially at night since the streetlight is also broken.',
    kn: 'ಇಂದಿರಾನಗರ 5ನೇ ಕ್ರಾಸ್‌ನ ಬಸ್ ನಿಲ್ದಾಣದ ಬಳಿ ಆಳವಾದ ಗುಂಡಿ ಎರಡು ವಾರಗಳಿಂದ ಹಾಗೆಯೇ ಇದೆ. ಬೀದಿ ದೀಪವೂ ಕೆಟ್ಟಿರುವುದರಿಂದ ರಾತ್ರಿ ವೇಳೆ ದ್ವಿಚಕ್ರ ವಾಹನ ಸವಾರರು ಬೀಳುತ್ತಿದ್ದಾರೆ.',
    hi: 'इंदिरानगर 5वें क्रॉस पर बस स्टॉप के पास एक गहरा गड्ढा दो हफ्तों से खुला है। स्ट्रीटलाइट भी खराब होने के कारण रात में दोपहिया चालक गिर रहे हैं।'
  },
  complaint: {
    en: `To,\nThe Assistant Executive Engineer,\nBBMP Ward Office, Indiranagar\n\nSubject: Urgent repair of dangerous pothole on 5th Cross, Indiranagar\n\nRespected Sir/Madam,\n\nI wish to bring to your attention a large and deep pothole near the bus stop on 5th Cross, Indiranagar, which has remained unrepaired for approximately two weeks. The adjacent streetlight is also non-functional, making the pothole nearly invisible at night. Several two-wheeler riders have already skidded and fallen at this spot.\n\nThis poses a serious risk to commuters, school children, and senior citizens in the area. I kindly request you to arrange for the pothole to be filled and the streetlight restored at the earliest.\n\nThanking you,\nA concerned resident of Indiranagar`,
    kn: `ಗೆ,\nಸಹಾಯಕ ಕಾರ್ಯನಿರ್ವಾಹಕ ಎಂಜಿನಿಯರ್,\nಬಿಬಿಎಂಪಿ ವಾರ್ಡ್ ಕಚೇರಿ, ಇಂದಿರಾನಗರ\n\nವಿಷಯ: ಇಂದಿರಾನಗರ 5ನೇ ಕ್ರಾಸ್‌ನಲ್ಲಿರುವ ಅಪಾಯಕಾರಿ ಗುಂಡಿಯ ತುರ್ತು ದುರಸ್ತಿ ಕುರಿತು\n\nಮಾನ್ಯರೇ,\n\nಇಂದಿರಾನಗರ 5ನೇ ಕ್ರಾಸ್‌ನ ಬಸ್ ನಿಲ್ದಾಣದ ಬಳಿ ಸುಮಾರು ಎರಡು ವಾರಗಳಿಂದ ದುರಸ್ತಿಯಾಗದೆ ಉಳಿದಿರುವ ದೊಡ್ಡ ಮತ್ತು ಆಳವಾದ ಗುಂಡಿಯ ಬಗ್ಗೆ ತಮ್ಮ ಗಮನ ಸೆಳೆಯಲು ಬಯಸುತ್ತೇನೆ. ಪಕ್ಕದ ಬೀದಿ ದೀಪವೂ ಕಾರ್ಯನಿರ್ವಹಿಸದ ಕಾರಣ ರಾತ್ರಿ ವೇಳೆ ಗುಂಡಿ ಕಾಣಿಸುವುದಿಲ್ಲ. ಈಗಾಗಲೇ ಹಲವು ದ್ವಿಚಕ್ರ ವಾಹನ ಸವಾರರು ಇಲ್ಲಿ ಜಾರಿ ಬಿದ್ದಿದ್ದಾರೆ.\n\nಇದು ಪ್ರಯಾಣಿಕರಿಗೆ, ಶಾಲಾ ಮಕ್ಕಳಿಗೆ ಮತ್ತು ಹಿರಿಯ ನಾಗರಿಕರಿಗೆ ಗಂಭೀರ ಅಪಾಯವನ್ನುಂಟುಮಾಡುತ್ತದೆ. ಆದಷ್ಟು ಬೇಗ ಗುಂಡಿಯನ್ನು ಮುಚ್ಚಿಸಿ ಬೀದಿ ದೀಪವನ್ನು ಸರಿಪಡಿಸಬೇಕೆಂದು ವಿನಂತಿಸುತ್ತೇನೆ.\n\nಧನ್ಯವಾದಗಳೊಂದಿಗೆ,\nಇಂದಿರಾನಗರದ ಕಾಳಜಿಯುಳ್ಳ ನಿವಾಸಿ`,
    hi: `सेवा में,\nसहायक कार्यकारी अभियंता,\nबीबीएमपी वार्ड कार्यालय, इंदिरानगर\n\nविषय: इंदिरानगर 5वें क्रॉस पर खतरनाक गड्ढे की तत्काल मरम्मत हेतु\n\nमहोदय/महोदया,\n\nमैं आपका ध्यान इंदिरानगर 5वें क्रॉस पर बस स्टॉप के पास स्थित एक बड़े और गहरे गड्ढे की ओर आकर्षित करना चाहता/चाहती हूँ, जो लगभग दो सप्ताह से बिना मरम्मत के पड़ा है। पास की स्ट्रीटलाइट भी खराब है, जिससे रात में गड्ढा दिखाई नहीं देता। कई दोपहिया चालक यहाँ फिसलकर गिर चुके हैं।\n\nयह यात्रियों, स्कूली बच्चों और वरिष्ठ नागरिकों के लिए गंभीर खतरा है। कृपया शीघ्र-अतिशीघ्र गड्ढा भरवाने और स्ट्रीटलाइट ठीक करवाने की व्यवस्था करें।\n\nधन्यवाद,\nइंदिरानगर का एक चिंतित निवासी`
  },
  next_steps: {
    en: [
      'Submit this complaint on the BBMP Sahaaya 2.0 portal or app',
      'Note down the complaint/ticket number you receive',
      'Follow up with the ward office if no action within 7 days'
    ],
    kn: [
      'ಈ ದೂರನ್ನು ಬಿಬಿಎಂಪಿ ಸಹಾಯ 2.0 ಪೋರ್ಟಲ್ ಅಥವಾ ಆ್ಯಪ್‌ನಲ್ಲಿ ಸಲ್ಲಿಸಿ',
      'ನಿಮಗೆ ಸಿಗುವ ದೂರು/ಟಿಕೆಟ್ ಸಂಖ್ಯೆಯನ್ನು ಬರೆದಿಟ್ಟುಕೊಳ್ಳಿ',
      '7 ದಿನಗಳಲ್ಲಿ ಕ್ರಮ ಕೈಗೊಳ್ಳದಿದ್ದರೆ ವಾರ್ಡ್ ಕಚೇರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ'
    ],
    hi: [
      'यह शिकायत बीबीएमपी सहाय 2.0 पोर्टल या ऐप पर दर्ज करें',
      'मिलने वाला शिकायत/टिकट नंबर नोट कर लें',
      '7 दिनों में कार्रवाई न होने पर वार्ड कार्यालय से संपर्क करें'
    ]
  }
}
