import React, { useEffect, useRef } from 'react'
import type {
  ChatActionButton,
  ChatMessage,
  ClinicalContentBundle,
} from '../content/types'
import { AlertIcon, InfoIcon, SpeakerIcon } from './Icons'

interface ChatPanelProps {
  content: ClinicalContentBundle
  messages: ChatMessage[]
  ttsSupported: boolean
  onSpeakText: (text: string) => void
  onSelectPrompt: (prompt: string) => void
  onTriggerAction: (action: ChatActionButton) => void
  onClearChat: () => void
  footerSlot?: React.ReactNode
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  content,
  messages,
  ttsSupported,
  onSpeakText,
  onSelectPrompt,
  onTriggerAction,
  onClearChat,
  footerSlot,
}) => {
  const messagesContainerRef = useRef<HTMLDivElement | null>(null)
  const latestMessageRef = useRef<HTMLElement | null>(null)

  // Calmly bring the start of the newest response into view inside the conversation log
  useEffect(() => {
    if (messages.length <= 1) return

    const container = messagesContainerRef.current
    const latestEl = latestMessageRef.current
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (container && latestEl && typeof container.scrollTo === 'function') {
      const targetTop = Math.max(0, latestEl.offsetTop - container.offsetTop - 8)
      container.scrollTo({
        top: targetTop,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      })
    } else if (latestEl && typeof latestEl.scrollIntoView === 'function') {
      latestEl.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      })
    }
  }, [messages.length])

  return (
    <section
      className="chat-panel"
      aria-labelledby="conversation-heading"
      data-testid="chat-panel"
    >
      <div className="chat-header-bar">
        <h1 id="conversation-heading" className="chat-panel-heading">
          {content.chat.regionLabel}
        </h1>
        {messages.length > 1 && (
          <button
            type="button"
            id="clear-chat-btn"
            className="btn btn-sm btn-ghost"
            onClick={onClearChat}
          >
            {content.chat.clearChatLabel}
          </button>
        )}
      </div>

      <div
        ref={messagesContainerRef}
        className="chat-messages"
        role="log"
        aria-live="polite"
        aria-relevant="additions"
      >
        {messages.map((msg, index) => {
          const isLatest = index === messages.length - 1
          const isWelcome = msg.id.startsWith('welcome-')
          const bubbleClass =
            msg.sender === 'user'
              ? 'chat-bubble chat-bubble-user'
              : msg.isUrgent
                ? 'chat-bubble chat-bubble-bot chat-bubble-urgent'
                : msg.isAmbiguousCaution
                  ? 'chat-bubble chat-bubble-bot chat-bubble-caution'
                  : 'chat-bubble chat-bubble-bot'

          return (
            <article
              key={msg.id}
              ref={isLatest ? latestMessageRef : null}
              className={bubbleClass}
              aria-label={msg.sender === 'user' ? content.chat.youLabel : content.chat.botLabel}
            >
              <div className="chat-meta-row">
                <span className="chat-sender">
                  {msg.sender === 'user' ? content.chat.youLabel : content.chat.botLabel}
                </span>

                {msg.sender === 'bot' && ttsSupported && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onSpeakText(msg.text)}
                    aria-label={content.chat.readAloudMessage}
                  >
                    <SpeakerIcon size={16} />
                    {content.guidanceScreen.readAloudButton}
                  </button>
                )}
              </div>

              {msg.isUrgent && (
                <div className="urgent-banner-inline" role="alert">
                  <AlertIcon size={20} />
                  <span>
                    <strong>URGENT:</strong> {content.chat.urgentOverrideBanner}
                  </span>
                </div>
              )}

              {(!msg.structuredSections || msg.structuredSections.length === 0) && (
                <p
                  data-testid={isWelcome ? 'welcome-message' : undefined}
                  className={isWelcome ? 'chat-welcome-text' : undefined}
                  style={{ marginBottom: 0 }}
                >
                  {msg.text}
                </p>
              )}

              {msg.structuredSections && msg.structuredSections.length > 1 && (
                <p style={{ fontWeight: 700, marginBottom: 6 }}>
                  {content.chat.multiTopicHeader}
                </p>
              )}

              {msg.structuredSections?.map((section, idx) => (
                <div key={`${msg.id}-sec-${idx}`} className="chat-section">
                  <h2>{section.title}</h2>
                  {section.paragraphs.map((p, pIdx) => (
                    <p key={pIdx}>{p}</p>
                  ))}

                  {section.steps && section.steps.length > 0 && (
                    <ol className="chat-steps">
                      {section.steps.map((step, sIdx) => (
                        <li key={sIdx}>{step}</li>
                      ))}
                    </ol>
                  )}

                  {section.afterStepsParagraphs?.map((p, aIdx) => (
                    <p key={`after-${aIdx}`}>{p}</p>
                  ))}

                  {section.safetyNote && (
                    <div className="safety-callout" role="note">
                      <InfoIcon size={20} />
                      <span>
                        <strong>Safety note:</strong> {section.safetyNote}
                      </span>
                    </div>
                  )}

                  {section.sourceIds.length > 0 && (
                    <div className="source-links">
                      <span>{content.chat.sourcePrefix}</span>
                      {section.sourceIds.map((srcId) => {
                        const src = content.sources[srcId]
                        if (!src) return null
                        return (
                          <a
                            key={src.id}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {src.label}
                          </a>
                        )
                      })}
                    </div>
                  )}
                </div>
              ))}

              {msg.actions && msg.actions.length > 0 && (
                <div className="chat-actions-row">
                  {msg.actions.map((action) => (
                    <button
                      key={action.id}
                      type="button"
                      className={
                        action.payload === 'urgent'
                          ? 'btn btn-sm btn-urgent'
                          : action.actionType === 'confirm-dose'
                            ? 'btn btn-sm btn-teal'
                            : 'btn btn-sm'
                      }
                      onClick={() => onTriggerAction(action)}
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
              )}
            </article>
          )
        })}
      </div>

      {/* Directly attached question input, voice button, and send button */}
      {footerSlot && <div className="chat-composer-attached">{footerSlot}</div>}

      {/* Ophthalmologist-informed suggested recovery questions */}
      <div className="quick-prompts-box">
        <p style={{ fontWeight: 700, marginBottom: 4, fontSize: '0.94rem' }}>
          {content.chat.quickPromptsHeading}
        </p>
        <div className="quick-prompts-list">
          {content.chat.quickPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="btn btn-sm"
              onClick={() => onSelectPrompt(prompt)}
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
