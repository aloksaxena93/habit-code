import { useState } from 'react'
import '../styles/AIChat.css'

function AIChat() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  const sendMessage = async (e) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return

    const userMessage = input.trim()
    setInput('')

    // Add user message to chat
    setMessages(prev => [...prev, { role: 'user', content: userMessage }])
    setIsLoading(true)

    try {
      const response = await fetch('http://localhost:3001/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage })
      })

      const data = await response.json()

      if (response.ok) {
        // Add AI response to chat
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: data.message,
          toolCalls: data.toolCalls
        }])
      } else {
        // Add error message
        setMessages(prev => [...prev, {
          role: 'error',
          content: data.error || 'Failed to get response'
        }])
      }
    } catch (error) {
      console.error('Error sending message:', error)
      setMessages(prev => [...prev, {
        role: 'error',
        content: 'Failed to connect to AI server. Make sure the server is running on localhost:3001'
      }])
    } finally {
      setIsLoading(false)
    }
  }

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
        {messages.length === 0 && (
          <div className="ai-chat-welcome">
            <p>Hi! I can help you manage your tasks.</p>
            <p>Try asking me to:</p>
            <ul>
              <li>Create tasks</li>
              <li>Show upcoming tasks</li>
              <li>Mark tasks as complete</li>
              <li>Analyze your habits</li>
            </ul>
          </div>
        )}

        {messages.map((msg, index) => (
          <div key={index} className={`ai-message ai-message-${msg.role}`}>
            {msg.role === 'user' && <strong>You:</strong>}
            {msg.role === 'assistant' && <strong>AI:</strong>}
            {msg.role === 'error' && <strong>Error:</strong>}
            <div className="ai-message-content">{msg.content}</div>
            {msg.toolCalls > 0 && (
              <div className="ai-tool-indicator">
                ✓ Executed {msg.toolCalls} action{msg.toolCalls > 1 ? 's' : ''}
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="ai-message ai-message-assistant">
            <strong>AI:</strong>
            <div className="ai-message-content">
              <span className="ai-loading">Thinking...</span>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={sendMessage} className="ai-chat-input-form">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask me anything..."
          className="ai-chat-input"
          disabled={isLoading}
        />
        <button
          type="submit"
          className="ai-chat-send"
          disabled={isLoading || !input.trim()}
        >
          Send
        </button>
      </form>
    </div>
  )
}

export default AIChat
