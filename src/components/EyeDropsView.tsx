import React, { useState } from 'react'
import type {
  ClinicalContentBundle,
  EyeDropMedication,
  PatientDemoState,
} from '../content/types'
import {
  getTodayDateKey,
  getTodaysScheduledDoses,
  type ScheduledDoseSlot,
} from '../data/storage'
import {
  buildMedicationRemindersIcs,
  isBrowserNotificationSupported,
  requestBrowserNotificationPermission,
  triggerIcsDownload,
} from '../utils/reminders'
import { CheckIcon, DropIcon, SpeakerIcon } from './Icons'

interface EyeDropsViewProps {
  content: ClinicalContentBundle
  patientState: PatientDemoState
  ttsSupported: boolean
  onSpeakText: (text: string) => void
  onConfirmRecordDose: (medicationId: string, time: string) => void
  onRemoveRecordedDose: (slotId: string) => void
  onAddMedication: (med: Omit<EyeDropMedication, 'id' | 'isDemo'>) => void
  onRemoveMedication: (medicationId: string) => void
  onClearAllMedications: () => void
  onRestoreDemoMedications: () => void
  onToggleBrowserReminders: (enabled: boolean) => void
  onAskQuestion: (prompt: string) => void
}

export const EyeDropsView: React.FC<EyeDropsViewProps> = ({
  content,
  patientState,
  ttsSupported,
  onSpeakText,
  onConfirmRecordDose,
  onRemoveRecordedDose,
  onAddMedication,
  onRemoveMedication,
  onClearAllMedications,
  onRestoreDemoMedications,
  onToggleBrowserReminders,
  onAskQuestion,
}) => {
  const [pendingSlot, setPendingSlot] = useState<ScheduledDoseSlot | null>(null)
  const [name, setName] = useState('')
  const [eye, setEye] = useState(patientState.operatedEye)
  const [timesText, setTimesText] = useState('08:00, 20:00')
  const [notes, setNotes] = useState('1 drop (as written on discharge sheet)')
  const [formError, setFormError] = useState<string | null>(null)
  const [reminderStatus, setReminderStatus] = useState<string | null>(null)

  const d = content.dashboard
  const r = content.reminders
  const i4 = content.intents.I4
  const todayKey = getTodayDateKey()
  const slots = getTodaysScheduledDoses(patientState, todayKey)

  const handleAddDropSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const cleanName = name.trim()
    const parsedTimes = timesText
      .split(',')
      .map((s) => s.trim())
      .filter((t) => /^\d{2}:\d{2}$/.test(t))

    if (!cleanName) {
      setFormError(d.dropNameError)
      return
    }
    if (parsedTimes.length === 0) {
      setFormError(d.dropTimesError)
      return
    }

    setFormError(null)
    onAddMedication({
      name: cleanName,
      purpose: 'Manually added local schedule entry',
      eye: eye.trim() || patientState.operatedEye,
      dosageInstruction: notes.trim() || 'Follow discharge instructions',
      times: parsedTimes,
    })
    setName('')
  }

  const handleReminderToggle = async () => {
    if (patientState.reminders.browserRemindersEnabled) {
      onToggleBrowserReminders(false)
      setReminderStatus(null)
      return
    }
    if (!isBrowserNotificationSupported()) {
      onToggleBrowserReminders(true)
      setReminderStatus(r.notificationUnsupported)
      return
    }
    const perm = await requestBrowserNotificationPermission()
    if (perm === 'granted') {
      onToggleBrowserReminders(true)
      setReminderStatus(r.notificationActive)
    } else if (perm === 'unsupported') {
      onToggleBrowserReminders(true)
      setReminderStatus(r.notificationUnsupported)
    } else {
      onToggleBrowserReminders(false)
      setReminderStatus(r.notificationDenied)
    }
  }

  const handleDownloadIcs = () => {
    if (patientState.medications.length === 0) return
    const ics = buildMedicationRemindersIcs(patientState.medications, todayKey)
    triggerIcsDownload('cataractcare-eye-drop-reminders.ics', ics)
  }

  const administrationReadAloudText = [
    i4.title,
    ...i4.body,
    ...(i4.steps ?? []),
    i4.safetyNote ?? '',
  ].join(' ')

  return (
    <section aria-labelledby="eye-drops-heading">
      <div className="card-header-row">
        <h1 id="eye-drops-heading" style={{ margin: 0 }}>
          <DropIcon size={28} />{' '}
          {content.navigation.cards.find((c) => c.id === 'eye-drops')?.title}
        </h1>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {patientState.medications.length > 0 ? (
            <button
              type="button"
              id="clear-schedule-test-btn"
              className="btn btn-sm btn-ghost"
              onClick={onClearAllMedications}
            >
              {d.toggleEmptyScheduleLabel}
            </button>
          ) : (
            <button
              type="button"
              id="restore-demo-schedule-btn"
              className="btn btn-sm btn-teal"
              onClick={onRestoreDemoMedications}
            >
              {d.restoreDemoScheduleLabel}
            </button>
          )}
        </div>
      </div>

      {/* Saved Schedule */}
      <div className="card">
        <div className="card-header-row">
          <h2 style={{ margin: 0 }}>{content.intents.I1.title}</h2>
          {patientState.medications.some((m) => m.isDemo) && (
            <span className="badge">{d.demoTag}</span>
          )}
        </div>

        <p>{d.scheduleDisclaimer}</p>

        {patientState.medications.length === 0 ? (
          <div className="card card-warning" data-testid="missing-prescription-panel">
            <h3>{d.noScheduleHeading}</h3>
            <p>{d.noScheduleBody}</p>
            <button
              type="button"
              className="btn btn-teal"
              onClick={onRestoreDemoMedications}
            >
              {d.restoreDemoScheduleLabel}
            </button>
          </div>
        ) : (
          <ul className="dose-list">
            {patientState.medications.map((med) => (
              <li key={med.id} className="dose-item">
                <div className="dose-details">
                  <div className="dose-name">{med.name}</div>
                  <div className="dose-sub">
                    {med.eye} · {med.dosageInstruction}
                  </div>
                  <div className="dose-sub">
                    <strong>Times:</strong> {med.times.join(', ')}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={() => onRemoveMedication(med.id)}
                >
                  {d.removeDropButton}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Self-reported checklist */}
      {patientState.medications.length > 0 && (
        <div className="card">
          <div className="card-header-row">
            <h2 style={{ margin: 0 }}>{d.checklistHeading}</h2>
            <span className="badge badge-teal">{d.selfReportedBadge}</span>
          </div>
          <p className="safety-callout">{d.unrecordedNote}</p>
          <ul className="dose-list">
            {slots.map((slot) => (
              <li
                key={slot.id}
                className={`dose-item ${slot.isRecorded ? 'dose-item-recorded' : ''}`}
              >
                <span className="dose-time">{slot.time}</span>
                <div className="dose-details">
                  <div className="dose-name">{slot.medicationName}</div>
                  <div className="dose-sub">{slot.dosageInstruction}</div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {slot.isRecorded ? (
                    <>
                      <span className="badge badge-teal">
                        <CheckIcon size={16} /> {d.recordedButton}
                      </span>
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        onClick={() => onRemoveRecordedDose(slot.id)}
                      >
                        {d.undoRecordButton}
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="badge">Not yet logged</span>
                      <button
                        type="button"
                        className="btn btn-sm btn-teal"
                        onClick={() => setPendingSlot(slot)}
                      >
                        {d.markRecordedButton}
                      </button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Reminders Section (I2) */}
      <div className="card" id="reminders-section">
        <h2>{r.heading}</h2>
        <div className="card card-warning" style={{ marginBottom: 16 }}>
          <h3 style={{ marginBottom: 6 }}>{r.honestWarningTitle}</h3>
          <p style={{ marginBottom: 0 }}>{r.honestWarningBody}</p>
        </div>

        <div className="chat-actions-row" style={{ marginBottom: 16 }}>
          <button
            type="button"
            id="toggle-browser-reminders"
            className={`btn ${patientState.reminders.browserRemindersEnabled ? 'btn-teal' : 'btn-primary'}`}
            disabled={patientState.medications.length === 0}
            onClick={handleReminderToggle}
          >
            {patientState.reminders.browserRemindersEnabled
              ? r.disableBrowserLabel
              : r.enableBrowserLabel}
          </button>

          <button
            type="button"
            id="download-meds-ics"
            className="btn"
            disabled={patientState.medications.length === 0}
            onClick={handleDownloadIcs}
          >
            {r.downloadCalendarButton}
          </button>
        </div>

        {reminderStatus && (
          <p role="status" style={{ fontWeight: 700, color: 'var(--color-heading)' }}>
            {reminderStatus}
          </p>
        )}

        <h3>{r.phoneAlarmHeading}</h3>
        <ul style={{ paddingLeft: 20, marginBottom: 0 }}>
          {r.phoneAlarmTips.map((tip, idx) => (
            <li key={idx} style={{ marginBottom: 6 }}>
              {tip}
            </li>
          ))}
        </ul>
      </div>

      {/* Step-by-step eye drop administration guide (I4) */}
      <div className="card card-surface">
        <div className="card-header-row">
          <h2 style={{ margin: 0 }}>{i4.title}</h2>
          {ttsSupported && (
            <button
              type="button"
              id="read-drop-guide-btn"
              className="btn btn-teal"
              onClick={() => onSpeakText(administrationReadAloudText)}
            >
              <SpeakerIcon size={18} />
              {content.guidanceScreen.readAloudButton}
            </button>
          )}
        </div>

        {i4.body.map((p, idx) => (
          <p key={idx}>{p}</p>
        ))}

        {i4.steps && (
          <ol className="chat-steps">
            {i4.steps.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
        )}

        {i4.safetyNote && <div className="safety-callout">{i4.safetyNote}</div>}

        <div className="chat-actions-row">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onAskQuestion('I forgot my morning drops')}
          >
            {content.intents.I5.shortLabel}
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onAskQuestion('I cannot squeeze the bottle')}
          >
            {content.intents.I6.shortLabel}
          </button>
        </div>

        <div className="source-links">
          <span>{content.chat.sourcePrefix}</span>
          {i4.sourceIds.map((srcId) => {
            const src = content.sources[srcId]
            if (!src) return null
            return (
              <a key={src.id} href={src.url} target="_blank" rel="noopener noreferrer">
                {src.label}
              </a>
            )
          })}
        </div>
      </div>

      {/* Manual schedule addition form */}
      <div className="card">
        <h2>{d.addDropHeading}</h2>
        <form onSubmit={handleAddDropSubmit} noValidate>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="new-drop-name">{d.dropNameLabel}</label>
              <input
                id="new-drop-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Demonstration Drop C"
              />
            </div>

            <div className="form-field">
              <label htmlFor="new-drop-eye">{d.dropEyeLabel}</label>
              <input
                id="new-drop-eye"
                type="text"
                value={eye}
                onChange={(e) => setEye(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="new-drop-times">{d.dropTimesLabel}</label>
              <input
                id="new-drop-times"
                type="text"
                value={timesText}
                onChange={(e) => setTimesText(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="new-drop-notes">{d.dropNotesLabel}</label>
              <input
                id="new-drop-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          {formError && (
            <p className="form-error" role="alert" style={{ marginTop: 10 }}>
              {formError}
            </p>
          )}

          <div style={{ marginTop: 16 }}>
            <button type="submit" className="btn btn-primary">
              {d.addDropButton}
            </button>
          </div>
        </form>
      </div>

      {/* Confirmation dialog */}
      {pendingSlot && (
        <div
          className="dialog-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drops-confirm-dose-title"
        >
          <div className="dialog-box">
            <h2 id="drops-confirm-dose-title">{d.confirmDoseTitle}</h2>
            <p>{d.confirmDoseQuestion}</p>
            <div className="card card-surface">
              <strong>
                {pendingSlot.time} — {pendingSlot.medicationName}
              </strong>
              <div className="dose-sub">{pendingSlot.dosageInstruction}</div>
            </div>
            <div className="dialog-actions">
              <button
                type="button"
                className="btn btn-teal"
                onClick={() => {
                  onConfirmRecordDose(pendingSlot.medicationId, pendingSlot.time)
                  setPendingSlot(null)
                }}
              >
                <CheckIcon size={18} /> {d.confirmYes}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setPendingSlot(null)}
              >
                {d.confirmNo}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
