import { useState } from 'react'
import '../styles/AIChat.css'

function AIChat() {
  const [isOpen, setIsOpen] = useState(false)

  if (!isOpen) {
    return (
      <button
        className="ai-chat-toggle"
        onClick={() => setIsOpen(true)}
        title="Open AI Assistant"
      >
        🤖 AI Assistant
      </button>
    )
  }

  return (
    <div className="ai-chat-container">
      <div className="ai-chat-header">
        <h3>🤖 AI Assistant</h3>
        <button
          className="ai-chat-close"
          onClick={() => setIsOpen(false)}
        >
          ✕
        </button>
      </div>

      <div className="ai-chat-messages">
        <div className="ai-chat-coming-soon">
          <h2>Coming Soon</h2>
          <p>AI-powered task management is currently under development.</p>
          <p>Check back later for intelligent task suggestions, natural language task creation, and smart habit insights.</p>
        </div>
      </div>
    </div>
  )
}

export default AIChat
