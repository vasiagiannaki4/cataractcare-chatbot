import React from 'react'
import type {
  AccessibilitySettings,
  ClinicalContentBundle,
} from '../content/types'
import { CheckIcon, ResetIcon, SettingsIcon, SpeakerIcon } from './Icons'

interface SettingsModalProps {
  content: ClinicalContentBundle
  settings: AccessibilitySettings
  ttsSupported: boolean
  onToggleAutoRead: () => void
  onRequestResetDemo: () => void
  onClose: () => void
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  content,
  settings,
  ttsSupported,
  onToggleAutoRead,
  onRequestResetDemo,
  onClose,
}) => {
  const t = content.accessibilityToolbar

  return (
    <div
      className="dialog-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-dialog-title"
      data-testid="settings-modal"
    >
      <div className="dialog-box">
        <div className="card-header-row" style={{ marginBottom: 8 }}>
          <h2 id="settings-dialog-title" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <SettingsIcon size={24} />
            {t.settingsTitle}
          </h2>
          <button
            type="button"
            id="close-settings-btn"
            className="btn btn-sm"
            onClick={onClose}
          >
            {t.settingsCloseLabel}
          </button>
        </div>

        {/* Auto-read audio preference */}
        <div className="dialog-section">
          <h3 style={{ marginBottom: 6 }}>{t.settingsAudioHeading}</h3>
          <p style={{ marginBottom: 12 }}>{t.settingsAudioHint}</p>
          <button
            type="button"
            id="toggle-auto-read"
            className={`btn ${settings.autoReadAloud ? 'btn-teal' : ''}`}
            aria-pressed={settings.autoReadAloud}
            disabled={!ttsSupported}
            onClick={onToggleAutoRead}
          >
            {settings.autoReadAloud ? <CheckIcon size={18} /> : <SpeakerIcon size={18} />}
            {t.autoReadLabel}: {settings.autoReadAloud ? 'On' : 'Off'}
          </button>
          {!ttsSupported && (
            <p className="form-help" style={{ marginTop: 8, marginBottom: 0 }}>
              {t.ttsUnsupported}
            </p>
          )}
        </div>

        {/* Demonstration data reset (moved out of main toolbar) */}
        <div className="dialog-section">
          <h3 style={{ marginBottom: 6 }}>{t.settingsDemoHeading}</h3>
          <p style={{ marginBottom: 12 }}>{t.settingsDemoHint}</p>
          <button
            type="button"
            id="reset-demo-data"
            className="btn btn-primary"
            onClick={onRequestResetDemo}
          >
            <ResetIcon size={18} />
            {t.resetDemoLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
