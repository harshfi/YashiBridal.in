"use client";

import React, { useState } from "react";
import { Send, Clock, MessageSquare } from "lucide-react";

interface ConversationRow {
  id: string;
  normalizedPhone: string;
  displayName: string;
  lastMessagePreview: string;
  lastMessageAt: string;
  unreadCount: number;
  contact: { id: string; consentStatus: string; isSuppressed: boolean } | null;
}

interface MessageItem {
  id: string;
  direction: "INBOUND" | "OUTBOUND";
  messageType: string;
  body: string;
  status: string;
  createdAt: string;
}

export function InboxManager({
  initialConversations,
  approvedTemplates,
}: {
  initialConversations: ConversationRow[];
  approvedTemplates: Array<{ id: string; name: string; bodyText: string }>;
}) {
  const [conversations, setConversations] = useState<ConversationRow[]>(initialConversations);
  const [activeId, setActiveId] = useState<string>(initialConversations[0]?.id ?? "");
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [windowOpen, setWindowOpen] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState(approvedTemplates[0]?.id ?? "");
  const [error, setError] = useState("");

  const loadConversation = async (id: string) => {
    setActiveId(id);
    setError("");
    const res = await fetch(`/api/messages?conversationId=${id}`);
    if (res.ok) {
      const json = (await res.json()) as {
        conversation: { messages: MessageItem[]; is24HourWindowOpen: boolean };
      };
      setMessages(json.conversation.messages);
      setWindowOpen(json.conversation.is24HourWindowOpen);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId) return;
    setError("");
    const payload = windowOpen
      ? { conversationId: activeId, type: "TEXT", textBody: replyText }
      : { conversationId: activeId, type: "TEMPLATE", templateId: selectedTemplateId };

    const res = await fetch("/api/messages/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const json = (await res.json()) as { error?: { message?: string } };
      setError(json.error?.message || "Failed to send message");
      return;
    }

    setReplyText("");
    await loadConversation(activeId);
  };

  const handleSearch = async (q: string) => {
    const res = await fetch(`/api/messages?search=${encodeURIComponent(q)}`);
    if (res.ok) {
      const json = (await res.json()) as { items: ConversationRow[] };
      setConversations(json.items);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">WhatsApp Messages Inbox</h1>
        <p className="text-sm text-slate-500">
          Customer communication inbox via Meta Cloud API webhooks. Respects 24-hour service
          windows and automatic STOP opt-out handling.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-xl overflow-hidden min-h-[540px]">
        <div className="lg:col-span-4 border-r border-slate-200 flex flex-col">
          <div className="p-3 border-b">
            <input
              type="search"
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search name or phone..."
              className="w-full px-3 py-2 text-xs border rounded-lg"
            />
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {conversations.length === 0 ? (
              <div className="p-6 text-xs text-slate-500 text-center">
                No incoming WhatsApp conversations yet. Webhook events will appear here.
              </div>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => loadConversation(c.id)}
                  className={`w-full text-left p-4 hover:bg-slate-50 ${
                    activeId === c.id ? "bg-amber-50/60" : ""
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm text-slate-900">{c.displayName}</span>
                    {c.unreadCount > 0 ? (
                      <span className="text-[11px] bg-[#2C1810] text-white px-2 py-0.5 rounded-full">
                        {c.unreadCount}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-slate-500 font-mono">{c.normalizedPhone}</p>
                  <p className="text-xs text-slate-600 truncate mt-1">{c.lastMessagePreview}</p>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-8 flex flex-col justify-between bg-[#F8FAFC]">
          {!activeId ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-slate-500 text-sm gap-2">
              <MessageSquare className="w-8 h-8 text-slate-300" />
              Select a conversation to view messages.
            </div>
          ) : (
            <>
              <div className="p-4 bg-white border-b flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900">
                  {conversations.find((c) => c.id === activeId)?.displayName}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-medium ${
                    windowOpen
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-800"
                  }`}
                >
                  <Clock className="w-3 h-3" />
                  {windowOpen
                    ? "24h Service Window Open"
                    : "Window Closed — Template Required"}
                </span>
              </div>

              <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[380px]">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-md p-3 rounded-lg text-sm ${
                      m.direction === "OUTBOUND"
                        ? "ml-auto bg-[#2C1810] text-white"
                        : "bg-white border border-slate-200 text-slate-800"
                    }`}
                  >
                    <p>{m.body}</p>
                    <p className="text-[10px] opacity-60 mt-1">
                      {new Date(m.createdAt).toLocaleTimeString()} · {m.status}
                    </p>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSend} className="p-4 bg-white border-t space-y-2">
                {error ? <p className="text-xs text-red-700">{error}</p> : null}
                <div className="flex gap-2">
                  {windowOpen ? (
                    <input
                      required
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a reply..."
                      className="flex-1 px-3 py-2 text-sm border rounded-lg"
                    />
                  ) : (
                    <select
                      value={selectedTemplateId}
                      onChange={(e) => setSelectedTemplateId(e.target.value)}
                      className="flex-1 px-3 py-2 text-sm border rounded-lg"
                    >
                      {approvedTemplates.map((t) => (
                        <option key={t.id} value={t.id}>
                          Template: {t.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2C1810] text-white text-xs font-medium rounded-lg"
                  >
                    <Send className="w-3.5 h-3.5" /> Send
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
