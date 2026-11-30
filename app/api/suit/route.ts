import { NextRequest, NextResponse } from 'next/server'
import { HEADERS, guard, optionsResponse, cleanLang, cleanText, cleanProfile, profilePrompt, MAX_IMAGE_B64, geminiUrl, geminiHeaders } from '../../../lib/guard'
import { extractJSON } from '../../../lib/json'

// ─── DOES IT SUIT ME? ─────────────────────────────────────────────────────────
// The user screenshots a product from any store. We judge it against THEIR
// saved colour season, body shape and style (from the body & colour scan and
// setup), say yes / maybe / skip with reasons, and suggest a better version to
// search for when it isn't right. The image is only sent to Gemini for this call.

export async function OPTIONS() {
  return optionsResponse()
}

const VERDICTS = ['yes', 'maybe', 'no']
const MATCH = ['great', 'good', 'poor', 'unknown']

function str(v: unknown, max = 200): string {
  return typeof v === 'string' ? v.slice(0, max).trim() : ''
}
function oneOf(v: unknown, allowed: string[], fallback: string) {
  const s = str(v, 20).toLowerCase()
  return allowed.includes(s) ? s : fallback
}
function part(v: any) {
  return { match: oneOf(v?.match, MATCH, 'unknown'), note: str(v?.note, 220) }
}

export async function POST(request: NextRequest) {
  try {
    const blocked = await guard(request, 'suit')
    if (blocked) return blocked

    const body = await request.json()
    const imageBase64 = body.imageBase64
    const gender = cleanText(body.gender, 20)
    const vibe = cleanText(body.vibe, 30)
    const langInstruction = cleanLang(body.langInstruction)
    const profile = cleanProfile(body.profile)

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return NextResponse.json({ error: 'No image provided' }, { status: 400, headers: HEADERS })
    }
    if (imageBase64.length > MAX_IMAGE_B64) {
      return NextResponse.json({ error: 'Image is too large' }, { status: 413, headers: HEADERS })
    }

    const prompt = `You are Trenxia, a kind, honest personal stylist and colour analyst. The user is thinking about BUYING the clothing item or accessory in this image (often a screenshot from a shop). Tell them if it suits THEM.

About the user:
- Wardrobe: ${gender || 'any'}. Style vibe: ${vibe || 'not set'}.
${profile ? profilePrompt(profile) : '- No body & colour scan yet: judge colour and cut in general terms, and say a scan would make this more accurate.'}

Rules:
- If the image shows no clothing or accessory, return {"ok": false} and nothing else.
- Judge three things: colour (against their colour season/undertone if known), shape (against their body shape if known), style (against their vibe).
- Be body-positive: never mention weight or size, never suggest changing the body.
- verdict: "yes" = buy it, "maybe" = works with conditions, "no" = skip it.
- If verdict is not "yes", describe a better version in "better" and give an English shop search query for it.
- ${langInstruction ? `Language for all human-readable text except "query": ${langInstruction}` : 'Write all text in English.'} Keep verdict and match values in English exactly as listed.

Return ONLY a raw JSON object. No markdown. All strings on one line.
{
  "ok": true,
  "item": "what it is, 2-6 words",
  "verdict": "yes | maybe | no",
  "score": 8,
  "headline": "one short sentence verdict",
  "colour": {"match": "great | good | poor | unknown", "note": "one sentence"},
  "shape": {"match": "great | good | poor | unknown", "note": "one sentence"},
  "style": {"match": "great | good | poor | unknown", "note": "one sentence"},
  "wear_with": ["2-3 short pairing ideas"],
  "better": {"description": "the better version for them, one sentence (empty if verdict is yes)", "query": "English shop search query, 4-9 words (empty if yes)"}
}`

    const res = await fetch(geminiUrl(), {
      method: 'POST',
      headers: geminiHeaders(),
      body: JSON.stringify({
        contents: [{ parts: [{ inline_data: { mime_type: 'image/jpeg', data: imageBase64 } }, { text: prompt }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 1024, thinkingConfig: { thinkingBudget: 0 } },
      }),
    })
    if (!res.ok) {
      console.error('Gemini suit error:', res.status, (await res.text()).slice(0, 400))
      return NextResponse.json({ error: '__errServer' }, { status: res.status === 429 ? 429 : 500, headers: HEADERS })
    }
    const data = await res.json()
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || ''
    let r: Record<string, any>
    try { r = extractJSON(text) as Record<string, any> } catch {
      console.error('Suit JSON parse failed:', text.slice(0, 400))
      return NextResponse.json({ error: 'Could not read AI response' }, { status: 500, headers: HEADERS })
    }
    if (r.ok === false) return NextResponse.json({ result: { ok: false } }, { headers: HEADERS })

    const score = Math.max(1, Math.min(10, Math.round(Number(r.score) || 6)))
    const verdict = oneOf(r.verdict, VERDICTS, score >= 8 ? 'yes' : score >= 5 ? 'maybe' : 'no')
    const query = str(r.better?.query, 100).replace(/[^\p{L}\p{N}' -]/gu, ' ').replace(/\s+/g, ' ').trim()
    const result = {
      ok: true,
      item: str(r.item, 60),
      verdict,
      score,
      headline: str(r.headline, 200),
      colour: part(r.colour),
      shape: part(r.shape),
      style: part(r.style),
      wear_with: Array.isArray(r.wear_with) ? r.wear_with.map((x: unknown) => str(x, 60)).filter(Boolean).slice(0, 3) : [],
      better: verdict === 'yes' ? null : { description: str(r.better?.description, 220), query },
      used_profile: !!profile,
    }
    return NextResponse.json({ result }, { headers: HEADERS })
  } catch (error) {
    console.error('Suit error:', error)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500, headers: HEADERS })
  }
}
