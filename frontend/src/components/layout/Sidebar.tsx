
import {
  MessageSquare,
  Plus,
  Trash2,
  Sparkles,
  PanelLeftClose,
} from 'lucide-react'

import type { Conversation } from '../../services/api'

interface SidebarProps {
  conversations: Conversation[]
  activeConversationId: string | null
  onNewChat: () => void
  onSelectConversation: (id: string) => void
  onDeleteConversation: (id: string) => void
}

function Sidebar({
  conversations,
  activeConversationId,
  onNewChat,
  onSelectConversation,
  onDeleteConversation,
}: SidebarProps) {
  return (
    <aside className="flex h-screen w-72 shrink-0 flex-col border-r border-white/10 bg-[#0d1020] text-white">

      {/* Brand */}
      <div className="flex h-20 items-center justify-between px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600">
            <Sparkles size={22} />
          </div>

          <div>
            <h1 className="text-xl font-bold tracking-tight">
              Nexus<span className="text-violet-400">AI</span>
            </h1>
            <p className="text-xs text-slate-500">
              Customer Support
            </p>
          </div>
        </div>

        <PanelLeftClose size={19} className="text-slate-500" />
      </div>

      {/* New Chat */}
      <div className="px-4 py-4">
        <button
          onClick={onNewChat}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold transition hover:bg-violet-500"
        >
          <Plus size={18} />
          New conversation
        </button>
      </div>

      {/* Conversation History */}
      <div className="flex-1 overflow-y-auto px-4">
        <p className="mb-3 px-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Recent conversations
        </p>

        {conversations.length === 0 ? (
          <p className="px-2 py-4 text-sm text-slate-500">
            No conversations yet.
          </p>
        ) : (
          <div className="space-y-2">
            {conversations.map((conversation) => {
              const active =
                activeConversationId === conversation.id

              return (
                <div
                  key={conversation.id}
                  className={`group flex items-center gap-2 rounded-xl transition ${
                    active
                      ? 'bg-violet-500/15 text-violet-300'
                      : 'text-slate-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <button
                    onClick={() =>
                      onSelectConversation(conversation.id)
                    }
                    className="flex min-w-0 flex-1 items-center gap-3 px-3 py-3 text-left"
                  >
                    <MessageSquare
                      size={17}
                      className="shrink-0"
                    />

                    <span className="truncate text-sm">
                      {conversation.first_message ||
                        'New conversation'}
                    </span>
                  </button>

                  <button
                    onClick={() =>
                      onDeleteConversation(conversation.id)
                    }
                    aria-label="Delete conversation"
                    className="mr-2 rounded-lg p-2 text-slate-500 opacity-0 transition hover:bg-red-500/10 hover:text-red-400 group-hover:opacity-100"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 font-bold">
            V
          </div>

          <div className="min-w-0">
            <p className="text-sm font-medium text-white">
              Demo Customer
            </p>
            <p className="text-xs text-slate-500">
              Customer account
            </p>
          </div>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar
