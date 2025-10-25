// Serverless AI endpoint for Vercel
// Currently disabled - AI features under development
export default function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  res.status(501).json({
    error: 'Not Implemented',
    message: 'AI features are currently under development. Check back soon!'
  })
}
