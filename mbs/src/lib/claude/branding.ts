import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export interface BrandBrief {
  name: string; industry: string; personality: string; description?: string
}
export interface BrandKit {
  tagline: string
  colors: { primary: string; secondary: string; accent: string }
  fonts: { heading: string; body: string }
  voice: string; logoSvg: string; brandValues: string[]
}

export async function generateBrandKit(brief: BrandBrief): Promise<BrandKit> {
  const msg = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 2048,
    system: `You are a professional Nigerian brand designer. Create brand identities for Nigerian SMEs.
Return ONLY valid JSON — no markdown, no explanation.`,
    messages: [{
      role: 'user',
      content: `Create a brand kit for:
Business: ${brief.name}
Industry: ${brief.industry}
Personality: ${brief.personality}
Description: ${brief.description ?? 'A growing Nigerian business'}

Return JSON: { "tagline": "", "colors": { "primary": "", "secondary": "", "accent": "" }, "fonts": { "heading": "", "body": "" }, "voice": "", "logoSvg": "", "brandValues": [] }`,
    }],
  })
  const text = msg.content[0].type === 'text' ? msg.content[0].text : '{}'
  return JSON.parse(text) as BrandKit
}

export async function streamComplianceAdvice(params: {
  businessName: string; complianceScore: number; overdueFilings: string[]; industry: string
}) {
  return client.messages.stream({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: `You are a Nigerian business compliance advisor with expertise in CAC, FIRS, PAYE, VAT, CIT, PENCOM, and NDPR regulations.`,
    messages: [{
      role: 'user',
      content: `Give 3 priority compliance actions for:
Business: ${params.businessName} | Industry: ${params.industry}
Score: ${params.complianceScore}/100 | Overdue: ${params.overdueFilings.join(', ') || 'None'}

Return JSON array: [{ "title": "", "description": "", "urgency": "high|medium|low", "estimatedAmount": 0, "deadline": "YYYY-MM-DD", "regulatoryBody": "" }]`,
    }],
  })
}
