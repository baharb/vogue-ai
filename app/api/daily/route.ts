import { NextRequest, NextResponse } from 'next/server'
import { HEADERS, guard, optionsResponse, cleanLang, cleanText, cleanProfile, profilePrompt, geminiUrl, geminiHeaders } from '../../../lib/guard'
import { extractJSON } from '../../../lib/json'

// ─── TODAY'S LOOK ─────────────────────────────────────────────────────────────
// One outfit idea for today, for the Today screen: fits the weather, the
// user's wardrobe gender, style vibe, goal and (if scanned) body & colours.
// The app caches the answer for the day, so this runs about once per user/day.

export async function OPTIONS() {
  return optionsResponse()
}

function str(v: unknown, max = 200): string {
  return typeof v === 'string' ? v.slice(0, max).trim() : ''
}
function list(v: unknown, n = 5, max = 80): string[] {
  return Array.isArray(v) ? v.map(x => str(x, max)).filter(Boolean).slice(0, n) : []
}

export async function POST(request: NextRequest) {
  try {
    const blocked = await guard(request, 'daily')
    if (blocked) return blocked

    const body = await request.json().catch(() => ({}))
    const gender = cleanText(body.gender, 20)
    const vibe = cleanText(body.vibe, 30)
    const goal = cleanText(body.goal, 60)
    const weather = cleanText(body.weather, 80)   // e.g. "12°C, light rain, high 15°C"
    const langInstruction = cleanLang(body.langInstruction)
    const profile = cleanProfile(body.profile)

    if (!process.env.GEMINI_API_KEY) {
      console.error('GEMINI_API_KEY not set on server')
      return NextResponse.json({ error: 'Server error' }, { status: 500, headers: HEADERS })
    }

    const day = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' })
    const prompt = `You are Trenxia, a warm personal stylist. Suggest ONE easy, stylish outfit for today (${day}).
- Wardrobe: ${gender || 'any'}. Style vibe: ${vibe || 'any'}. Goal: ${goal || 'look good every day'}.
- Weather: ${weather || 'unknown — suggest something versatile with a layer'}.
- Use common pieces most people own or can easily find; no brand names.
${profilePrompt(profile)}
- ${langInstruction ? `Language for all text: ${langInstruction}` : 'Write in English.'}

Return ONLY a raw JSON object. No markdown. All strings on one line.
{
  "title": "3-6 word name of the look",
  "pieces": ["4-5 short items: top, bottom or dress, layer, shoes, one accessory"],
  "colors": ["#hex colour of each piece, same order as pieces"],
  "why": "one sentence: why it works for today's weather and their style",
  "tip": "one short styling trick"
}`

    const res = await fetch(geminiUrl(), {
      method: 'POST',
      headers: geminiHeaders(),
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.9, maxOutputTokens: 600, thinkingConfig: { thinkingBudget: 0 } },
      }),
    })
    if (!res.ok) {
      console.error('Gemini daily error:', res.status, (await res.text()).slice(0, 400))
      return NextResponse.json({ error: '__errServer' }, { status: res.status === 429 ? 429 : 500, headers: HEADERS })
    }
    const data = await res.json()
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || ''
    let r: Record<string, any>
    try { r = extractJSON(text) as Record<string, any> } catch {
      console.error('Daily JSON parse failed:', text.slice(0, 400))
      return NextResponse.json({ error: 'Could not read AI response' }, { status: 500, headers: HEADERS })
    }
    const colors = Array.isArray(r.colors) ? r.colors.map((x: unknown) => str(x, 7).toUpperCase()).filter((x: string) => /^#[0-9A-F]{6}$/.test(x)).slice(0, 5) : []
    const look = { title: str(r.title, 60), pieces: list(r.pieces), colors, why: str(r.why, 240), tip: str(r.tip, 200) }
    if (!look.title || look.pieces.length < 2) {
      return NextResponse.json({ error: 'Could not read AI response' }, { status: 500, headers: HEADERS })
    }
    return NextResponse.json({ look }, { headers: HEADERS })
  } catch (error) {
    console.error('Daily error:', error)
    return NextResponse.json({ error: 'Server error' }, { status: 500, headers: HEADERS })
  }
}
