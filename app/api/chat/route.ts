import { auth } from '@clerk/nextjs/server'
import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
})

export async function POST(req: NextRequest) {
  // Verify user is authenticated
  const { userId } = auth()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { salesGuide, conversationHistory, latestReply } = await req.json()

    if (!salesGuide || !latestReply) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Build conversation string for the prompt
    const conversationText = conversationHistory
      .map((m: { role: string; content: string }) => m.content)
      .join('\n')

    const prompt = `Conversation so far:\n${conversationText}\n\nAnalyze only the salesperson's last reply. Return ONLY this JSON structure with no markdown, no explanation:\n{"scores":{"tone":0,"listening":0,"value_framing":0,"objection_handling":0,"closing":0},"log":"1-2 sentences about this exchange","tips":["specific tip 1","specific tip 2","specific tip 3"]}`

    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 900,
      // System blocks: short instruction + cached sales guide
      system: [
        {
          type: 'text',
          text: 'You are an expert sales coach. Analyze the salesperson\'s last response and return ONLY a valid JSON object, no markdown, no explanation.',
        },
        {
          type: 'text',
          text: `SALES COACHING GUIDE:\n${salesGuide}`,
          // This block gets cached — only paid for once per session
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: [{ role: 'user', content: prompt }],
    })

    const raw = response.content.find((b) => b.type === 'text')?.text ?? '{}'
    const clean = raw.replace(/```json|```/g, '').trim()
    const coaching = JSON.parse(clean)

    // Return coaching data + cache usage stats for transparency
    return NextResponse.json({
      coaching,
      usage: {
        cache_creation_tokens: response.usage.cache_creation_input_tokens ?? 0,
        cache_read_tokens: response.usage.cache_read_input_tokens ?? 0,
        input_tokens: response.usage.input_tokens,
        output_tokens: response.usage.output_tokens,
      },
    })
  } catch (error) {
    console.error('API route error:', error)
    return NextResponse.json({ error: 'Failed to get coaching feedback' }, { status: 500 })
  }
}
