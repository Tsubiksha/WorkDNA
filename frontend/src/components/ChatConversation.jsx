import React, { useEffect, useRef, useState } from "react";

const initials = (name = "") => name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();

function chatTime(value) {
  if (!value) return "";
  const normalized = /z$|[+-]\d\d:\d\d$/i.test(value) ? value : `${value}Z`;
  return new Date(normalized).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
}

export default function ChatConversation({
  chatType,
  selectedChat,
  messages,
  currentUser,
  error,
  onSendMessage,
}) {
  const [draft, setDraft] = useState("");
  const chatEndRef = useRef(null);
  const isTeamChat = chatType === "team";

  useEffect(() => {
    setDraft("");
  }, [selectedChat?.id, chatType]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const submit = async (event) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const sent = await onSendMessage(text);
    if (sent !== false) setDraft("");
  };

  if (!selectedChat) {
    return <div className="empty-card chat-empty-panel">Select a team leader or team to start chatting.</div>;
  }

  return (
    <section className="chat-conversation-panel">
      <header className="chat-conversation-head">
        <div className="chat-title-block">
          <span className="chat-avatar">{initials(selectedChat.title)}</span>
          <div>
            <h3>{selectedChat.title}</h3>
            <p>{selectedChat.subtitle}</p>
          </div>
        </div>
        <span className={`chat-type-badge ${isTeamChat ? "team" : "direct"}`}>
          {isTeamChat ? "Team Chat" : "Direct Chat"}
        </span>
      </header>

      {error && <div className="error chat-error">{error}</div>}

      <div className="chat-message-scroll">
        {messages.map((item, index) => {
          const sameSenderAsPrevious = index > 0 && messages[index - 1]?.sender_id === item.sender_id;
          return (
            <article
              className={`${item.sender_id === currentUser?.id ? "mine" : ""} ${sameSenderAsPrevious ? "same-sender" : ""}`}
              key={item.id || `${item.sender_id}-${item.created_at}`}
            >
              <strong>{item.sender || (item.sender_id === currentUser?.id ? currentUser.name : "Team member")}</strong>
              <p>{item.message}</p>
              <small>{chatTime(item.created_at)}</small>
            </article>
          );
        })}
        {!messages.length && !error && (
          <article className="chat-empty-bubble">
            <strong>{selectedChat.title}</strong>
            <p>{isTeamChat ? "No team messages yet. Start a focused team conversation." : "No direct messages yet. Start a private chat with this team leader."}</p>
          </article>
        )}
        <div ref={chatEndRef} />
      </div>

      <form className="chat-composer" onSubmit={submit}>
        <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={selectedChat.placeholder} />
        <button className="chat-send-btn">Send</button>
      </form>
    </section>
  );
}
