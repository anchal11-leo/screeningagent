import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

async function extractCompanies(resume) {
  const msg = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 256,
    messages: [{
      role: 'user',
      content: `List every company and organization name where this candidate has worked or studied. Return ONLY a JSON array of strings — company names only, no descriptions. If none, return [].\n\nResume:\n${resume.slice(0, 4000)}`,
    }],
  });
  const raw = msg.content[0].text.trim();
  const match = raw.match(/\[[\s\S]*?\]/);
  if (!match) return [];
  try { return JSON.parse(match[0]); } catch { return []; }
}

async function searchCompany(name) {
  const query = encodeURIComponent(`${name} company`);
  const res = await fetch(
    `https://api.search.brave.com/res/v1/web/search?q=${query}&count=3&search_lang=en`,
    {
      headers: {
        'Accept': 'application/json',
        'X-Subscription-Token': process.env.BRAVE_API_KEY,
      },
    }
  );
  if (!res.ok) return null; // inconclusive — don't flag
  const data = await res.json();
  return (data.web?.results || []).length > 0;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { resume } = req.body || {};
  if (!resume?.trim()) return res.status(400).json({ error: 'resume is required' });

  if (!process.env.BRAVE_API_KEY) {
    return res.status(200).json({ verified: [], unverified: [], flags: [], skipped: true });
  }

  try {
    const companies = await extractCompanies(resume);
    if (!companies.length) {
      return res.status(200).json({ verified: [], unverified: [], flags: [] });
    }

    const checks = await Promise.all(
      companies.map(async (company) => ({ company, found: await searchCompany(company) }))
    );

    const verified   = checks.filter(c => c.found === true).map(c => c.company);
    const unverified = checks.filter(c => c.found === false).map(c => c.company);
    // found === null means the search call failed — omit from unverified, don't penalise the candidate

    const flags = unverified.map(c =>
      `"${c}" listed on resume returned no web search results — could not be independently verified`
    );

    return res.status(200).json({ verified, unverified, flags });
  } catch (err) {
    console.error('Company verification error:', err);
    // Non-fatal: return empty so the interview still starts
    return res.status(200).json({ verified: [], unverified: [], flags: [], error: err.message });
  }
}
