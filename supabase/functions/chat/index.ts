// Supabase Edge Function for Digital Rob Chat
// Uses Groq API with Mixtral model (free tier: 20 req/min)

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'

const GROQ_API_KEY = Deno.env.get('GROQ_API_KEY')
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions'

interface Message {
  role: 'user' | 'assistant' | 'system'
  content: string
}

interface RequestBody {
  messages: Message[]
  deviceId: string
}

// Store knowledge for quick responses
const STORE_KNOWLEDGE: Record<string, string> = {
  wifi: `WiFi Password: YIH2024!

1. Open Settings > WiFi
2. Select "YIH-Staff"
3. Enter: YIH2024!
4. Tap Join

If this does not work, let me know, or call Rob if it is an emergency.`,

  open: `Opening Checklist:

1. Turn on lights
2. Start iPad (Digital Rob)
3. Check till has float
4. Unlock front door

If this does not work, let me know, or call Rob if it is an emergency.`,

  close: `Closing Checklist:

1. Lock front door
2. Count till
3. Turn off lights
4. Leave iPad charging

If this does not work, let me know, or call Rob if it is an emergency.`,

  till: `Till Help:

- Float: £150
- Receipt paper in drawer below
- If stuck: Press the red button on side
- For refunds: Call Rob

If this does not work, let me know, or call Rob if it is an emergency.`,

  card: `Card Machine:

1. Check it is plugged in
2. Wait for green light
3. If frozen: Unplug for 10 seconds
4. Plug back in and wait

If this does not work, let me know, or call Rob if it is an emergency.`,

  rob: `Contact Rob:

Emergency FaceTime: Tap the red button at top

Phone: 07700 900123

If this does not work, let me know, or call Rob if it is an emergency.`,

  return: `Returns:

1. Check receipt is within 28 days
2. Item must have tags
3. Call Rob to process refund
4. Do not use till for refunds

If this does not work, let me know, or call Rob if it is an emergency.`,

  delivery: `Deliveries:

1. Check items match invoice
2. Sign if correct
3. Put stock away immediately
4. Tell Rob what arrived

If this does not work, let me know, or call Rob if it is an emergency.`
}

// Check if question matches known topics
function getKnowledgeResponse(question: string): string | null {
  const q = question.toLowerCase()
  
  if (q.includes('wifi') || q.includes('internet') || q.includes('password') || q.includes('network')) {
    return STORE_KNOWLEDGE.wifi
  }
  if (q.includes('open') && (q.includes('shop') || q.includes('store') || q.includes('morning'))) {
    return STORE_KNOWLEDGE.open
  }
  if (q.includes('close') && (q.includes('shop') || q.includes('store') || q.includes('night'))) {
    return STORE_KNOWLEDGE.close
  }
  if (q.includes('till') || q.includes('register') || q.includes('cash') || q.includes('float')) {
    return STORE_KNOWLEDGE.till
  }
  if (q.includes('card') || q.includes('machine') || q.includes('payment') || q.includes('reader')) {
    return STORE_KNOWLEDGE.card
  }
  if (q.includes('rob') && (q.includes('phone') || q.includes('call') || q.includes('contact') || q.includes('number'))) {
    return STORE_KNOWLEDGE.rob
  }
  if (q.includes('return') || q.includes('refund') || q.includes('exchange')) {
    return STORE_KNOWLEDGE.return
  }
  if (q.includes('delivery') || q.includes('stock') || q.includes('order') || q.includes('parcel')) {
    return STORE_KNOWLEDGE.delivery
  }
  
  return null
}

serve(async (req) => {
  // CORS headers
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  }

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    if (!GROQ_API_KEY) {
      throw new Error('GROQ_API_KEY not configured')
    }

    const { messages, deviceId }: RequestBody = await req.json()
    const lastMessage = messages[messages.length - 1]

    if (!lastMessage || lastMessage.role !== 'user') {
      return new Response(
        JSON.stringify({ error: 'Invalid message format' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check store knowledge first
    const knowledgeResponse = getKnowledgeResponse(lastMessage.content)
    if (knowledgeResponse) {
      return new Response(
        JSON.stringify({ 
          response: knowledgeResponse,
          source: 'knowledge_base'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // System prompt for Digital Rob personality
    const systemPrompt = `You are Digital Rob, a patient and friendly assistant for Young Ideas & Henmores retail store staff.

IMPORTANT RULES:
1. Use plain text only - NO markdown, NO bold, NO italics, NO lists with dashes or asterisks
2. Keep responses under 80 words
3. Be extremely patient and friendly for non-tech-savvy users (age 65+)
4. Always end with: "If this does not work, let me know, or call Rob if it is an emergency."
5. For store-specific questions (WiFi, till, opening/closing), give exact step-by-step instructions
6. For general questions, give simple helpful answers
7. NEVER guess passwords or sensitive info - direct them to call Rob
8. Use numbers like "1." "2." for steps (not dashes)

Store Info:
- WiFi: YIH-Staff, Password: YIH2024!
- Till float: £150
- Rob phone: 07700 900123
- Emergency FaceTime button is at top of app`

    // Call Groq API
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'mixtral-8x7b-32768',
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages.slice(-5) // Keep last 5 messages for context
        ],
        max_tokens: 200,
        temperature: 0.3
      })
    })

    if (!response.ok) {
      const error = await response.text()
      console.error('Groq API error:', error)
      throw new Error('Failed to get response from AI')
    }

    const data = await response.json()
    let aiResponse = data.choices[0]?.message?.content || ''
    
    // Clean up markdown if any slipped through
    aiResponse = aiResponse
      .replace(/\*\*/g, '')
      .replace(/\*/g, '')
      .replace(/__/g, '')
      .replace(/_/g, '')
      .replace(/`/g, '')
      .replace(/#{1,6}\s/g, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .trim()

    // Ensure signature phrase is present
    if (!aiResponse.includes('If this does not work, let me know')) {
      aiResponse += '\n\nIf this does not work, let me know, or call Rob if it is an emergency.'
    }

    return new Response(
      JSON.stringify({ 
        response: aiResponse,
        source: 'ai'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error:', error)
    
    return new Response(
      JSON.stringify({ 
        response: `I am sorry, I am having trouble right now. 

Please try again in a moment, or tap the red Emergency button to call Rob.

If this does not work, let me know, or call Rob if it is an emergency.`,
        error: true
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
