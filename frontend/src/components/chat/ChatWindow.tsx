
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
} from 'lucide-react'

import type { ChatMessage } from '../../services/api'

interface ChatWindowProps {
  messages: ChatMessage[]
  loading: boolean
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

function ChatWindow({
  messages,
  loading,
  onSendMessage,
}: ChatWindowProps) {
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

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
    <main className="flex h-screen min-w-0 flex-1 flex-col bg-[#080b16] text-white">

      {/* Header */}
      <header className="flex h-20 shrink-0 items-center justify-between border-b border-white/10 px-8">
        <div>
          <h2 className="text-lg font-semibold">
            AI Support Assistant
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Your intelligent customer support companion
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span className="text-xs font-medium text-emerald-400">
            AI Online
          </span>
        </div>
      </header>

      {/* Messages */}
      <section className="flex-1 overflow-y-auto px-5 py-8 md:px-12">
        <div className="mx-auto flex min-h-full max-w-4xl flex-col">

          {messages.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">

              <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-600/15 ring-1 ring-violet-500/30">
                <Sparkles size={30} className="text-violet-400" />
              </div>

              <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
                How can I help you today?
              </h1>

              <p className="mt-3 max-w-lg text-sm leading-6 text-slate-400">
                I'm NexusAI, your intelligent support assistant.
                Ask me about orders, deliveries, returns, or refunds.
              </p>

              <div className="mt-10 grid w-full max-w-2xl gap-3 md:grid-cols-3">
                {suggestions.map((item) => {
                  const Icon = item.icon

                  return (
                    <button
                      key={item.title}
                      onClick={() => onSendMessage(item.prompt)}
                      disabled={loading}
                      className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-left transition hover:border-violet-500/40 hover:bg-violet-500/5 disabled:opacity-50"
                    >
                      <Icon size={21} className="mb-4 text-violet-400" />

                      <p className="text-sm font-semibold">
                        {item.title}
                      </p>

                      <p className="mt-2 text-xs leading-5 text-slate-500">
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
                    className={`flex gap-4 ${
                      isUser ? 'flex-row-reverse' : ''
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        isUser
                          ? 'bg-indigo-600'
                          : 'bg-violet-600/20 text-violet-400'
                      }`}
                    >
                      {isUser ? <User size={19} /> : <Bot size={19} />}
                    </div>

                    <div
                      className={`max-w-[80%] rounded-2xl px-5 py-4 text-sm leading-7 ${
                        isUser
                          ? 'rounded-tr-sm bg-violet-600 text-white'
                          : 'rounded-tl-sm border border-white/10 bg-white/[0.04] text-slate-200'
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">
                        {message.content}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {loading && (
            <div className="mt-7 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600/20 text-violet-400">
                <Bot size={19} />
              </div>

              <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 text-sm text-slate-400">
                <LoaderCircle size={16} className="animate-spin" />
                NexusAI is thinking...
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </section>

      {/* Message Composer */}
      <footer className="shrink-0 border-t border-white/10 bg-[#0a0d19] px-5 py-5 md:px-12">
        <form
          onSubmit={handleSubmit}
          className="mx-auto flex max-w-4xl items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-2 transition focus-within:border-violet-500/50"
        >
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask NexusAI anything about your order..."
            disabled={loading}
            className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm text-white outline-none placeholder:text-slate-600 disabled:opacity-50"
          />

          <button
            type="submit"
            disabled={!input.trim() || loading}
            aria-label="Send message"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send size={18} />
          </button>
        </form>

        <p className="mt-3 text-center text-[11px] text-slate-600">
          NexusAI can make mistakes. Please verify important order information.
        </p>
      </footer>
    </main>
  )
}

export default ChatWindow
