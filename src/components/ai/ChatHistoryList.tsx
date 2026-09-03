import { useMemo, useState } from 'react'
import { MessageSquarePlus, Pin, Search, Sparkles } from 'lucide-react'
import { ChatHistoryItem, type ChatHistoryItemData } from './ChatHistoryItem'

interface ChatHistoryListProps {
  chats: ChatHistoryItemData[]
  activeChatId: string | null
  loading?: boolean
  onSelectChat: (chatId: string) => void
  onNewChat: () => void
  onTogglePin: (chatId: string) => void
  onDeleteChat: (chatId: string) => void
  onShareChat: (chat: ChatHistoryItemData) => void
}

export function ChatHistoryList({
  chats,
  activeChatId,
  loading = false,
  onSelectChat,
  onNewChat,
  onTogglePin,
  onDeleteChat,
  onShareChat,
}: ChatHistoryListProps) {
  const [searchQuery, setSearchQuery] = useState('')

  const filteredChats = useMemo(() => {
    if (!searchQuery.trim()) return chats
    const q = searchQuery.toLowerCase()
    return chats.filter((c) => c.title.toLowerCase().includes(q))
  }, [chats, searchQuery])

  const pinnedChats = useMemo(() => {
    return filteredChats.filter((c) => c.is_pinned === 1)
  }, [filteredChats])

  const regularChats = useMemo(() => {
    return filteredChats.filter((c) => c.is_pinned !== 1)
  }, [filteredChats])

  return (
    <div className="flex h-full flex-col bg-slate-50/50 p-4">
      {/* Header & New Chat button */}
      <div className="flex items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
          <Sparkles size={14} className="text-indigo-600" />
          <span>Ask Flux History</span>
        </div>

        <button
          type="button"
          onClick={onNewChat}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition"
        >
          <MessageSquarePlus size={13} />
          <span>New Chat</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative my-2">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search Ask Flux threads..."
          className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-400"
        />
      </div>

      {/* List Container */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1">
        {loading ? (
          <div className="py-8 text-center text-xs text-slate-400 animate-pulse">Loading saved chats...</div>
        ) : filteredChats.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            {searchQuery ? 'No chats match your search.' : 'No conversations yet. Start asking a question!'}
          </div>
        ) : (
          <>
            {/* Pinned Section (Always at top) */}
            {pinnedChats.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 px-1 text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                  <Pin size={11} className="fill-indigo-600" />
                  <span>Pinned ({pinnedChats.length})</span>
                </div>
                <div className="space-y-2">
                  {pinnedChats.map((chat) => (
                    <ChatHistoryItem
                      key={chat.id}
                      chat={chat}
                      isActive={activeChatId === chat.id}
                      onSelect={onSelectChat}
                      onTogglePin={onTogglePin}
                      onDelete={onDeleteChat}
                      onShare={onShareChat}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Regular Recent Chats Section */}
            {regularChats.length > 0 && (
              <div className="space-y-2">
                <div className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <span>Recent</span>
                </div>
                <div className="space-y-2">
                  {regularChats.map((chat) => (
                    <ChatHistoryItem
                      key={chat.id}
                      chat={chat}
                      isActive={activeChatId === chat.id}
                      onSelect={onSelectChat}
                      onTogglePin={onTogglePin}
                      onDelete={onDeleteChat}
                      onShare={onShareChat}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
