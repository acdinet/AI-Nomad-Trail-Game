const professions = ['AI Prompt Engineer', 'Content Creator', 'DevOps Consultant'];

function validateScenario(data) {
  if (!data || typeof data.scenario_text !== 'string' || !data.scenario_text.trim() || data.scenario_text.length > 500 || !Array.isArray(data.options) || data.options.length !== 3) throw new Error('Invalid scenario');
  const options = data.options.map(option => {
    if (!option || typeof option.text !== 'string' || !option.text.trim() || option.text.length > 160 || typeof option.outcome !== 'string' || !option.outcome.trim() || option.outcome.length > 300) throw new Error('Invalid option');
    for (const key of ['cash', 'laptop', 'mental']) if (!Number.isInteger(option[key]) || Math.abs(option[key]) > (key === 'cash' ? 300 : 25)) throw new Error('Invalid effect');
    return { text: option.text, outcome: option.outcome, cash: option.cash, laptop: option.laptop, mental: option.mental };
  });
  return { scenario_text: data.scenario_text, options };
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Method not allowed' }); }
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'Scenario service is not configured.' });
  const profession = professions.includes(req.body?.player_profession) ? req.body.player_profession : professions[0];
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  if (!/^[a-zA-Z0-9._-]+$/.test(model)) return res.status(503).json({ error: 'Scenario service is not configured.' });
  const prompt = `Create a short, family-friendly Oregon Trail-style road trip dilemma for a ${profession} travelling across the US while working remotely. Return a JSON object with scenario_text and exactly three options. Each option has text, outcome, cash, laptop, mental. cash is an integer from -300 to 300; laptop and mental are integers from -25 to 25. Give each option different meaningful tradeoffs. Keep text concise. Never use HTML.`;
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json' } }),
      signal: AbortSignal.timeout(35000)
    });
    if (!response.ok) throw new Error(`Provider status ${response.status}`);
    const payload = await response.json();
    const raw = payload.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('');
    return res.status(200).json(validateScenario(JSON.parse(raw)));
  } catch (error) {
    console.error('Scenario generation failed:', error.message);
    return res.status(502).json({ error: 'Scenario generation is temporarily unavailable.' });
  }
};
module.exports.validateScenario = validateScenario;
