import React, { useEffect, useMemo, useState } from "react";
import api, { getStoredUser } from "../api";
import ChatConversation from "../components/ChatConversation";
import socket, { appendUniqueMessage, ensureSocketConnected } from "../socket";

const initials = (name = "") => name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();

export default function ManagerChat() {
  const user = getStoredUser();
  const [leaders, setLeaders] = useState([]);
  const [selected, setSelected] = useState(null);
  const [activeTab, setActiveTab] = useState("leaders");
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/manager/team-leaders").then(({ data }) => {
      setLeaders(data || []);
      const first = (data || [])[0];
      if (first) {
        setSelected({ mode: "direct", teamId: first.team_id, leaderId: first.leader.id });
      }
    }).catch(() => {
      setLeaders([]);
      setError("Unable to load team leaders.");
    });
  }, []);

  const activeThread = useMemo(() => {
    if (!selected) return null;
    return leaders.find((item) => item.team_id === selected.teamId) || null;
  }, [leaders, selected]);

  const teamMembers = activeThread?.members || [];
  const visibleMembers = teamMembers.filter((member) => member.id !== activeThread?.leader?.id);
  const endpoint = selected?.mode === "team"
    ? `/messages/team/${selected.teamId}`
    : `/messages/direct/${selected?.leaderId}`;

  useEffect(() => {
    if (!selected?.teamId || !endpoint) return;
    setError("");
    api.get(endpoint).then(({ data }) => setMessages(data || [])).catch(() => {
      setMessages([]);
      setError("Unable to load this conversation.");
    });
  }, [endpoint, selected?.teamId]);

  useEffect(() => {
    if (!selected || !activeThread || !user?.id) return undefined;
    ensureSocketConnected();
    const eventName = selected.mode === "team" ? "join_team_chat" : "join_direct_chat";
    const payload = selected.mode === "team"
      ? { team_id: selected.teamId, user_id: user.id }
      : { manager_id: user.id, team_leader_id: selected.leaderId };
    socket.emit(eventName, payload);

    const receive = (message) => {
      if (selected.mode === "team" && message.chat_type === "team" && Number(message.team_id) === Number(selected.teamId)) {
        setMessages((current) => appendUniqueMessage(current, message));
      }
      if (
        selected.mode === "direct"
        && message.chat_type === "direct"
        && Number(message.manager_id) === Number(user.id)
        && Number(message.team_leader_id) === Number(selected.leaderId)
      ) {
        setMessages((current) => appendUniqueMessage(current, message));
      }
    };

    socket.on("receive_message", receive);
    return () => socket.off("receive_message", receive);
  }, [activeThread, selected, user?.id]);

  const openDirect = (thread) => {
    setSelected({ mode: "direct", teamId: thread.team_id, leaderId: thread.leader.id });
    setActiveTab("leaders");
  };

  const openTeam = (thread) => {
    setSelected({ mode: "team", teamId: thread.team_id, leaderId: thread.leader.id });
    setActiveTab("teams");
  };

  const sendMessage = async (text) => {
    if (!text.trim() || !selected || !activeThread || !user?.id) return false;
    setError("");
    ensureSocketConnected();
    const eventName = selected.mode === "team" ? "send_team_message" : "send_direct_message";
    const payload = selected.mode === "team"
      ? { team_id: selected.teamId, sender_id: user.id, message: text.trim() }
      : { manager_id: user.id, team_leader_id: selected.leaderId, sender_id: user.id, message: text.trim() };

    return new Promise((resolve) => {
      socket.timeout(5000).emit(eventName, payload, (err, response) => {
        if (err || response?.ok === false) {
          setError(response?.message || "Unable to send message.");
          resolve(false);
          return;
        }
        resolve(true);
      });
    });
  };

  const isTeamChat = selected?.mode === "team";
  const headerTitle = isTeamChat ? activeThread?.team_name : activeThread?.leader?.name;
  const headerMeta = isTeamChat
    ? `Leader: ${activeThread?.leader?.name || "Not assigned"} / ${teamMembers.length} members`
    : `${activeThread?.team_name || ""} / ${activeThread?.department || "Cross-functional"}`;
  const selectedChat = activeThread ? {
    id: `${selected?.mode}-${activeThread.team_id}`,
    title: headerTitle,
    subtitle: headerMeta,
    placeholder: isTeamChat ? `Message ${activeThread.team_name}` : `Message ${activeThread.leader.name}`,
  } : null;
  const participants = activeThread ? (
    isTeamChat
      ? [
          { id: activeThread.leader.id, name: activeThread.leader.name, role: "Team Leader" },
          ...visibleMembers.map((member) => ({ id: member.id, name: member.name, role: "Member" })),
        ]
      : [
          { id: user?.id || "manager", name: user?.name || "Manager", role: "Manager" },
          { id: activeThread.leader.id, name: activeThread.leader.name, role: "Team Leader" },
        ]
  ) : [];
  const visibleThreads = activeTab === "leaders" ? leaders : leaders;
  const selectedMode = activeTab === "leaders" ? "direct" : "team";
  const lastMessagePreview = activeThread && messages.length
    ? messages[messages.length - 1].message
    : "No messages yet";

  return (
    <div className="manager-chat-page modern-chat-page chat-workspace">
      <aside className="chat-directory-panel chat-left-panel">
        <div className="chat-directory-head">
          <div>
            <h3>Messages</h3>
            <span>{leaders.length} conversations</span>
          </div>
        </div>

        <div className="chat-tabs">
          <button className={activeTab === "leaders" ? "active" : ""} onClick={() => setActiveTab("leaders")}>Team Leaders</button>
          <button className={activeTab === "teams" ? "active" : ""} onClick={() => setActiveTab("teams")}>Teams</button>
        </div>

        <div className="chat-thread-list">
          {visibleThreads.map((thread) => {
            const isActive = selected?.mode === selectedMode && selected?.teamId === thread.team_id;
            const title = activeTab === "leaders" ? thread.leader.name : thread.team_name;
            const subtitle = activeTab === "leaders"
              ? `${thread.team_name} / ${thread.department}`
              : `${thread.member_count} members / ${thread.department}`;
            return (
              <button
                className={`chat-thread-card ${isActive ? "active" : ""}`}
                key={`${activeTab}-${thread.team_id}`}
                onClick={() => activeTab === "leaders" ? openDirect(thread) : openTeam(thread)}
              >
                <span className="thread-avatar">{initials(title)}</span>
                <span className="thread-content">
                  <strong>{title}</strong>
                  <small>{subtitle}</small>
                  <em>{isActive ? lastMessagePreview : "Open conversation"}</em>
                </span>
              </button>
            );
          })}
          {!leaders.length && (
            <p className="muted chat-list-empty">
              {activeTab === "leaders" ? "No team leaders assigned yet." : "Create teams and assign leaders to start team chat."}
            </p>
          )}
        </div>
      </aside>

      {activeThread ? (
        <ChatConversation
          chatType={selected?.mode}
          selectedChat={selectedChat}
          messages={messages}
          currentUser={user}
          error={error}
          onSendMessage={sendMessage}
        />
      ) : (
        <div className="empty-card chat-empty-panel">Assign team leaders from the Team page to start manager chat.</div>
      )}

      <aside className="chat-detail-panel">
        {activeThread ? (
          <>
            <div className="detail-profile-card">
              <span className="detail-avatar">{initials(isTeamChat ? activeThread.team_name : activeThread.leader.name)}</span>
              <h3>{isTeamChat ? activeThread.team_name : activeThread.leader.name}</h3>
              <p>{isTeamChat ? "Team conversation" : "Team leader profile"}</p>
              <b>{isTeamChat ? "Team Chat" : "Direct Chat"}</b>
            </div>

            {isTeamChat ? (
              <div className="chat-detail-section">
                <h4>Team Details</h4>
                <span><small>Team Leader</small><strong>{activeThread.leader.name}</strong></span>
                <span><small>Department</small><strong>{activeThread.department}</strong></span>
                <span><small>Members</small><strong>{teamMembers.length}</strong></span>
                <span><small>Shared Tasks</small><strong>{activeThread.active_tasks || 0}</strong></span>
              </div>
            ) : (
              <div className="chat-detail-section">
                <h4>Profile</h4>
                <span><small>Role</small><strong>Team Leader</strong></span>
                <span><small>Team</small><strong>{activeThread.team_name}</strong></span>
                <span><small>Department</small><strong>{activeThread.department}</strong></span>
              </div>
            )}

            <div className="chat-detail-section">
              <h4>{isTeamChat ? "Participants" : "Conversation"}</h4>
              <div className="detail-member-list">
                {participants.map((participant) => (
                  <span key={`${participant.role}-${participant.id}`}>
                    <b>{initials(participant.name)}</b>
                    <strong>{participant.name}</strong>
                    <small>{participant.role}</small>
                  </span>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="chat-detail-empty">Select a conversation to view details.</div>
        )}
      </aside>
    </div>
  );
}
