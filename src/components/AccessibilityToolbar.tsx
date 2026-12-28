import React from 'react'
import type {
  AccessibilitySettings,
  ClinicalContentBundle,
  DisplayMode,
  FontSizeOption,
} from '../content/types'
import type { SpeechStatus } from '../utils/speech'
import { CheckIcon, SettingsIcon, SpeakerIcon } from './Icons'

interface AccessibilityToolbarProps {
  content: ClinicalContentBundle
  settings: AccessibilitySettings
  ttsSupported: boolean
  speechStatus: SpeechStatus
  hasSpokenText: boolean
  onChangeFontSize: (size: FontSizeOption) => void
  onChangeDisplayMode: (mode: DisplayMode) => void
  onPlayLatest: () => void
  onPauseOrResume: () => void
  onStopSpeech: () => void
  onReplaySpeech: () => void
  onOpenSettings: () => void
}

const FONT_OPTIONS: FontSizeOption[] = ['standard', 'large', 'xlarge']
const DISPLAY_MODES: DisplayMode[] = ['soft-light', 'dark', 'high-contrast']

export const AccessibilityToolbar: React.FC<AccessibilityToolbarProps> = ({
  content,
  settings,
  ttsSupported,
  speechStatus,
  hasSpokenText,
  onChangeFontSize,
  onChangeDisplayMode,
  onPlayLatest,
  onPauseOrResume,
  onStopSpeech,
  onReplaySpeech,
  onOpenSettings,
}) => {
  const t = content.accessibilityToolbar

  return (
    <section
      className="a11y-toolbar"
      aria-label={t.regionLabel}
      data-testid="accessibility-toolbar"
    >
      <div className="container a11y-toolbar-inner">
        {/* Font Size */}
        <div className="a11y-group" role="group" aria-label={t.fontSizeLabel}>
          <span className="a11y-group-label">{t.fontSizeLabel}:</span>
          <div className="segmented-group">
            {FONT_OPTIONS.map((opt) => {
              const isSelected = settings.fontSize === opt
              return (
                <button
                  key={opt}
                  type="button"
                  id={`font-size-${opt}`}
                  className={`btn btn-sm ${isSelected ? 'btn-active' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => onChangeFontSize(opt)}
                >
                  {isSelected && <CheckIcon size={15} />}
                  {t.fontSizes[opt]}
                </button>
              )
            })}
          </div>
        </div>

        {/* Display Modes: Soft light, Dark, Black & white */}
        <div className="a11y-group" role="group" aria-label={t.displayModeLabel}>
          <span className="a11y-group-label">{t.displayModeLabel}:</span>
          <div className="segmented-group">
            {DISPLAY_MODES.map((mode) => {
              const isSelected = settings.displayMode === mode
              return (
                <button
                  key={mode}
                  type="button"
                  id={`display-mode-${mode}`}
                  className={`btn btn-sm ${isSelected ? 'btn-active' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => onChangeDisplayMode(mode)}
                >
                  {isSelected && <CheckIcon size={15} />}
                  {t.displayModes[mode]}
                </button>
              )
            })}
          </div>
        </div>

        {/* Compact grouped Read-Aloud & Secondary Audio Controls */}
        <div
          className="audio-control-cluster"
          role="group"
          aria-label={t.ttsLabel}
          data-testid="audio-control-cluster"
        >
          <button
            type="button"
            id="tts-play-latest"
            className="btn btn-sm btn-teal"
            disabled={!ttsSupported}
            onClick={onPlayLatest}
          >
            <SpeakerIcon size={17} />
            {t.playLabel}
          </button>

          <div
            className="audio-secondary-controls"
            role="group"
            aria-label="Audio playback controls"
          >
            <button
              type="button"
              id="tts-pause-resume"
              className="btn btn-sm"
              disabled={!ttsSupported || speechStatus === 'idle'}
              onClick={onPauseOrResume}
              aria-label={speechStatus === 'paused' ? 'Resume audio' : 'Pause audio'}
            >
              {speechStatus === 'paused' ? t.resumeLabel : t.pauseLabel}
            </button>

            <button
              type="button"
              id="tts-stop"
              className="btn btn-sm"
              disabled={!ttsSupported || speechStatus === 'idle'}
              onClick={onStopSpeech}
              aria-label="Stop audio"
            >
              {t.stopLabel}
            </button>

            <button
              type="button"
              id="tts-replay"
              className="btn btn-sm"
              disabled={!ttsSupported || !hasSpokenText}
              onClick={onReplaySpeech}
              aria-label="Replay audio"
            >
              {t.replayLabel}
            </button>
          </div>
        </div>

        {/* Settings button aligned with toolbar controls */}
        <div className="a11y-group">
          <button
            type="button"
            id="open-settings-menu"
            className="btn btn-sm"
            onClick={onOpenSettings}
            aria-haspopup="dialog"
          >
            <SettingsIcon size={18} />
            {t.settingsLabel}
          </button>
        </div>
      </div>

      {!ttsSupported && (
        <div className="container" style={{ marginTop: 6 }}>
          <p className="form-help" role="status" style={{ marginBottom: 0 }}>
            {t.ttsUnsupported}
          </p>
        </div>
      )}
    </section>
  )
}
