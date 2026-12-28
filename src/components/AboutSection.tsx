import React from 'react'
import type { ClinicalContentBundle } from '../content/types'
import { InfoIcon } from './Icons'

interface AboutSectionProps {
  content: ClinicalContentBundle
}

export const AboutSection: React.FC<AboutSectionProps> = ({ content }) => {
  const sourceList = Object.values(content.sources)

  return (
    <section className="about-section" aria-labelledby="about-cataractcare-heading">
      <details className="about-details" data-testid="about-section">
        <summary className="about-summary" id="about-cataractcare-heading">
          <InfoIcon size={20} />
          <span>About CataractCare, clinical references &amp; non-affiliation</span>
        </summary>

        <div className="about-body">
          <p>
            <strong>{content.product.name}</strong> — {content.product.subtitle}.{' '}
            {content.product.notValidatedNote}
          </p>
          <p style={{ fontWeight: 700 }}>{content.product.noAffiliationNote}</p>

          <h3 style={{ marginTop: 14, marginBottom: 8, fontSize: '1rem' }}>
            Verified clinical &amp; accessibility reference sources
          </h3>
          <ul className="about-sources-list">
            {sourceList.map((src) => (
              <li key={src.id}>
                <a href={src.url} target="_blank" rel="noopener noreferrer">
                  {src.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </details>
    </section>
  )
}
