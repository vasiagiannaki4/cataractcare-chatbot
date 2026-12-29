import React, { useEffect, useRef, useState } from 'react'
import type { ClinicalContentBundle } from '../content/types'
import {
  createSpeechRecognition,
  isSpeechRecognitionSupported,
  type SpeechRecognitionInstance,
} from '../utils/speech'
import { AlertIcon, MessageIcon, MicIcon, SendIcon } from './Icons'

interface ChatComposerProps {
  content: ClinicalContentBundle
  onSubmitMessage: (text: string) => void
  onAnnounce: (message: string) => void
  embedded?: boolean
}

type VoiceStage = 'idle' | 'privacy-consent' | 'listening' | 'review'

export const ChatComposer: React.FC<ChatComposerProps> = ({
  content,
  onSubmitMessage,
  onAnnounce,
  embedded = false,
}) => {
  const [inputText, setInputText] = useState('')
  const [inputError, setInputError] = useState<string | null>(null)
  const [voiceStage, setVoiceStage] = useState<VoiceStage>('idle')
  const [voiceTranscript, setVoiceTranscript] = useState('')
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)
  const formRef = useRef<HTMLFormElement | null>(null)

  const speechSupported = isSpeechRecognitionSupported()
  const t = content.chat

  const handleInputFocus = () => {
    if (typeof window === 'undefined' || window.innerWidth > 768) return
    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.setTimeout(() => {
      if (formRef.current && typeof formRef.current.scrollIntoView === 'function') {
        formRef.current.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'center',
        })
      }
    }, 120)
  }

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort()
      } catch {
        // Ignore cleanup errors.
      }
    }
  }, [])

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = inputText.trim()
    if (!trimmed) {
      setInputError(t.emptyInputError)
      return
    }
    setInputError(null)
    onSubmitMessage(trimmed)
    setInputText('')
  }

  const handleMicButtonClick = () => {
    setVoiceError(null)
    if (!speechSupported) {
      setVoiceError(t.micUnsupported)
      onAnnounce(t.micUnsupported)
      return
    }

    if (voiceStage === 'listening') {
      stopListening()
      return
    }

    // Never request microphone before showing privacy & compatibility notice
    setVoiceStage('privacy-consent')
  }

  const startListening = () => {
    setVoiceError(null)
    setVoiceTranscript('')

    const recognition = createSpeechRecognition(content.locale)
    if (!recognition) {
      setVoiceError(t.micUnsupported)
      setVoiceStage('idle')
      return
    }

    recognitionRef.current = recognition
    let capturedText = ''

    recognition.onresult = (event) => {
      const pieces: string[] = []
      for (let i = 0; i < event.results.length; i += 1) {
        pieces.push(event.results[i][0].transcript)
      }
      capturedText = pieces.join(' ').trim()
      setVoiceTranscript(capturedText)
    }

    recognition.onerror = (event) => {
      const friendlyError =
        event.error === 'not-allowed' ? t.micPermissionDenied : t.micGenericError
      setVoiceError(friendlyError)
      setVoiceStage('idle')
      onAnnounce(friendlyError)
    }

    recognition.onend = () => {
      setVoiceStage((current) => {
        if (current === 'listening') {
          return capturedText.trim() ? 'review' : 'idle'
        }
        return current
      })
    }

    try {
      setVoiceStage('listening')
      onAnnounce(t.micListening)
      recognition.start()
    } catch {
      setVoiceError(t.micUnsupported)
      setVoiceStage('idle')
    }
  }

  const stopListening = () => {
    try {
      recognitionRef.current?.stop()
    } catch {
      // Ignore stop errors.
    }
    setVoiceStage(voiceTranscript.trim() ? 'review' : 'idle')
  }

  const handleSubmitReviewedTranscript = () => {
    const cleaned = voiceTranscript.trim()
    if (!cleaned) {
      setVoiceError(t.micEmptyTranscriptError)
      return
    }
    onSubmitMessage(cleaned)
    setVoiceTranscript('')
    setVoiceStage('idle')
    setVoiceError(null)
  }

  const innerContent = (
    <>
      {/* Privacy & compatibility disclosure before microphone permission is requested */}
      {voiceStage === 'privacy-consent' && (
        <div className="voice-panel" role="dialog" aria-labelledby="voice-privacy-heading">
          <h3 id="voice-privacy-heading" style={{ marginBottom: 8 }}>
            {t.micPrivacyTitle}
          </h3>
          <p>{t.micPrivacyBody}</p>
          <div className="chat-actions-row">
            <button
              type="button"
              id="voice-allow-start"
              className="btn btn-teal"
              onClick={startListening}
            >
              <MicIcon size={18} />
              {t.micAllowStart}
            </button>
            <button
              type="button"
              id="voice-cancel-consent"
              className="btn"
              onClick={() => setVoiceStage('idle')}
            >
              {t.micCancel}
            </button>
          </div>
        </div>
      )}

      {/* Active listening indicator */}
      {voiceStage === 'listening' && (
        <div className="voice-panel" role="status" aria-live="polite">
          <p style={{ fontWeight: 700, marginBottom: 8 }}>{t.micListening}</p>
          {voiceTranscript && (
            <p style={{ marginBottom: 10 }}>
              <strong>“{voiceTranscript}”</strong>
            </p>
          )}
          <button
            type="button"
            id="voice-stop-listening"
            className="btn btn-urgent"
            onClick={stopListening}
          >
            {t.micStopButton}
          </button>
        </div>
      )}

      {/* Editable transcript review before sending */}
      {voiceStage === 'review' && (
        <div className="voice-panel" role="region" aria-labelledby="voice-review-heading">
          <h3 id="voice-review-heading" style={{ marginBottom: 6 }}>
            {t.micReviewTitle}
          </h3>
          <label htmlFor="voice-transcript-edit" style={{ fontWeight: 700, display: 'block' }}>
            {t.micReviewLabel}
          </label>
          <textarea
            id="voice-transcript-edit"
            value={voiceTranscript}
            onChange={(e) => setVoiceTranscript(e.target.value)}
          />
          <div className="chat-actions-row">
            <button
              type="button"
              id="voice-review-submit"
              className="btn btn-primary"
              onClick={handleSubmitReviewedTranscript}
            >
              <SendIcon size={18} />
              {t.micReviewSubmit}
            </button>
            <button
              type="button"
              id="voice-review-retry"
              className="btn"
              onClick={startListening}
            >
              <MicIcon size={18} />
              {t.micReviewRetry}
            </button>
            <button
              type="button"
              id="voice-review-discard"
              className="btn btn-ghost"
              onClick={() => {
                setVoiceTranscript('')
                setVoiceStage('idle')
              }}
            >
              {t.micReviewDiscard}
            </button>
          </div>
        </div>
      )}

      {voiceError && (
        <p className="form-error" role="alert" style={{ marginBottom: 10 }}>
          <AlertIcon size={18} />
          <span>{voiceError}</span>
        </p>
      )}

      <form ref={formRef} className="composer-form" onSubmit={handleFormSubmit} noValidate>
        <div className="composer-input-wrap">
          <label htmlFor="chat-question-input" className="composer-heading-row">
            <MessageIcon size={20} />
            <span>{t.inputLabel}</span>
          </label>
          <input
            id="chat-question-input"
            type="text"
            className="composer-input"
            value={inputText}
            onFocus={handleInputFocus}
            onChange={(e) => {
              setInputText(e.target.value)
              if (inputError) setInputError(null)
            }}
            placeholder={t.inputPlaceholder}
            aria-invalid={Boolean(inputError)}
            aria-describedby={inputError ? 'chat-input-error' : undefined}
            autoComplete="off"
          />
          {inputError && (
            <span id="chat-input-error" className="form-error" role="alert">
              <AlertIcon size={18} />
              <span>{inputError}</span>
            </span>
          )}
        </div>

        <div className="composer-buttons">
          <button
            type="button"
            id="chat-mic-button"
            className={`btn ${voiceStage === 'listening' ? 'btn-urgent' : ''}`}
            onClick={handleMicButtonClick}
            aria-expanded={voiceStage !== 'idle'}
          >
            <MicIcon size={20} />
            {voiceStage === 'listening' ? t.micStopButton : t.micButton}
          </button>

          <button
            type="submit"
            id="chat-send-button"
            className="btn btn-primary"
          >
            <SendIcon size={20} />
            {t.sendButton}
          </button>
        </div>
      </form>
    </>
  )

  if (embedded) {
    return (
      <div
        className="chat-composer-embedded"
        role="region"
        aria-label={t.composerRegionLabel}
        data-testid="chat-composer"
      >
        {innerContent}
      </div>
    )
  }

  return (
    <div
      className="chat-composer-inline-card"
      role="region"
      aria-label={t.composerRegionLabel}
      data-testid="chat-composer"
    >
      {innerContent}
    </div>
  )
}
