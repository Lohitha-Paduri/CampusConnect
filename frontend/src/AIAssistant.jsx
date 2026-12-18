
import React, { useState } from "react";
import { MessageCircle, X, Send, Sparkles } from "lucide-react";
import api from "./api";

function AIAssistant() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hello! I'm your CampusConnect AI Assistant. How can I help you today?"
    }
  ]);
  const [loading, setLoading] = useState(false);

  const sendMessage = async (e) => {
    e?.preventDefault();

    const question = message.trim();
    if (!question || loading) return;

    setMessages((prev) => [
      ...prev,
      { role: "user", text: question }
    ]);

    setMessage("");
    setLoading(true);

    try {
      const response = await api.post("/ai/chat", {
        message: question
      });

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: response.data.answer
        }
      ]);
    } catch (error) {
      const errorMessage =
        error.response?.data?.detail ||
        "Unable to connect to the AI assistant. Please try again.";

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: errorMessage
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`
        .cc-ai-button {
          position: fixed;
          right: 25px;
          bottom: 25px;
          width: 60px;
          height: 60px;
          border: none;
          border-radius: 50%;
          background: #4263eb;
          color: white;
          display: grid;
          place-items: center;
          cursor: pointer;
          box-shadow: 0 6px 22px #4263eb55;
          z-index: 999;
        }

        .cc-ai-window {
          position: fixed;
          right: 25px;
          bottom: 100px;
          width: 360px;
          height: 490px;
          max-height: calc(100vh - 130px);
          background: white;
          border: 1px solid #e7edf5;
          border-radius: 17px;
          box-shadow: 0 15px 45px #17243a25;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          z-index: 999;
          font-family: Arial, sans-serif;
        }

        .cc-ai-header {
          padding: 17px;
          background: #4263eb;
          color: white;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .cc-ai-header small {
          display: block;
          margin-top: 4px;
          opacity: .8;
        }

        .cc-ai-header button {
          border: 0;
          background: transparent;
          color: white;
          cursor: pointer;
        }

        .cc-ai-messages {
          flex: 1;
          overflow-y: auto;
          padding: 15px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          background: #f7f8fc;
        }

        .cc-ai-message {
          padding: 11px 13px;
          border-radius: 12px;
          max-width: 88%;
          font-size: 13px;
          line-height: 1.6;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .cc-ai-user {
          align-self: flex-end;
          background: #4263eb;
          color: white;
        }

        .cc-ai-assistant {
          align-self: flex-start;
          background: white;
          color: #26344a;
          border: 1px solid #e7edf5;
        }

        .cc-ai-form {
          display: flex;
          gap: 8px;
          padding: 12px;
          border-top: 1px solid #e7edf5;
        }

        .cc-ai-form textarea {
          flex: 1;
          resize: none;
          border: 1px solid #dce3ee;
          border-radius: 9px;
          padding: 10px;
          font-size: 13px;
          outline: none;
          font-family: inherit;
        }

        .cc-ai-form button {
          width: 42px;
          border: none;
          border-radius: 9px;
          background: #4263eb;
          color: white;
          cursor: pointer;
        }

        .cc-ai-form button:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        @media(max-width: 450px) {
          .cc-ai-window {
            right: 10px;
            left: 10px;
            bottom: 85px;
            width: auto;
            height: 70vh;
          }

          .cc-ai-button {
            right: 15px;
            bottom: 15px;
          }
        }
      `}</style>

      {open && (
        <div className="cc-ai-window">
          <div className="cc-ai-header">
            <div>
              <strong>
                <Sparkles size={15} /> CampusConnect AI
              </strong>
              <small>Powered by Google Gemini</small>
            </div>

            <button onClick={() => setOpen(false)}>
              <X size={21} />
            </button>
          </div>

          <div className="cc-ai-messages">
            {messages.map((item, index) => (
              <div
                key={index}
                className={
                  "cc-ai-message " +
                  (item.role === "user"
                    ? "cc-ai-user"
                    : "cc-ai-assistant")
                }
              >
                {item.text}
              </div>
            ))}

            {loading && (
              <div className="cc-ai-message cc-ai-assistant">
                Gemini is thinking...
              </div>
            )}
          </div>

          <form className="cc-ai-form" onSubmit={sendMessage}>
            <textarea
              rows="1"
              placeholder="Ask me anything..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
            />

            <button type="submit" disabled={!message.trim() || loading}>
              <Send size={18} />
            </button>
          </form>
        </div>
      )}

      <button
        className="cc-ai-button"
        onClick={() => setOpen((value) => !value)}
        title="Open CampusConnect AI"
      >
        {open ? <X size={25} /> : <MessageCircle size={26} />}
      </button>
    </>
  );
}

export default AIAssistant;
