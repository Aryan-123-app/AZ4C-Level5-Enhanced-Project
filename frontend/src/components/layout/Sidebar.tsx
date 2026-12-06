
import { useState } from 'react'
import {
  MessageSquare,
  Plus,
  Trash2,
  Sparkles,
  PanelLeftClose,
  Search,
  X,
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
  const [searchQuery, setSearchQuery] = useState('')

  const filteredConversations = conversations.filter((conversation) =>
    (conversation.first_message || 'New conversation')
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase())
  )

  return (
    <aside className="flex h-screen w-72 shrink-0 flex-col border-r border-[#E7E3DD]/10 bg-[#083B3A] text-[#E7E3DD]">

      {/* Brand */}
      <div className="flex h-20 items-center justify-between px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#5B0D18]">
            <Sparkles size={22} />
          </div>

          <div>
            <h1 className="text-xl font-bold tracking-tight">
              Nexus<span className="text-[#C68B63]">AI</span>
            </h1>
            <p className="text-xs text-[#E7E3DD]/60">
              Customer Support
            </p>
          </div>
        </div>

        <PanelLeftClose size={19} className="text-[#E7E3DD]/50" />
      </div>

      {/* New Chat */}
      <div className="px-4 py-4">
        <button
          onClick={onNewChat}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#5B0D18] px-4 py-3 text-sm font-semibold text-[#E7E3DD] transition hover:bg-[#741522]"
        >
          <Plus size={18} />
          New conversation
        </button>
      </div>

      {/* Conversation Search */}
      <div className="px-4 pb-4">
        <div className="flex items-center gap-2 rounded-xl border border-[#E7E3DD]/15 bg-[#1B1B1F]/25 px-3">
          <Search size={16} className="shrink-0 text-[#E7E3DD]/50" />

          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search conversations..."
            aria-label="Search conversations"
            className="min-w-0 flex-1 bg-transparent py-3 text-sm text-[#E7E3DD] outline-none placeholder:text-[#E7E3DD]/40"
          />

          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="rounded-md p-1 text-[#E7E3DD]/50 transition hover:text-white"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Conversation History */}
      <div className="flex-1 overflow-y-auto px-4">
        <p className="mb-3 px-2 text-xs font-semibold uppercase tracking-wider text-[#E7E3DD]/50">
          Recent conversations
        </p>

        {conversations.length === 0 ? (
          <p className="px-2 py-4 text-sm text-[#E7E3DD]/45">
            No conversations yet.
          </p>
        ) : filteredConversations.length === 0 ? (
          <p className="px-2 py-4 text-sm text-[#E7E3DD]/45">
            No matching conversations found.
          </p>
        ) : (
          <div className="space-y-2">
            {filteredConversations.map((conversation) => {
              const active =
                activeConversationId === conversation.id

              return (
                <div
                  key={conversation.id}
                  className={`group flex items-center gap-2 rounded-xl transition ${
                    active
                      ? 'bg-[#E7E3DD]/15 text-[#E7E3DD]'
                      : 'text-[#E7E3DD]/65 hover:bg-[#E7E3DD]/10 hover:text-[#E7E3DD]'
                  }`}
                >
                  <button
                    onClick={() =>
                      onSelectConversation(conversation.id)
                    }
                    className="flex min-w-0 flex-1 items-center gap-3 px-3 py-3 text-left"
                  >
                    <MessageSquare size={17} className="shrink-0" />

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
                    className="mr-2 rounded-lg p-2 text-[#E7E3DD]/50 opacity-0 transition hover:bg-[#5B0D18] hover:text-white group-hover:opacity-100"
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
      <div className="border-t border-[#E7E3DD]/10 p-4">
        <div className="flex items-center gap-3 rounded-xl bg-[#1B1B1F]/40 p-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#8A4E2A] font-bold text-white">
            V
          </div>

          <div className="min-w-0">
            <p className="text-sm font-medium">
              Demo Customer
            </p>
            <p className="text-xs text-[#E7E3DD]/50">
              Customer account
            </p>
          </div>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar
