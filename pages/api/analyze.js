// Proxies to the deployed TalentScope app for first-cut screening.
// Called in the background after must-haves are extracted — result is for HR only, never shown to candidate.
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { jd, resume, must_haves, good_to_haves } = req.body || {};

  if (!jd?.trim()) return res.status(400).json({ error: 'Job description is required' });
  if (!resume?.trim()) return res.status(400).json({ error: 'Resume is required' });
  if (!Array.isArray(must_haves) || must_haves.length === 0) {
    return res.status(400).json({ error: 'Must-haves are required' });
  }

  try {
    const upstream = await fetch('https://talentscope-alpha.vercel.app/api/screen', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jd, resume, must_haves, good_to_haves: good_to_haves || [] }),
    });

    const data = await upstream.json();
    if (!upstream.ok) throw new Error(data.error || 'Upstream screening failed');

    return res.status(200).json(data);
  } catch (err) {
    console.error('Analyze proxy error:', err);
    return res.status(500).json({ error: err.message || 'Screening failed' });
  }
}
