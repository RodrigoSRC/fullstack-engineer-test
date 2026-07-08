"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type ConversationItem = {
  id: string;
  title: string;
  preview: string;
};

type ChatMessage = {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
};

export default function Home() {
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<
    string | null
  >(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const selectedConversation = useMemo(
    () =>
      conversations.find(
        (conversation) => conversation.id === selectedConversationId,
      ),
    [conversations, selectedConversationId],
  );

  async function refreshConversations(nextSelectedId?: string) {
    const response = await fetch("/api/conversations");
    const data = (await response.json()) as ConversationItem[];
    setConversations(data);

    if (nextSelectedId) {
      setSelectedConversationId(nextSelectedId);
      return;
    }

    if (!selectedConversationId && data[0]) {
      setSelectedConversationId(data[0].id);
    }
  }

  useEffect(() => {
    let cancelled = false;
    fetch("/api/conversations")
      .then((response) => response.json() as Promise<ConversationItem[]>)
      .then((data) => {
        if (cancelled) {
          return;
        }
        setConversations(data);
        if (data[0]) {
          setSelectedConversationId(data[0].id);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setConversations([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedConversationId) {
      return;
    }

    let cancelled = false;

    fetch(`/api/conversations/${selectedConversationId}/messages`)
      .then((response) => {
        if (!response.ok) {
          return { messages: [] as ChatMessage[] };
        }
        return response.json() as Promise<{ messages: ChatMessage[] }>;
      })
      .then((data) => {
        if (!cancelled) {
          setMessages(data.messages);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMessages([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedConversationId]);

  async function onCreateConversation() {
    const response = await fetch("/api/conversations", { method: "POST" });
    const created = (await response.json()) as { id: string };
    await refreshConversations(created.id);
    setMessages([]);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!selectedConversationId || !input.trim() || isLoading) {
      return;
    }

    const userMessage: ChatMessage = {
      id: `temp-user-${Date.now()}`,
      role: "USER",
      content: input.trim(),
    };

    const rawInput = input.trim();
    setMessages((current) => [...current, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: selectedConversationId,
          content: rawInput,
        }),
      });

      if (!response.ok) {
        throw new Error("Falha ao enviar mensagem");
      }

      const data = (await response.json()) as { message: ChatMessage };
      setMessages((current) => [...current, data.message]);
      await refreshConversations(selectedConversationId);
    } catch {
      setMessages((current) => [
        ...current,
        {
          id: `temp-error-${Date.now()}`,
          role: "ASSISTANT",
          content:
            "Ocorreu um erro ao processar sua mensagem. Tente novamente.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="chat-layout">
      <aside className="sidebar">
        <button
          className="primary-button"
          onClick={onCreateConversation}
          type="button"
        >
          Novo chat
        </button>
        <div className="conversation-list">
          {conversations.map((conversation) => (
            <button
              key={conversation.id}
              className={`conversation-item ${
                conversation.id === selectedConversationId ? "active" : ""
              }`}
              onClick={() => setSelectedConversationId(conversation.id)}
              type="button"
            >
              <strong>{conversation.title}</strong>
              <span>{conversation.preview || "Sem mensagens ainda"}</span>
            </button>
          ))}
        </div>
      </aside>

      <section className="chat-panel">
        <header className="chat-header">
          <h1>
            {selectedConversation?.title ?? "Selecione ou crie uma conversa"}
          </h1>
        </header>

        <div className="messages-area">
          {messages.length === 0 && (
            <p className="system-message">
              Envie sua primeira mensagem para começar.
            </p>
          )}
          {messages.map((message) => (
            <article
              key={message.id}
              className={`message-bubble ${message.role === "USER" ? "user" : "assistant"}`}
            >
              <p>{message.content}</p>
            </article>
          ))}
        </div>

        <form className="chat-form" onSubmit={onSubmit}>
          <input
            className="chat-input"
            placeholder="Digite sua pergunta..."
            value={input}
            onChange={(event) => setInput(event.target.value)}
            disabled={isLoading || !selectedConversationId}
          />
          <button
            className="primary-button"
            type="submit"
            disabled={isLoading || !selectedConversationId || !input.trim()}
          >
            {isLoading ? "Enviando..." : "Enviar"}
          </button>
        </form>
      </section>
    </main>
  );
}
