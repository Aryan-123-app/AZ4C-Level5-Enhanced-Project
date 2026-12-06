
import { useCallback, useEffect, useState } from 'react'

import Sidebar from './components/layout/Sidebar'
import ChatWindow from './components/chat/ChatWindow'

import {
  sendMessage,
  getConversations,
  getConversation,
  deleteConversation,
} from './services/api'

import type {
  ChatMessage,
  Conversation,
} from './services/api'

function App() {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadConversations = useCallback(async () => {
    try {
      const data = await getConversations()
      setConversations(data.conversations)
    } catch (err) {
      console.error('Failed to load conversations:', err)
      setError('Unable to load conversation history.')
    }
  }, [])

  useEffect(() => {
    void loadConversations()
  }, [loadConversations])

  const handleNewChat = () => {
    setActiveConversationId(null)
    setMessages([])
    setError(null)
  }

  const handleSelectConversation = async (id: string) => {
    try {
      setLoading(true)
      setError(null)

      const data = await getConversation(id)

      setActiveConversationId(data.conversation_id)
      setMessages(data.messages)
    } catch (err) {
      console.error('Failed to open conversation:', err)
      setError('Unable to open this conversation.')
    } finally {
      setLoading(false)
    }
  }

  const handleSendMessage = async (message: string) => {
    if (loading) return

    const userMessage: ChatMessage = {
      role: 'user',
      content: message,
    }

    setMessages((previous) => [...previous, userMessage])
    setLoading(true)
    setError(null)

    try {
      const response = await sendMessage(
        message,
        activeConversationId ?? undefined
      )

      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: response.reply,
      }

      setActiveConversationId(response.conversation_id)
      setMessages((previous) => [...previous, assistantMessage])

      await loadConversations()
    } catch (err) {
      console.error('Failed to send message:', err)
      setError('Something went wrong. Please try again.')
      setMessages((previous) => previous.slice(0, -1))
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteConversation = async (id: string) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this conversation?'
    )

    if (!confirmed) return

    try {
      await deleteConversation(id)

      setConversations((previous) =>
        previous.filter((conversation) => conversation.id !== id)
      )

      if (activeConversationId === id) {
        handleNewChat()
      }
    } catch (err) {
      console.error('Failed to delete conversation:', err)
      setError('Unable to delete this conversation.')
    }
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#080b16]">
      <Sidebar
        conversations={conversations}
        activeConversationId={activeConversationId}
        onNewChat={handleNewChat}
        onSelectConversation={handleSelectConversation}
        onDeleteConversation={handleDeleteConversation}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {error && (
          <div
            role="alert"
            className="border-b border-red-500/20 bg-red-500/10 px-6 py-3 text-sm text-red-300"
          >
            {error}
            <button
              onClick={() => setError(null)}
              className="ml-3 underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <ChatWindow
          messages={messages}
          loading={loading}
          onSendMessage={handleSendMessage}
        />
      </div>
    </div>
  )
}

export default App
