
import { useCallback, useEffect, useState } from 'react'
import { X } from 'lucide-react'

import Sidebar from './components/layout/Sidebar'
import ChatWindow from './components/chat/ChatWindow'

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import AdminLogin from './pages/admin/AdminLogin'
import AdminDashboard from './pages/admin/AdminDashboard'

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

function CustomerApp() {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)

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

    // Attach the database timestamp to the user's message.
    setMessages((previous) =>
      previous.map((msg, index) =>
        index === previous.length - 1
          ? { ...msg, created_at: response.user_created_at }
          : msg
      )
    )

    const assistantMessage: ChatMessage = {
      role: 'assistant',
      content: response.reply,
      created_at: response.assistant_created_at,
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
    <div className="flex h-screen overflow-hidden bg-[#1B1B1F]">
      
{/* Desktop Sidebar */}
<div className="hidden md:flex">
  <Sidebar
    conversations={conversations}
    activeConversationId={activeConversationId}
    onNewChat={handleNewChat}
    onSelectConversation={handleSelectConversation}
    onDeleteConversation={handleDeleteConversation}
  />
</div>

{/* Mobile Sidebar */}
{sidebarOpen && (
  <div className="fixed inset-0 z-50 md:hidden">
    <button
      aria-label="Close navigation"
      onClick={() => setSidebarOpen(false)}
      className="absolute inset-0 bg-black/60"
    />

    <div className="relative h-full w-72">
      <button
        onClick={() => setSidebarOpen(false)}
        aria-label="Close sidebar"
        className="absolute right-3 top-4 z-10 rounded-lg bg-[#1B1B1F] p-2 text-[#E7E3DD]"
      >
        <X size={20} />
      </button>

      <Sidebar
        conversations={conversations}
        activeConversationId={activeConversationId}
        onNewChat={() => {
          handleNewChat()
          setSidebarOpen(false)
        }}
        onSelectConversation={(id) => {
          void handleSelectConversation(id)
          setSidebarOpen(false)
        }}
        onDeleteConversation={handleDeleteConversation}
      />
    </div>
  </div>
)}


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
          onMenuClick={() => setSidebarOpen(true)}
          onSendMessage={handleSendMessage}
        />
      </div>
    </div>
  )
}

function ProtectedAdminRoute() {
  const token = sessionStorage.getItem('nexusai_admin_token')

  return token ? <AdminDashboard /> : <Navigate to="/admin" replace />
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CustomerApp />} />
        <Route path="/admin" element={<AdminLogin />} />
        <Route
          path="/admin/login"
          element={<Navigate to="/admin" replace />}
        />
        <Route
          path="/admin/dashboard"
          element={<ProtectedAdminRoute />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}



export default App
