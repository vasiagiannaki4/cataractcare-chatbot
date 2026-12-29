import React, { useState } from 'react'
import type { ClinicalContentBundle, IntentId } from '../content/types'
import { BookGuidanceIcon, SpeakerIcon } from './Icons'

interface GuidanceViewProps {
  content: ClinicalContentBundle
  ttsSupported: boolean
  onSpeakText: (text: string) => void
  onOpenIntentInChat: (intentId: IntentId) => void
  onAskQuestion: (prompt: string) => void
}

type CategoryFilter = 'all' | 'medication' | 'recovery' | 'safety'

// Ordered with ophthalmologist-identified post-operative patient priorities first
const GUIDANCE_ORDER: IntentId[] = [
  'I8', // Vision recovery
  'I4', // Eye drop administration & prescribed quantity
  'I11', // Going outdoors & walking
  'I12', // Resuming exercise
  'I13', // Bending & lifting objects
  'I7', // Golden rules
  'I9', // Eye protection & sleeping
  'I10', // Personal hygiene
  'I14', // Driving & DVLA
  'I5', // Forgotten dose
  'I6', // Medication difficulties
  'I15', // Warning signs
]

export const GuidanceView: React.FC<GuidanceViewProps> = ({
  content,
  ttsSupported,
  onSpeakText,
  onOpenIntentInChat,
  onAskQuestion,
}) => {
  const [filter, setFilter] = useState<CategoryFilter>('all')
  const g = content.guidanceScreen
  const preOpIntent = content.intents.I19

  const items = GUIDANCE_ORDER.map((id) => content.intents[id]).filter((item) =>
    filter === 'all' ? true : item.category === filter
  )

  const preOpSpeakable = [
    preOpIntent.title,
    ...preOpIntent.body,
    ...(preOpIntent.steps ?? []),
    ...(preOpIntent.afterStepsBody ?? []),
  ].join(' ')

  return (
    <section aria-labelledby="guidance-heading">
      <h1 id="guidance-heading">
        <BookGuidanceIcon size={28} /> {g.heading}
      </h1>
      <p>{g.priorityNote}</p>

      <div className="filter-tabs" role="tablist" aria-label={g.heading}>
        {(
          [
            ['all', g.filterAll],
            ['recovery', g.filterRecovery],
            ['medication', g.filterMedication],
            ['safety', g.filterSafety],
          ] as [CategoryFilter, string][]
        ).map(([cat, label]) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={filter === cat}
            className={`btn btn-sm ${filter === cat ? 'btn-active' : ''}`}
            onClick={() => setFilter(cat)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="guidance-grid">
        {items.map((item) => {
          const speakable = [
            item.title,
            ...item.body,
            ...(item.steps ?? []),
            ...(item.afterStepsBody ?? []),
            item.safetyNote ?? '',
          ].join(' ')

          return (
            <article key={item.id} className="card" style={{ marginBottom: 0 }}>
              <div className="card-header-row" style={{ marginBottom: 10 }}>
                <h2 style={{ margin: 0, fontSize: '1.12rem' }}>{item.title}</h2>
                {item.priorityOphthalmologist && (
                  <span className="badge badge-teal">{g.priorityBadge}</span>
                )}
              </div>

              <p>{item.summary}</p>
              {item.body.slice(0, 2).map((p, idx) => (
                <p key={idx} style={{ fontSize: '0.94rem' }}>
                  {p}
                </p>
              ))}

              {item.safetyNote && (
                <div className="safety-callout" style={{ fontSize: '0.88rem' }}>
                  {item.safetyNote}
                </div>
              )}

              <div className="chat-actions-row">
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => onOpenIntentInChat(item.id)}
                >
                  {g.askInChatButton}
                </button>
                {ttsSupported && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onSpeakText(speakable)}
                  >
                    <SpeakerIcon size={16} />
                    {g.readAloudButton}
                  </button>
                )}
              </div>

              {item.sourceIds.length > 0 && (
                <div className="source-links">
                  <span>{content.chat.sourcePrefix}</span>
                  {item.sourceIds.map((srcId) => {
                    const src = content.sources[srcId]
                    if (!src) return null
                    return (
                      <a key={src.id} href={src.url} target="_blank" rel="noopener noreferrer">
                        {src.label}
                      </a>
                    )
                  })}
                </div>
              )}
            </article>
          )
        })}
      </div>

      {/* Supplementary Pre-operative Guidance Prompt (keeps Home interface uncluttered) */}
      <article
        className="card card-surface"
        style={{ marginTop: 20, marginBottom: 0 }}
        aria-labelledby="pre-op-guidance-heading"
        data-testid="pre-op-guidance-card"
      >
        <div className="card-header-row" style={{ marginBottom: 8 }}>
          <h2 id="pre-op-guidance-heading" style={{ margin: 0 }}>
            Before your surgery
          </h2>
          <span className="badge">Supplementary pre-operative guidance</span>
        </div>
        <p style={{ marginBottom: 12 }}>{preOpIntent.summary}</p>
        <div className="chat-actions-row" style={{ marginTop: 0 }}>
          <button
            type="button"
            id="guidance-prepare-surgery-btn"
            className="btn btn-primary"
            onClick={() => onAskQuestion('How do I prepare for surgery?')}
          >
            How do I prepare for surgery?
          </button>
          {ttsSupported && (
            <button
              type="button"
              className="btn"
              onClick={() => onSpeakText(preOpSpeakable)}
            >
              <SpeakerIcon size={18} />
              {g.readAloudButton}
            </button>
          )}
        </div>
        <div className="source-links">
          <span>{content.chat.sourcePrefix}</span>
          {preOpIntent.sourceIds.map((srcId) => {
            const src = content.sources[srcId]
            if (!src) return null
            return (
              <a key={src.id} href={src.url} target="_blank" rel="noopener noreferrer">
                {src.label}
              </a>
            )
          })}
        </div>
      </article>
    </section>
  )
}
