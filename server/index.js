import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { createClient } from '@supabase/supabase-js'
import Anthropic from '@anthropic-ai/sdk'

// Load environment variables
dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

// Middleware
app.use(cors())
app.use(express.json())

// Initialize Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
)

// Initialize Claude client
const anthropic = new Anthropic({
  apiKey: process.env.CLAUDE_API_KEY,
})

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// AI chat endpoint (disabled - coming soon)
app.post('/api/ai', async (req, res) => {
  res.status(501).json({
    error: 'Not Implemented',
    message: 'AI features are currently under development. Check back soon!'
  })
})

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Habit Code server running on http://localhost:${PORT}`)
  console.log(`📊 Using dev user ID: ${process.env.DEV_USER_ID}`)
})
