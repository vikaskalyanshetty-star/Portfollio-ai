require('dotenv').config()
const { GoogleGenerativeAI } = require('@google/generative-ai')
const key = process.env.GEMINI_API_KEY
const genai = new GoogleGenerativeAI(key)

async function tryModel(name) {
  try {
    const m = genai.getGenerativeModel({ model: name })
    const r = await m.generateContent('Reply with just: {"ok":true}')
    console.log(`✅ ${name}:`, r.response.text().slice(0, 80))
    return true
  } catch(e) {
    const msg = e.message.slice(0, 120)
    console.log(`❌ ${name}: ${msg}`)
    return false
  }
}

;(async () => {
  for (const m of ['models/gemini-2.0-flash-lite', 'models/gemini-flash-lite-latest', 'models/gemini-2.5-flash', 'models/gemini-flash-latest']) {
    const ok = await tryModel(m)
    if (ok) { console.log('\nUse this model:', m); break }
    await new Promise(r => setTimeout(r, 3000))
  }
})()
