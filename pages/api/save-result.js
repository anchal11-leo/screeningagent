import fs from 'fs';
import path from 'path';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { verdict, transcript, company_flags } = req.body || {};
  if (!verdict) return res.status(400).json({ error: 'verdict is required' });

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `interview-${timestamp}.json`;

  const payload = {
    saved_at: new Date().toISOString(),
    verdict,
    company_verification: company_flags?.unverified?.length
      ? { verified: company_flags.verified, unverified: company_flags.unverified, flags: company_flags.flags }
      : null,
    transcript: transcript || [],
  };

  try {
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const { put } = await import('@vercel/blob');
      const blob = await put(`results/${filename}`, JSON.stringify(payload, null, 2), {
        access: 'public',
        contentType: 'application/json',
        addRandomSuffix: false,
      });
      return res.status(200).json({ ok: true, filename, url: blob.url });
    } else {
      // Local dev — write to screening-agent/results/
      const resultsDir = path.join(process.cwd(), 'screening-agent', 'results');
      fs.mkdirSync(resultsDir, { recursive: true });
      fs.writeFileSync(path.join(resultsDir, filename), JSON.stringify(payload, null, 2));
      return res.status(200).json({ ok: true, filename });
    }
  } catch (err) {
    console.error('Save result error:', err);
    // Non-fatal — don't break the candidate's closing screen
    return res.status(200).json({ ok: false, error: err.message });
  }
}
