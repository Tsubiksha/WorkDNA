import React, { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import api, { getStoredUser } from "../api";
import Badge from "../components/Badge";
import socket, { appendUniqueMessage, ensureSocketConnected } from "../socket";

const chatTime = (value) => {
  if (!value) return "now";
  const normalized = /z$|[+-]\d\d:\d\d$/i.test(value) ? value : `${value}Z`;
  return new Date(normalized).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
};

export default function TeamDetails() {
  const { id } = useParams();
  const user = getStoredUser();
  const [team, setTeam] = useState(null);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const chatEndRef = useRef(null);

  useEffect(() => {
    api.get(`/teams/${id}`).then(({ data }) => {
      setTeam(data);
      setMessages(data.messages || []);
    });
  }, [id]);

  useEffect(() => {
    if (!id || !user?.id) return;
    ensureSocketConnected();
    socket.emit("join_team_chat", { team_id: Number(id), user_id: user.id });
    const receive = (payload) => {
      if (payload.chat_type === "team" && Number(payload.team_id) === Number(id)) {
        setMessages((current) => appendUniqueMessage(current, payload));
      }
    };
    socket.on("receive_message", receive);
    return () => socket.off("receive_message", receive);
  }, [id, user?.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = (event) => {
    event.preventDefault();
    if (!message.trim()) return;
    ensureSocketConnected();
    socket.emit("send_team_message", {
      team_id: Number(id),
      sender_id: user.id,
      message,
    });
    setMessage("");
  };

  if (!team) return <div className="loader" />;
  const performance = team.performance;
  const teamProgress = performance?.average_completion || 0;
  const sprintDeadline = "Friday";

  return (
    <div className="team-workspace">
      <section className="workspace-hero">
        <div>
          <h2>{team.name}</h2>
          <p>Sprint Overview / Deadline {sprintDeadline}</p>
        </div>
        {performance && <Badge>{performance.health_status}</Badge>}
      </section>

      <div className="team-layout">
        <main className="team-main">
          <section className="workspace-panel">
            <div className="panel-title">
              <h3>Team Overview</h3>
              <span>{team.department || "Cross-functional"}</span>
            </div>
            <p>{team.description || "Shared workspace for assigned work and team coordination."}</p>
            <div className="selected-task-meta">
              <span>Team Leader <strong>{team.lead || "Open"}</strong></span>
              <span>Members <strong>{team.members.length}</strong></span>
              <span>Shared Tasks <strong>{performance?.total_tasks || 0}</strong></span>
            </div>
            <div className="progress-track team-progress"><span style={{ width: `${teamProgress}%` }} /></div>
            <small>{teamProgress}% team progress</small>
          </section>

          <section className="workspace-panel">
            <div className="panel-title">
              <h3>Team Members</h3>
              <span>{team.members.length} people</span>
            </div>
            <div className="team-member-grid">
              {team.members.map((member, index) => (
                <div className="team-member-card" key={member.id}>
                  <span className={`presence-dot ${index % 3 === 0 ? "offline" : "online"}`} />
                  <div className="member-initials">{member.employee?.slice(0, 1)}</div>
                  <div>
                    <strong>{member.employee}</strong>
                    <small>{member.role || "employee"}</small>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="workspace-panel">
            <div className="panel-title">
              <h3>Shared Tasks</h3>
              <span>{performance?.total_tasks || 0} total</span>
            </div>
            <div className="summary-rows">
              <span>Completed <strong>{performance?.completed_tasks || 0}</strong></span>
              <span>Delayed <strong>{performance?.delayed_tasks || 0}</strong></span>
              <span>Active workload <strong>{performance?.active_workload || 0}</strong></span>
            </div>
          </section>
        </main>

        <aside className="chat-panel">
          <div className="panel-title">
            <h3>Team Chat</h3>
            <span>{socket.connected ? "Online" : "Connecting"}</span>
          </div>
          <div className="chat-messages">
            {messages.map((item) => {
              const mine = item.sender_id === user?.id;
              return (
                <div className={`chat-bubble ${mine ? "mine" : ""}`} key={item.id || `${item.sender}-${item.created_at}`}>
                  <strong>{item.sender}</strong>
                  <p>{item.message}</p>
                  <small>{chatTime(item.created_at)}</small>
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>
          <form className="chat-form" onSubmit={sendMessage}>
            <input value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Message your team..." />
            <button className="primary-btn">Send</button>
          </form>
        </aside>
      </div>
    </div>
  );
}
