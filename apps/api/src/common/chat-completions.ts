import { randomUUID } from 'node:crypto'

export type ChatPart = { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }
export interface ChatMessage {
  role: 'system' | 'user'
  content: string | ChatPart[]
}

/** Ключ и содержимое запроса остаются на сервере. Никогда не включаем тело ошибки провайдера в исключение. */
export async function chatCompletion(
  ai: { apiKey: string; url: string; model: string },
  messages: ChatMessage[],
  options?: { json: boolean; session: string },
): Promise<string> {
  const res = await fetch(`${ai.url}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${ai.apiKey}`,
      ...(new URL(ai.url).hostname === 'opencode.ai'
        ? { 'User-Agent': 'LifeBalance/1.0', 'x-opencode-session': options?.session ?? randomUUID() }
        : {}),
    },
    body: JSON.stringify({
      model: ai.model,
      messages,
      temperature: options?.json ? 0.1 : 0.4,
      max_tokens: 1500,
      ...(options?.json ? { response_format: { type: 'json_object' } } : {}),
      ...(options?.json && ai.model.startsWith('deepseek') ? { thinking: { type: 'disabled' } } : {}),
    }),
    signal: AbortSignal.timeout(90_000),
    redirect: 'error',
  })
  if (!res.ok) throw new Error(`AI provider responded ${res.status}`)
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] }
  return data.choices?.[0]?.message?.content?.trim() ?? ''
}
