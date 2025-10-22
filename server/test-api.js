import Anthropic from '@anthropic-ai/sdk'
import dotenv from 'dotenv'

dotenv.config()

const anthropic = new Anthropic({
  apiKey: process.env.CLAUDE_API_KEY,
})

console.log('Testing Claude API...')
console.log('API Key:', process.env.CLAUDE_API_KEY?.slice(0, 20) + '...')

// Try different models
const modelsToTest = [
  'claude-3-opus-20240229',
  'claude-3-sonnet-20240229',
  'claude-3-haiku-20240307',
  'claude-3-5-sonnet-20240620',
  'claude-3-5-sonnet-20241022'
]

for (const model of modelsToTest) {
  console.log(`\nTrying model: ${model}`)
  try {
    const response = await anthropic.messages.create({
      model,
      max_tokens: 50,
      messages: [{
        role: 'user',
        content: 'Say hello'
      }]
    })
    console.log(`✅ SUCCESS with ${model}`)
    console.log('Response:', response.content[0].text)
    break // Stop after first success
  } catch (error) {
    console.log(`❌ FAILED: ${error.message}`)
  }
}
