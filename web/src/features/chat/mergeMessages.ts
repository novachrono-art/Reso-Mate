export interface ChatMessage {
  id: string
  created_at: string
}

export function mergeMessages(
  history: ChatMessage[],
  live: ChatMessage[],
): ChatMessage[] {
  const byId = new Map<string, ChatMessage>()
  for (const message of [...history, ...live]) byId.set(message.id, message)
  return Array.from(byId.values()).sort(
    (left, right) => left.created_at.localeCompare(right.created_at),
  )
}
