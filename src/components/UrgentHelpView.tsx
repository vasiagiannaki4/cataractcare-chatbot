import React from 'react'
import type { ClinicalContentBundle } from '../content/types'
import { AlertIcon, SpeakerIcon } from './Icons'

interface UrgentHelpViewProps {
  content: ClinicalContentBundle
  ttsSupported: boolean
  onSpeakText: (text: string) => void
  onReturnToMain: () => void
}

export const UrgentHelpView: React.FC<UrgentHelpViewProps> = ({
  content,
  ttsSupported,
  onSpeakText,
  onReturnToMain,
}) => {
  const u = content.urgentScreen
  const urgentContacts = content.contacts.filter((c) => c.category === 'urgent')

  const speakableUrgentText = [
    u.heading,
    u.subheading,
    u.doNotWaitBanner,
    ...u.symptoms,
    u.noDiagnosisNote,
  ].join(' ')

  return (
    <section aria-labelledby="urgent-screen-heading" data-testid="urgent-help-screen">
      <div className="card card-urgent">
        <div className="card-header-row">
          <span className="badge badge-urgent">
            <AlertIcon size={16} />
            {content.navigation.urgentButton}
          </span>
          {ttsSupported && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onSpeakText(speakableUrgentText)}
            >
              <SpeakerIcon size={16} />
              {content.guidanceScreen.readAloudButton}
            </button>
          )}
        </div>

        <h1 id="urgent-screen-heading" style={{ color: 'var(--color-urgent-text)' }}>
          {u.heading}
        </h1>
        <p style={{ fontWeight: 700 }}>{u.subheading}</p>

        <div className="urgent-banner-inline" role="alert">
          <AlertIcon size={20} />
          <span>
            <strong>URGENT:</strong> {u.doNotWaitBanner}
          </span>
        </div>

        <h2>{u.symptomsHeading}</h2>
        <ul style={{ paddingLeft: 22 }}>
          {u.symptoms.map((sym, idx) => (
            <li key={idx} style={{ marginBottom: 8, fontWeight: 600 }}>
              {sym}
            </li>
          ))}
        </ul>

        <div className="safety-callout" role="note">
          <span>
            <strong>Important:</strong> {u.noDiagnosisNote}
          </span>
        </div>
      </div>

      <div className="card">
        <h2>{u.contactsHeading}</h2>
        <div className="contacts-grid">
          {urgentContacts.map((entry) => (
            <article key={entry.id} className="contact-card contact-card-urgent">
              <h3 style={{ margin: 0, color: 'var(--color-urgent-text)' }}>{entry.name}</h3>
              <p style={{ marginBottom: 0 }}>{entry.description}</p>
              {entry.phone && (
                <a
                  href={`tel:${entry.phone.replace(/\s+/g, '')}`}
                  className="contact-phone"
                >
                  {entry.phone}
                </a>
              )}
              {entry.hours && <p style={{ margin: 0, fontSize: '0.9rem' }}>{entry.hours}</p>}
              {entry.address && (
                <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600 }}>{entry.address}</p>
              )}
              {entry.url && (
                <a href={entry.url} target="_blank" rel="noopener noreferrer">
                  {entry.urlLabel || entry.url}
                </a>
              )}
            </article>
          ))}
        </div>

        <div className="source-links" style={{ marginTop: 18 }}>
          <span>{content.chat.sourcePrefix}</span>
          <a
            href={content.sources.moorfields_ae.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {content.sources.moorfields_ae.label}
          </a>
          <a
            href={content.sources.nhs_cataract.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {content.sources.nhs_cataract.label}
          </a>
        </div>

        <div className="chat-actions-row" style={{ marginTop: 18 }}>
          <button type="button" className="btn btn-primary" onClick={onReturnToMain}>
            {u.returnToChat}
          </button>
        </div>
      </div>
    </section>
  )
}
