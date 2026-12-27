// Vercel serverless function. Store OPENAI_API_KEY only in Vercel Environment Variables.
const WINDOW_MS = 60 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 20;
const buckets = globalThis.__tarjimliBuckets || (globalThis.__tarjimliBuckets = new Map());

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST 요청만 지원합니다.' });
  const ip = (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  const now = Date.now();
  let bucket = buckets.get(ip);
  if (!bucket || now - bucket.start > WINDOW_MS) bucket = { start: now, count: 0 };
  bucket.count += 1; buckets.set(ip, bucket);
  if (bucket.count > MAX_REQUESTS_PER_WINDOW) return res.status(429).json({ error: '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.' });

  const { text, audience, tone } = req.body || {};
  if (typeof text !== 'string' || !text.trim()) return res.status(400).json({ error: '번역할 문장을 입력해 주세요.' });
  if (text.length > 1200) return res.status(400).json({ error: '문장은 1,200자 이하로 입력해 주세요.' });
  const audienceMap = {
    male: 'Address ONE male listener. Use masculine singular second-person forms wherever Jordanian Arabic grammar requires them.',
    female: 'Address ONE female listener. Use feminine singular second-person forms wherever Jordanian Arabic grammar requires them.',
    group: 'Address a group of TWO OR MORE listeners. Use plural second-person forms wherever Jordanian Arabic grammar requires them.'
  };
  const toneMap = {
    casual: 'Use relaxed, friendly, natural everyday Jordanian colloquial speech. Avoid stiff or overly formal wording.',
    polite: 'Use polite and respectful Jordanian colloquial speech. Keep it natural and conversational, not Modern Standard Arabic unless a formal fixed expression is necessary.'
  };
  if (!audienceMap[audience]) return res.status(400).json({ error: '듣는 사람 대상을 선택해 주세요.' });
  if (!toneMap[tone]) return res.status(400).json({ error: '말투를 선택해 주세요.' });
  if (!process.env.OPENAI_API_KEY) return res.status(500).json({ error: '서버에 번역 API가 아직 설정되지 않았습니다.' });

  const prompt = `Translate the user's Korean or English text into natural, idiomatic colloquial Jordanian Arabic (Ammani/Jordanian dialect), NOT Modern Standard Arabic. Preserve meaning, intent, and emotional tone; do not add facts. RECIPIENT: ${audienceMap[audience]} TONE: ${toneMap[tone]} Important: apply recipient gender/number consistently to direct address, verbs, pronouns, and adjectives where grammatically relevant. If the source sentence does not directly address the listener, do not force unnecessary gendered wording. Return JSON only with keys: arabic (Arabic script), pronunciation (approximate Korean-script pronunciation), meaning (concise Korean meaning and nuance; mention the selected address form if useful). Text: ${text}`;
  try {
    const upstream = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify({
        model: 'gpt-4o-mini', temperature: 0.35, max_tokens: 500,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'You are a careful translator specializing in colloquial Jordanian Arabic. Follow the requested recipient gender/number and tone precisely. Return valid JSON only.' },
          { role: 'user', content: prompt }
        ]
      })
    });
    const payload = await upstream.json();
    if (!upstream.ok) {
      console.error('OpenAI API error', upstream.status, payload?.error?.type || '');
      return res.status(502).json({ error: '번역 서비스에 일시적인 문제가 있습니다. 잠시 후 다시 시도해 주세요.' });
    }
    const result = JSON.parse(payload.choices?.[0]?.message?.content || '{}');
    if (!result.arabic) return res.status(502).json({ error: '번역 결과를 만들지 못했습니다. 다시 시도해 주세요.' });
    return res.status(200).json({
      arabic: String(result.arabic).slice(0, 3000),
      pronunciation: String(result.pronunciation || '').slice(0, 1000),
      meaning: String(result.meaning || '').slice(0, 1500)
    });
  } catch (err) {
    console.error('Translation function error', err.message);
    return res.status(500).json({ error: '서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.' });
  }
};