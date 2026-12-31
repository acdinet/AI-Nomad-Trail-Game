const professions = ['AI Prompt Engineer', 'Content Creator', 'DevOps Consultant'];
const regions = ['the Northeast', 'the Appalachian region', 'the Midwest', 'the Great Plains', 'the Rocky Mountain region', 'the Mountain West', 'Northern California'];
function regionForDistance(distance) {
  if (distance < 350) return regions[0];
  if (distance < 700) return regions[1];
  if (distance < 1200) return regions[2];
  if (distance < 1800) return regions[3];
  if (distance < 2300) return regions[4];
  if (distance < 2700) return regions[5];
  return regions[6];
}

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
  const distance = req.body?.distance;
  if (!Number.isInteger(distance) || distance < 0 || distance > 3000) return res.status(400).json({ error: 'Invalid travel distance.' });
  const region = regionForDistance(distance);
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  if (!/^[a-zA-Z0-9._-]+$/.test(model)) return res.status(503).json({ error: 'Scenario service is not configured.' });
  const prompt = `Create a short, family-friendly Oregon Trail-style road trip dilemma for a ${profession} travelling from New York to San Francisco while working remotely. The player has traveled ${distance} miles and is currently in ${region}; the scene must fit that stage of the journey. Do not name any city, state, landmark or region in the scenario, choices or outcomes; use generic surroundings such as a roadside cafe or rest stop. Return a JSON object with scenario_text and exactly three options. Each option has text, outcome, cash, laptop, mental. cash is an integer from -300 to 300; laptop and mental are integers from -25 to 25. Give each option different meaningful tradeoffs. Keep text concise. Never use HTML.`;
  try {
    const signal = AbortSignal.timeout(35000);
    const request = () => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json' } }), signal
    });
    let response = await request();
    if (response.status === 503) {
      await new Promise(resolve => setTimeout(resolve, 750));
      response = await request();
    }
    if (!response.ok) throw new Error(`Provider status ${response.status}`);
    const payload = await response.json();
    const raw = payload.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('');
    return res.status(200).json({ ...validateScenario(JSON.parse(raw)), region });
  } catch (error) {
    console.error('Scenario generation failed:', error.message);
    return res.status(502).json({ error: 'Scenario generation is temporarily unavailable.' });
  }
};
module.exports.validateScenario = validateScenario;
