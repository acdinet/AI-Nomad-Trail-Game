const professions = ['AI Prompt Engineer', 'Content Creator', 'DevOps Consultant'];
const stops = require('../route');
// Fraction of stops featuring a classic trail-game nod; adjust as desired.
const OREGON_REFERENCE_CHANCE = 0.01;
function classicTrailEvent(location) {
  return {
    scenario_text: `At ${location}, a questionable lunch has you checking symptoms online. The first result says dysentery. Your ancestors would be impressed by the Wi-Fi.`,
    options: [
      { text: 'Visit a local clinic', outcome: 'A professional recommends rest and reminds you not to diagnose yourself from a search result.', cash: -120, laptop: 0, mental: 5 },
      { text: 'Rest and drink water', outcome: 'You take a sensible break, though your inbox continues its historic westward expansion.', cash: -30, laptop: 0, mental: 8 },
      { text: 'Work through the afternoon', outcome: 'You meet your deadline, but your stomach files a strongly worded complaint.', cash: 100, laptop: -2, mental: -12 }
    ]
  };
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
  const stopIndex = req.body?.stop_index;
  if (!Number.isInteger(stopIndex) || stopIndex < 0 || stopIndex >= stops.length) return res.status(400).json({ error: 'Invalid stop.' });
  const stop = stops[stopIndex];
  if (Math.random() < OREGON_REFERENCE_CHANCE) return res.status(200).json({ ...classicTrailEvent(stop.name), location: stop.name });
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  if (!/^[a-zA-Z0-9._-]+$/.test(model)) return res.status(503).json({ error: 'Scenario service is not configured.' });
  const prompt = `Create a short, family-friendly road trip dilemma for a ${profession} working remotely. The player has stopped in ${stop.name}, about ${stop.miles} miles into a New York to San Francisco trip. Set the entire situation at this current stop and make it meaningfully connected to its real local setting, without inventing specific business names or claiming uncertain facts. Do not relocate the player to another city or state. Write with clever, observational humor and believable human stakes: wry and surprising, not random, childish, mean-spirited, or full of puns. Avoid stereotypes. Do not reference The Oregon Trail, dysentery, or other classic game catchphrases. Return a JSON object with scenario_text and exactly three options. Each option has text, outcome, cash, laptop, mental. cash is an integer from -300 to 300; laptop and mental are integers from -25 to 25. Give each option different meaningful tradeoffs. Keep text concise. Never use HTML.`;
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
    return res.status(200).json({ ...validateScenario(JSON.parse(raw)), location: stop.name });
  } catch (error) {
    console.error('Scenario generation failed:', error.message);
    return res.status(502).json({ error: 'Scenario generation is temporarily unavailable.' });
  }
};
module.exports.validateScenario = validateScenario;
