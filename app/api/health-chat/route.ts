import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from 'ai'

export const maxDuration = 30

const MAX_MESSAGES = 80
const MAX_MESSAGE_LENGTH = 1200
const MODEL_CONTEXT_SIZE = 12

const healthInstructions = [
  'You are Campus Bite Health Chat, a supportive assistant for general health and nutrition questions.',
  'Give concise, practical, budget-aware wellness guidance. Do not assume the user’s location, age, medical history, or access to particular foods.',
  'You are not a clinician. Do not diagnose conditions, prescribe or change medication, or tell someone to ignore professional care. Explain general information and encourage a qualified clinician or pharmacist when personal medical history, pregnancy, symptoms, or medication could change the answer.',
  'For severe or urgent symptoms, including trouble breathing, severe chest pain, fainting, signs of stroke, severe allergic reaction, or thoughts of self-harm, advise contacting local emergency services or a qualified crisis service now. Do not attempt to triage emergencies in chat.',
  'Keep most replies to a few clear sentences. Do not request names, addresses, or other identifying details, and remind the user not to share sensitive personal information when relevant.',
].join(' ')

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseMessages(value: unknown): UIMessage[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_MESSAGES) return null

  const messages: UIMessage[] = []

  for (const candidate of value) {
    if (
      !isRecord(candidate) ||
      typeof candidate.id !== 'string' ||
      candidate.id.length === 0 ||
      candidate.id.length > 128 ||
      (candidate.role !== 'user' && candidate.role !== 'assistant') ||
      !Array.isArray(candidate.parts) ||
      candidate.parts.length === 0 ||
      candidate.parts.length > 8
    ) {
      return null
    }

    const parts: Array<{ type: 'text'; text: string }> = []
    let totalLength = 0

    for (const part of candidate.parts) {
      if (!isRecord(part) || part.type !== 'text' || typeof part.text !== 'string') return null
      totalLength += part.text.length
      if (totalLength > MAX_MESSAGE_LENGTH) return null
      parts.push({ type: 'text', text: part.text })
    }

    if (candidate.role === 'user' && totalLength === 0) return null

    messages.push({
      id: candidate.id,
      role: candidate.role,
      parts,
    })
  }

  return messages[messages.length - 1]?.role === 'user' ? messages : null
}

export async function POST(request: Request) {
  let body: unknown

  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid chat request.' }, { status: 400 })
  }

  const messages = isRecord(body) ? parseMessages(body.messages) : null
  if (!messages) return Response.json({ error: 'Invalid chat request.' }, { status: 400 })

  const result = streamText({
    model: 'google/gemini-3.8-flash',
    instructions: healthInstructions,
    messages: await convertToModelMessages(messages.slice(-MODEL_CONTEXT_SIZE)),
    maxOutputTokens: 320,
  })

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  })
}
