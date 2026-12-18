'use client'

import { useState, type FormEvent } from 'react'
import Image from 'next/image'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport, type UIMessage } from 'ai'
import { ArrowDown, ArrowUp, LoaderCircle, RotateCcw, Sparkles, Square } from 'lucide-react'
import { Bubble, BubbleContent } from '@/components/ui/bubble'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Marker, MarkerContent, MarkerIcon } from '@/components/ui/marker'
import { Message, MessageContent, MessageHeader } from '@/components/ui/message'
import { MessageScroller } from '@shadcn/react/message-scroller'

const chatTransport = new DefaultChatTransport({ api: '/api/health-chat' })
const suggestedQuestions = [
  'How can I add more protein?',
  'What makes a balanced meal?',
]

function HealthChatMessage({ message }: { message: UIMessage }) {
  const isUser = message.role === 'user'

  return (
    <Message
      align={isUser ? 'end' : 'start'}
      className={`health-chat-message ${isUser ? 'health-chat-message-user' : 'health-chat-message-assistant'}`}
    >
      <MessageContent>
        <MessageHeader>{isUser ? 'You' : 'AI Health Coach'}</MessageHeader>
        <Bubble variant="muted">
          <BubbleContent className="health-chat-bubble-content">
            {message.parts.map((part, index) => (
              part.type === 'text' ? <span key={`${message.id}-${index}`}>{part.text}</span> : null
            ))}
          </BubbleContent>
        </Bubble>
      </MessageContent>
    </Message>
  )
}

function WelcomeMessage() {
  return (
    <Message align="start" className="health-chat-message health-chat-message-assistant">
      <MessageContent>
        <MessageHeader>AI Health Coach</MessageHeader>
        <Bubble variant="muted">
          <BubbleContent className="health-chat-bubble-content">
            Hi, I&apos;m here to answer your health questions. Ask about nutrition, balanced meals, or healthy habits.
          </BubbleContent>
        </Bubble>
      </MessageContent>
    </Message>
  )
}

export function HealthChatCard() {
  const [input, setInput] = useState('')
  const { messages, sendMessage, status, stop, error, clearError, setMessages } = useChat({
    transport: chatTransport,
  })
  const isBusy = status === 'submitted' || status === 'streaming'
  const canSend = Boolean(input.trim()) && !isBusy

  function submitQuestion(question: string) {
    const text = question.trim()
    if (!text || isBusy) return
    clearError()
    void sendMessage({ text })
    setInput('')
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    submitQuestion(input)
  }

  function resetConversation() {
    if (isBusy) return
    setMessages([])
    setInput('')
    clearError()
  }

  return (
    <Card className="analysis-card analysis-coach-card" role="region" aria-labelledby="health-chat-title">
      <Image
        src="/illustrations/Medicine-bro.svg"
        alt="Healthcare professional holding a medicine bottle"
        width={500}
        height={500}
        className="health-chat-illustration"
      />
      <CardHeader className="analysis-card-header analysis-coach-header">
        <div className="health-chat-heading">
          <span className="health-chat-icon"><Sparkles size={17} aria-hidden="true" /></span>
          <div className="health-chat-heading-copy">
            <CardTitle id="health-chat-title" role="heading" aria-level={2} className="analysis-card-title">
              AI Health Chat
            </CardTitle>
            <p className="health-chat-tagline">Here to answer your health questions.</p>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="health-chat-reset"
          aria-label="Start a new conversation"
          title="Start a new conversation"
          onClick={resetConversation}
          disabled={isBusy || messages.length === 0}
        >
          <RotateCcw aria-hidden="true" />
        </Button>
      </CardHeader>
      <CardContent className="analysis-card-content analysis-coach-content">
        <MessageScroller.Provider autoScroll defaultScrollPosition="end">
          <div className="health-chat-transcript">
            <MessageScroller.Root className="health-chat-scroller-root">
              <MessageScroller.Viewport
                className="health-chat-scroller-viewport"
                role="region"
                aria-label="Health conversation"
                tabIndex={0}
              >
                <MessageScroller.Content
                  className="health-chat-scroller-content"
                  role="log"
                  aria-label="Conversation messages"
                  aria-live="polite"
                  aria-relevant="additions text"
                  aria-busy={isBusy}
                >
                  {messages.length === 0 ? (
                    <MessageScroller.Item>
                      <WelcomeMessage />
                    </MessageScroller.Item>
                  ) : (
                    messages.map((message) => (
                      <MessageScroller.Item
                        key={message.id}
                        messageId={message.id}
                        scrollAnchor={message.role === 'user'}
                      >
                        <HealthChatMessage message={message} />
                      </MessageScroller.Item>
                    ))
                  )}
                  {status === 'submitted' && (
                    <MessageScroller.Item>
                      <Marker className="health-chat-thinking" role="status">
                        <MarkerIcon><LoaderCircle className="health-chat-spinner" aria-hidden="true" /></MarkerIcon>
                        <MarkerContent>Thinking through your question…</MarkerContent>
                      </Marker>
                    </MessageScroller.Item>
                  )}
                </MessageScroller.Content>
              </MessageScroller.Viewport>
              <MessageScroller.Button
                direction="end"
                className="health-chat-scroll-button"
                aria-label="Jump to the latest message"
                title="Jump to the latest message"
              >
                <ArrowDown size={14} aria-hidden="true" />
                <span>Latest</span>
              </MessageScroller.Button>
            </MessageScroller.Root>
          </div>
        </MessageScroller.Provider>

        {messages.length === 0 && (
          <div className="health-chat-suggestions" aria-label="Suggested questions">
            {suggestedQuestions.map((question) => (
              <button key={question} type="button" onClick={() => submitQuestion(question)} disabled={isBusy}>
                {question}
              </button>
            ))}
          </div>
        )}

        {error && (
          <p className="health-chat-error" role="alert">
            I couldn&apos;t get an answer just now. Please try again.
          </p>
        )}

        <form
          className="health-chat-composer"
          onSubmit={handleSubmit}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault()
          }}
        >
          <label className="sr-only" htmlFor="health-chat-question">Ask a health question</label>
          <input
            id="health-chat-question"
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask a health question…"
            maxLength={1200}
            autoComplete="off"
            disabled={isBusy}
          />
          <Button
            type={isBusy ? 'button' : 'submit'}
            size="icon"
            className="health-chat-send"
            aria-label={isBusy ? 'Stop response' : 'Send question'}
            title={isBusy ? 'Stop response' : 'Send question'}
            onClick={isBusy ? stop : undefined}
            disabled={!isBusy && !canSend}
          >
            {isBusy ? <Square aria-hidden="true" /> : <ArrowUp aria-hidden="true" />}
          </Button>
        </form>
        <p className="health-chat-disclaimer">
          General wellness information only—not a diagnosis. Avoid sharing personal or sensitive details.
        </p>
      </CardContent>
    </Card>
  )
}
