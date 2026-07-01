import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const EXTRACT_PROMPT = `You are a job requirements analyst. Extract must-have and good-to-have requirements from a job description.

Must-haves are non-negotiable: minimum experience years, core role functions explicitly required, hard skills or certifications stated as required.
Good-to-haves are preferred or advantageous but not essential.

Rules:
- Be specific and concrete. "3+ years B2B SaaS CSM experience with quota ownership" is better than "CSM experience".
- Each requirement must be independently verifiable from a resume or interview.
- Max 7 must-haves, max 5 good-to-haves.
- Do not invent requirements not in the JD.

Respond ONLY with valid JSON:
{
  "must_haves": ["...", "..."],
  "good_to_haves": ["...", "..."]
}`;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { jd } = req.body || {};
  if (!jd?.trim()) return res.status(400).json({ error: 'Job description is required' });

  try {
    const msg = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 512,
      system: EXTRACT_PROMPT,
      messages: [
        { role: 'user', content: `Extract must-haves and good-to-haves from this job description:\n\n${jd.trim()}` },
      ],
    });

    const raw = msg.content[0].text.trim();
    let result;
    try {
      result = JSON.parse(raw);
    } catch {
      const match = raw.match(/\{[\s\S]*\}/);
      result = match ? JSON.parse(match[0]) : { must_haves: [], good_to_haves: [] };
    }

    return res.status(200).json({
      must_haves: Array.isArray(result.must_haves) ? result.must_haves : [],
      good_to_haves: Array.isArray(result.good_to_haves) ? result.good_to_haves : [],
    });
  } catch (err) {
    console.error('Extract error:', err);
    return res.status(500).json({ error: err.message || 'Extraction failed' });
  }
}
