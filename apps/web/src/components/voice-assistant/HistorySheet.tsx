"use client"

import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { X, Trash2, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { formatRelativeTime } from "@/lib/utils"
import type { Conversation } from "./types"

interface HistorySheetProps {
  isOpen: boolean
  onClose: () => void
  conversations: Conversation[]
  currentConversationId: string | null
  onSelectConversation: (id: string) => void
  onDeleteConversation: (id: string, e: React.MouseEvent) => void
}

export function HistorySheet({
  isOpen,
  onClose,
  conversations,
  currentConversationId,
  onSelectConversation,
  onDeleteConversation,
}: HistorySheetProps) {
  const [isMounted, setIsMounted] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) setIsMounted(true)
    return () => setIsMounted(false)
  }, [isOpen])

  if (!isMounted) return null

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setDeletingId(id)
  }

  const confirmDelete = (id: string) => {
    onDeleteConversation(id, { stopPropagation: () => {} } as unknown as React.MouseEvent)
    setDeletingId(null)
  }

  const cancelDelete = () => {
    setDeletingId(null)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-end">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full max-w-sm bg-background border-l border-border h-full animate-in slide-in-from-right">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="font-semibold">History</h3>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close history">
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="flex-1 overflow-hidden">
          <ScrollArea className="h-full">
            {conversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full p-8 text-center text-muted-foreground">
                <Clock className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
                <p className="text-sm">No conversations yet</p>
                <p className="text-xs mt-1">Start a new chat to see history here</p>
              </div>
            ) : (
              <div className="p-4 space-y-2">
                {conversations.map((conv) => (
                  <div
                    key={conv.id}
                    className={cn(
                      "flex items-center gap-3 p-3 rounded-lg transition-colors",
                      currentConversationId === conv.id
                        ? "bg-primary/10 border border-primary/20"
                        : "hover:bg-muted/50 cursor-pointer"
                    )}
                    onClick={() => !deletingId && onSelectConversation(conv.id)}
                  >
                    <div className="flex-1 min-w-0 text-left">
                      <p className="font-medium truncate">{conv.title}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {formatRelativeTime(conv.updatedAt)} • {conv.messageCount} messages
                      </p>
                    </div>
                    {deletingId === conv.id ? (
                      <div className="flex items-center gap-2">
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => confirmDelete(conv.id)}
                        >
                          <Trash2 className="h-3 w-3 mr-1" />
                          Delete
                        </Button>
                        <Button variant="ghost" size="sm" onClick={cancelDelete}>
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => handleDelete(conv.id, e)}
                        aria-label="Delete conversation"
                      >
                        <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>
      </div>
    </div>
  )
}