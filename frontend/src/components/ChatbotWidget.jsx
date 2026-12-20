import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useStore } from "../context/StoreContext";

const QUICK_CHIPS = [
  { label: "Fruits", msg: "Show products in fruits category" },
  { label: "Under ₹500", msg: "Show products under ₹500" },
  { label: "My Cart", msg: "Show my cart" },
  { label: "Wishlist", msg: "Show my wishlist" },
  { label: "My Orders", msg: "Show my recent order details" },
];

function renderInlineMarkdown(text) {
  const tokenRegex =
    /(\[[^\]]+\]\(\/[a-zA-Z0-9/_-]*\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*|\/(?:cart|wishlist|orders|login|checkout|register|product\/\d+)\/?)/g;
  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("[")) {
      const m = token.match(/^\[([^\]]+)\]\((\/[a-zA-Z0-9/_-]*)\)$/);
      if (m) {
        parts.push(
          <Link
            key={`${match.index}-link`}
            to={m[2]}
            style={{ color: "#b45309", fontWeight: 600, textDecoration: "underline" }}
          >
            {m[1]}
          </Link>
        );
      } else {
        parts.push(token);
      }
    } else if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(<strong key={`${match.index}-b`}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(<code key={`${match.index}-c`}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith("*") && token.endsWith("*")) {
      parts.push(<em key={`${match.index}-i`}>{token.slice(1, -1)}</em>);
    } else if (token.startsWith("/")) {
      parts.push(
        <Link
          key={`${match.index}-path`}
          to={token}
          style={{ color: "#b45309", fontWeight: 600, textDecoration: "underline" }}
        >
          {token}
        </Link>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function FormattedBotMessage({ text }) {
  const lines = String(text || "").split("\n");
  return (
    <>
      {lines.map((line, idx) => {
        const bulletMatch = line.match(/^\s*[-*]\s+(.+)$/);
        const content = bulletMatch ? `• ${bulletMatch[1]}` : line;
        return (
          <React.Fragment key={idx}>
            {renderInlineMarkdown(content)}
            {idx < lines.length - 1 && <br />}
          </React.Fragment>
        );
      })}
    </>
  );
}

export default function ChatbotWidget() {
  const { user, notifyStoreUpdated, addToast } = useStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "bot",
      text: "👋 Welcome to **LUXE**! I can search products by category or question, add items to your cart or wishlist, and check your order details. How can I help today?",
    },
  ]);

  const bodyRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  useEffect(() => {
    if (!user) {
      setOpen(false);
    }
  }, [user]);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open]);

  function handleToggleClick() {
    if (!user) {
      addToast("Please sign in to access the LUXE AI Concierge.", "error");
      navigate("/login");
      return;
    }
    setOpen((prev) => !prev);
  }

  async function sendQuery(text) {
    if (!user) {
      addToast("Please sign in to access the LUXE AI Concierge.", "error");
      navigate("/login");
      return;
    }
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setLoading(true);

    try {
      const data = await api.sendChatMessage(trimmed);
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: data.reply || "How can I assist you today?" },
      ]);
      const toolsUsed = data.tools_used || [];
      if (toolsUsed.includes("add_to_cart") || toolsUsed.includes("add_to_wishlist")) {
        notifyStoreUpdated();
      }
    } catch (err) {
      if (err.status === 401) {
        setOpen(false);
        addToast("Please sign in to access the LUXE AI Concierge.", "error");
        navigate("/login");
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          text: "Sorry, I'm having trouble connecting right now. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    sendQuery(input);
  }

  return (
    <>
      <button
        id="chatbotToggleBtn"
        className="chatbot-fab-btn"
        type="button"
        aria-label="Open LUXE AI Assistant"
        title={user ? "LUXE AI Assistant" : "Sign in to use LUXE AI Assistant"}
        onClick={handleToggleClick}
      >
        <i className="fa-solid fa-wand-magic-sparkles" />
        <span className="chatbot-fab-pulse" />
      </button>

      {open && (
        <div
          id="chatbotWindow"
          className="chatbot-window-card"
          role="dialog"
          aria-label="LUXE AI Shopping Assistant"
        >
          <div className="chatbot-header">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div className="chatbot-avatar">
                <i className="fa-solid fa-sparkles" />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>LUXE AI Concierge</div>
                <div style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.7)" }}>
                  {user ? `Signed in as ${user.username}` : "Catalog & Shopping Assistant"}
                </div>
              </div>
            </div>
            <button
              id="chatbotCloseBtn"
              className="chatbot-close-btn"
              type="button"
              aria-label="Close chat"
              onClick={() => setOpen(false)}
            >
              <i className="fa fa-times" />
            </button>
          </div>

          <div id="chatbotBody" className="chatbot-body" ref={bodyRef}>
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`chatbot-msg ${
                  msg.role === "user" ? "chatbot-msg-user" : "chatbot-msg-bot"
                }`}
              >
                <div className="chatbot-bubble">
                  {msg.role === "user" ? (
                    msg.text
                  ) : (
                    <FormattedBotMessage text={msg.text} />
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="chatbot-msg chatbot-msg-bot">
                <div className="chatbot-bubble" style={{ opacity: 0.8 }}>
                  <i className="fa fa-spinner fa-spin" style={{ marginRight: 6 }} />
                  <em>Concierge is thinking...</em>
                </div>
              </div>
            )}
          </div>

          <div className="chatbot-chips">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                className="chatbot-chip"
                onClick={() => sendQuery(chip.msg)}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="chatbot-footer">
            <form id="chatbotForm" className="chatbot-form" onSubmit={handleSubmit}>
              <input
                ref={inputRef}
                type="text"
                id="chatbotInput"
                className="chatbot-input"
                placeholder="Ask about products, cart, wishlist, or orders..."
                autoComplete="off"
                disabled={loading}
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <button
                type="submit"
                id="chatbotSendBtn"
                className="chatbot-send-btn"
                aria-label="Send message"
                disabled={loading}
              >
                <i className="fa-solid fa-paper-plane" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
