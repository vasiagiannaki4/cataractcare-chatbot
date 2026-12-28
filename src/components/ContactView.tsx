import React from 'react'
import type { ClinicalContentBundle } from '../content/types'
import { AlertIcon, PhoneCareIcon } from './Icons'

interface ContactViewProps {
  content: ClinicalContentBundle
}

export const ContactView: React.FC<ContactViewProps> = ({ content }) => {
  const c = content.contactsScreen
  const urgentContacts = content.contacts.filter((item) => item.category === 'urgent')
  const routineContacts = content.contacts.filter((item) => item.category === 'routine')

  return (
    <section aria-labelledby="contacts-heading">
      <h1 id="contacts-heading">
        <PhoneCareIcon size={28} /> {c.heading}
      </h1>

      <div className="card card-warning" role="note">
        <p style={{ marginBottom: 0, fontWeight: 700 }}>{c.notMonitoredNotice}</p>
      </div>

      {/* Urgent Eye Emergencies */}
      <div className="card">
        <h2 style={{ color: 'var(--color-urgent-text)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertIcon size={22} />
          <span>{c.urgentSectionHeading}</span>
        </h2>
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
      </div>

      {/* Routine Enquiries */}
      <div className="card">
        <h2>{c.routineSectionHeading}</h2>
        <div className="contacts-grid">
          {routineContacts.map((entry) => (
            <article key={entry.id} className="contact-card">
              <h3 style={{ margin: 0 }}>{entry.name}</h3>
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
              {entry.url && (
                <a href={entry.url} target="_blank" rel="noopener noreferrer">
                  {entry.urlLabel || entry.url}
                </a>
              )}
            </article>
          ))}
        </div>

        <div className="chat-actions-row" style={{ marginTop: 18 }}>
          <a
            href={content.sources.moorfields_contact.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
          >
            {c.officialContactPageLabel}
          </a>
        </div>
      </div>
    </section>
  )
}
