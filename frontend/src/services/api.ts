
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'


export interface ChatResponse {
  conversation_id: string
  reply: string
  user_created_at: string
  assistant_created_at: string
  actions: string[]
  status: string
}


export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  created_at?: string
}

export interface Conversation {
  id: string
  created_at: string
  updated_at: string
  first_message: string | null
  message_count: number
}

export async function sendMessage(
  message: string,
  conversationId?: string
): Promise<ChatResponse> {
  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message,
      conversation_id: conversationId ?? null,
    }),
  })

  if (!response.ok) {
    throw new Error('Unable to send your message.')
  }

  return response.json()
}

export async function getConversations() {
  const response = await fetch(`${API_BASE_URL}/api/conversations`)

  if (!response.ok) {
    throw new Error('Unable to load conversations.')
  }

  return response.json() as Promise<{
    conversations: Conversation[]
    total: number
  }>
}

export async function getConversation(conversationId: string) {
  const response = await fetch(
    `${API_BASE_URL}/api/conversations/${conversationId}`
  )

  if (!response.ok) {
    throw new Error('Unable to load conversation history.')
  }

  return response.json() as Promise<{
    conversation_id: string
    messages: ChatMessage[]
  }>
}

export async function deleteConversation(conversationId: string) {
  const response = await fetch(
    `${API_BASE_URL}/api/conversations/${conversationId}`,
    { method: 'DELETE' }
  )

  if (!response.ok) {
    throw new Error('Unable to delete conversation.')
  }

  return response.json()
}
