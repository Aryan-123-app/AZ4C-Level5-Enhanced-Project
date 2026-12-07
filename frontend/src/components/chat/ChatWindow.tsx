
import { useState, useRef, useEffect } from 'react'
import {
  Send,
  Sparkles,
  User,
  Bot,
  Package,
  Truck,
  RefreshCcw,
  LoaderCircle,
  Menu,
} from 'lucide-react'

import { Link } from 'react-router-dom'

import type { ChatMessage } from '../../services/api'

interface ChatWindowProps {
  messages: ChatMessage[]
  loading: boolean
  onMenuClick: () => void
  onSendMessage: (message: string) => void
}

const suggestions = [
  {
    icon: Package,
    title: 'Track my order',
    prompt: 'Can you help me track my order?',
  },
  {
    icon: Truck,
    title: 'Delivery information',
    prompt: 'What is the delivery status of my order?',
  },
  {
    icon: RefreshCcw,
    title: 'Return or refund',
    prompt: 'I need help with a return or refund.',
  },
]

// Format database timestamps in the user's local timezone.
const formatMessageTime = (timestamp?: string) => {
  if (!timestamp) return ''

  const normalizedTimestamp = timestamp.includes('T')
    ? timestamp
    : timestamp.replace(' ', 'T') + 'Z'

  const date = new Date(normalizedTimestamp)

  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function ChatWindow({
  messages,
  loading,
  onSendMessage,
  onMenuClick,
}: ChatWindowProps) {
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  // Automatically scroll to the latest message.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const trimmedMessage = input.trim()

    if (!trimmedMessage || loading) return

    onSendMessage(trimmedMessage)
    setInput('')
  }

  return (
    <main className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden bg-[#1B1B1F] text-[#E7E3DD]">

      {/* Header */}
      <header className="flex h-20 shrink-0 items-center justify-between gap-2 border-b border-[#E7E3DD]/10 bg-[#1B1B1F] px-3 sm:px-5 md:px-8">
        <div className="flex min-w-0 items-center gap-3">

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Open navigation"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#8A4E2A]/60 bg-[#083B3A] text-[#E7E3DD] shadow-md transition hover:bg-[#5B0D18] active:scale-95 md:hidden"
          >
            <Menu size={25} strokeWidth={2.5} />
          </button>

          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold sm:text-lg">
              AI Support Assistant
            </h2>
            <p className="mt-1 hidden truncate text-xs text-[#E7E3DD]/50 sm:block">
              Your intelligent customer support companion
            </p>
          </div>
        </div>

        {/* AI Status */}
        {/* Header Actions */}
<div className="flex shrink-0 items-center gap-2 sm:gap-3">

  {/* Admin Panel */}
  <Link
    to="/admin"
    className="flex items-center gap-2 rounded-xl border border-[#8A4E2A]/50 bg-[#5B0D18]/20 px-3 py-2 text-xs font-medium text-[#E7E3DD] transition hover:border-[#C68B63] hover:bg-[#5B0D18]/50 sm:px-4 sm:text-sm"
  >
    <User size={16} />
    <span>Admin</span>
  </Link>

  {/* AI Status */}
  <div className="flex items-center gap-2 rounded-full border border-[#083B3A] bg-[#083B3A]/40 px-2.5 py-1.5 sm:px-3">
    <span className="h-2 w-2 rounded-full bg-[#5D9B83]" />
    <span className="text-[10px] font-medium text-[#A8CDBB] sm:text-xs">
      AI Online
    </span>
  </div>

</div>
      </header>

      {/* Messages */}
      <section className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 md:px-12 md:py-8">
        <div className="mx-auto flex min-h-full max-w-4xl flex-col">

          {messages.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">

              <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#8A4E2A]/40 bg-[#8A4E2A]/15">
                <Sparkles size={30} className="text-[#C68B63]" />
              </div>

              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-[#C68B63]">
                Welcome to NexusAI
              </p>

              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl md:text-4xl">
                How can I help you today?
              </h1>

              <p className="mt-3 max-w-lg text-sm leading-6 text-[#E7E3DD]/55">
                Your intelligent customer support assistant.
                Ask me about orders, deliveries, returns, or refunds.
              </p>

              <div className="mt-10 grid w-full max-w-2xl gap-3 sm:grid-cols-2 md:grid-cols-3">
                {suggestions.map((item) => {
                  const Icon = item.icon

                  return (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => onSendMessage(item.prompt)}
                      disabled={loading}
                      className="rounded-2xl border border-[#E7E3DD]/10 bg-[#E7E3DD]/2.5 p-5 text-left transition duration-200 hover:-translate-y-1 hover:border-[#8A4E2A]/60 hover:bg-[#8A4E2A]/10 disabled:opacity-50"
                    >
                      <Icon size={21} className="mb-4 text-[#C68B63]" />

                      <p className="text-sm font-semibold text-[#E7E3DD]">
                        {item.title}
                      </p>

                      <p className="mt-2 text-xs leading-5 text-[#E7E3DD]/45">
                        {item.prompt}
                      </p>
                    </button>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-7">
              {messages.map((message, index) => {
                const isUser = message.role === 'user'

                return (
                  <div
                    key={`${index}-${message.role}`}
                    className={`flex gap-3 sm:gap-4 ${
                      isUser ? 'flex-row-reverse' : ''
                    }`}
                  >
                    {/* Avatar */}
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        isUser
                          ? 'bg-[#5B0D18] text-[#E7E3DD]'
                          : 'border border-[#8A4E2A]/30 bg-[#8A4E2A]/15 text-[#C68B63]'
                      }`}
                    >
                      {isUser ? <User size={19} /> : <Bot size={19} />}
                    </div>

                    {/* Message and Timestamp */}
                    <div className="flex max-w-[85%] flex-col sm:max-w-[80%]">
                      <div
                        className={`wrap-break-word rounded-2xl px-4 py-3 text-sm leading-7 sm:px-5 sm:py-4 ${
                          isUser
                            ? 'rounded-tr-sm bg-[#5B0D18] text-[#E7E3DD]'
                            : 'rounded-tl-sm border border-[#E7E3DD]/10 bg-[#083B3A]/35 text-[#E7E3DD]'
                        }`}
                      >
                        <p className="whitespace-pre-wrap wrap-break-word">
                          {message.content}
                        </p>
                      </div>

                      {/* Message Timestamp */}
                      {message.created_at && (
                        <span
                          className={`mt-2 text-[10px] ${
                            isUser
                              ? 'text-right text-[#E7E3DD]/60'
                              : 'text-left text-[#E7E3DD]/45'
                          }`}
                        >
                          {formatMessageTime(message.created_at)}
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Loading Indicator */}
          {loading && (
            <div className="mt-7 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#8A4E2A]/30 bg-[#8A4E2A]/15 text-[#C68B63]">
                <Bot size={19} />
              </div>

              <div className="flex items-center gap-2 rounded-2xl border border-[#E7E3DD]/10 bg-[#083B3A]/35 px-5 py-4 text-sm text-[#E7E3DD]/60">
                <LoaderCircle
                  size={16}
                  className="animate-spin text-[#C68B63]"
                />
                NexusAI is thinking...
              </div>
            </div>
          )}

          {/* Auto-scroll Target */}
          <div ref={bottomRef} />
        </div>
      </section>

      {/* Message Composer */}
      <footer className="shrink-0 border-t border-[#E7E3DD]/10 bg-[#1B1B1F] px-3 py-4 sm:px-6 md:px-12 md:py-5">
        <form
          onSubmit={handleSubmit}
          className="mx-auto flex max-w-4xl items-center gap-2 rounded-2xl border border-[#E7E3DD]/15 bg-[#E7E3DD]/[0.035] p-2 transition focus-within:border-[#8A4E2A]/70 sm:gap-3"
        >
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask NexusAI anything..."
            disabled={loading}
            className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm text-[#E7E3DD] outline-none placeholder:text-[#E7E3DD]/30 disabled:opacity-50 sm:px-4"
          />

          <button
            type="submit"
            disabled={!input.trim() || loading}
            aria-label="Send message"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#5B0D18] text-[#E7E3DD] transition hover:bg-[#741522] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send size={18} />
          </button>
        </form>

        <p className="mt-3 text-center text-[10px] text-[#E7E3DD]/35 sm:text-[11px]">
          NexusAI can make mistakes. Please verify important order information.
        </p>
      </footer>
    </main>
  )
}

export default ChatWindow
