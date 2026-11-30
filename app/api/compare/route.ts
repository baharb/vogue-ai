import { NextRequest, NextResponse } from 'next/server'
import { HEADERS, guard, optionsResponse, cleanLang, cleanText, cleanProfile, profilePrompt, MAX_IMAGE_B64, geminiUrl, geminiHeaders } from '../../../lib/guard'
import { extractJSON } from '../../../lib/json'

// ─── WHICH ONE? ───────────────────────────────────────────────────────────────
// Two outfit photos → which one to wear for the occasion, with one reason and
// a quick fix for each. Images are only sent to Gemini for this call.

export async function OPTIONS() {
  return optionsResponse()
}

function str(v: unknown, max = 200): string {
  return typeof v === 'string' ? v.slice(0, max).trim() : ''
}
function score(v: unknown) {
  const n = Number(v)
  return Number.isFinite(n) ? Math.max(1, Math.min(10, Math.round(n * 10) / 10)) : 7
}

export async function POST(request: NextRequest) {
  try {
    const blocked = await guard(request, 'compare')
    if (blocked) return blocked

    const body = await request.json()
    const a = body.imageA, b = body.imageB
    const occasion = cleanText(body.occasion, 40)
    const gender = cleanText(body.gender, 20)
    const langInstruction = cleanLang(body.langInstruction)
    const profile = cleanProfile(body.profile)

    if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) {
      return NextResponse.json({ error: 'Two images are needed' }, { status: 400, headers: HEADERS })
    }
    if (a.length > MAX_IMAGE_B64 / 2 || b.length > MAX_IMAGE_B64 / 2) {
      return NextResponse.json({ error: 'Image is too large' }, { status: 413, headers: HEADERS })
    }

    const prompt = `You are Trenxia, a warm, decisive personal stylist. The first image is outfit A, the second is outfit B. The user can't decide which to wear.
Occasion: ${occasion || 'everyday'}. Wardrobe: ${gender || 'any'}.
${profilePrompt(profile)}
Pick ONE winner. Be kind and specific; never comment on weight or size.
If an image has no outfit, still pick the other and say why in "reason".
${langInstruction ? `Language for all text: ${langInstruction}` : 'Write in English.'} Keep "winner" as exactly "A" or "B".

Return ONLY a raw JSON object. No markdown. All strings on one line.
{
  "winner": "A",
  "reason": "one or two sentences on why it wins for this occasion",
  "scoreA": 8.4,
  "scoreB": 7.1,
  "tipA": "one quick fix to make A even better",
  "tipB": "one quick fix for B"
}`

    const res = await fetch(geminiUrl(), {
      method: 'POST',
      headers: geminiHeaders(),
      body: JSON.stringify({
        contents: [{ parts: [
          { inline_data: { mime_type: 'image/jpeg', data: a } },
          { inline_data: { mime_type: 'image/jpeg', data: b } },
          { text: prompt },
        ] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 700, thinkingConfig: { thinkingBudget: 0 } },
      }),
    })
    if (!res.ok) {
      console.error('Gemini compare error:', res.status, (await res.text()).slice(0, 400))
      return NextResponse.json({ error: '__errServer' }, { status: res.status === 429 ? 429 : 500, headers: HEADERS })
    }
    const data = await res.json()
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || ''
    let r: Record<string, any>
    try { r = extractJSON(text) as Record<string, any> } catch {
      console.error('Compare JSON parse failed:', text.slice(0, 400))
      return NextResponse.json({ error: 'Could not read AI response' }, { status: 500, headers: HEADERS })
    }
    const result = {
      winner: str(r.winner, 2).toUpperCase() === 'B' ? 'B' : 'A',
      reason: str(r.reason, 300),
      scoreA: score(r.scoreA),
      scoreB: score(r.scoreB),
      tipA: str(r.tipA, 200),
      tipB: str(r.tipB, 200),
    }
    return NextResponse.json({ result }, { headers: HEADERS })
  } catch (error) {
    console.error('Compare error:', error)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500, headers: HEADERS })
  }
}
