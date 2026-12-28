import React, { useState } from 'react'
import type { ClinicalContentBundle, FollowUpAppointment } from '../content/types'
import { buildAppointmentIcs, triggerIcsDownload } from '../utils/reminders'
import { CalendarIcon } from './Icons'

interface AppointmentViewProps {
  content: ClinicalContentBundle
  appointment: FollowUpAppointment | null
  onSaveAppointment: (appointment: FollowUpAppointment) => void
  onClearAppointment: () => void
  onRestoreDemoAppointment: () => void
}

export const AppointmentView: React.FC<AppointmentViewProps> = ({
  content,
  appointment,
  onSaveAppointment,
  onClearAppointment,
  onRestoreDemoAppointment,
}) => {
  const [date, setDate] = useState(appointment?.date ?? '')
  const [time, setTime] = useState(appointment?.time ?? '10:30')
  const [location, setLocation] = useState(appointment?.location ?? '')
  const [clinicianOrClinic, setClinicianOrClinic] = useState(
    appointment?.clinicianOrClinic ?? ''
  )
  const [notes, setNotes] = useState(appointment?.notes ?? '')
  const [reminderEnabled, setReminderEnabled] = useState(
    appointment?.reminderEnabled ?? true
  )
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const a = content.appointment

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!date.trim() || !time.trim() || !location.trim()) {
      setErrorMessage(a.validationError)
      return
    }
    setErrorMessage(null)
    onSaveAppointment({
      date: date.trim(),
      time: time.trim(),
      location: location.trim(),
      clinicianOrClinic: clinicianOrClinic.trim() || 'Post-operative Cataract Review',
      notes: notes.trim(),
      reminderEnabled,
      isDemo: false,
    })
    setStatusMessage(a.savedConfirmation)
  }

  const handleClear = () => {
    onClearAppointment()
    setStatusMessage(a.clearedConfirmation)
    setErrorMessage(null)
  }

  const handleDownloadIcs = () => {
    if (!appointment) return
    const ics = buildAppointmentIcs(appointment)
    triggerIcsDownload('cataractcare-follow-up-appointment.ics', ics)
  }

  return (
    <section aria-labelledby="appointment-heading">
      <h1 id="appointment-heading">
        <CalendarIcon size={28} /> {a.heading}
      </h1>

      <div className="card card-warning" role="note">
        <p style={{ marginBottom: 0, fontWeight: 700 }}>{a.notConnectedNotice}</p>
      </div>

      {!appointment ? (
        <div className="card card-surface" data-testid="missing-appointment-panel">
          <h2>{a.missingHeading}</h2>
          <p>{a.missingBody}</p>
          <div className="chat-actions-row">
            <a
              href={content.sources.moorfields_contact.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn"
            >
              {content.contactsScreen.officialContactPageLabel}
            </a>
            <button
              type="button"
              className="btn btn-teal"
              onClick={onRestoreDemoAppointment}
            >
              {a.restoreDemoButton}
            </button>
          </div>
        </div>
      ) : (
        <div className="card card-surface">
          <div className="card-header-row">
            <h2 style={{ margin: 0 }}>
              {appointment.date} · {appointment.time}
            </h2>
            {appointment.isDemo && <span className="badge">{a.demoBadge}</span>}
          </div>
          <p>
            <strong>{appointment.clinicianOrClinic}</strong>
            <br />
            {appointment.location}
          </p>
          {appointment.notes && <p>{appointment.notes}</p>}

          <div className="chat-actions-row">
            <button
              type="button"
              id="download-appointment-ics"
              className="btn btn-teal"
              onClick={handleDownloadIcs}
            >
              {a.downloadIcsButton}
            </button>
            <button
              type="button"
              id="clear-appointment-btn"
              className="btn btn-ghost"
              onClick={handleClear}
            >
              {a.clearButton}
            </button>
          </div>
        </div>
      )}

      {/* Manual edit/entry form */}
      <div className="card">
        <h2>{a.editHeading}</h2>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="appt-date">{a.dateLabel}</label>
              <input
                id="appt-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="appt-time">{a.timeLabel}</label>
              <input
                id="appt-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="appt-location">{a.locationLabel}</label>
              <input
                id="appt-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Ophthalmology Outpatients (Fictional Clinic)"
              />
            </div>

            <div className="form-field">
              <label htmlFor="appt-clinician">{a.clinicianLabel}</label>
              <input
                id="appt-clinician"
                type="text"
                value={clinicianOrClinic}
                onChange={(e) => setClinicianOrClinic(e.target.value)}
                placeholder="e.g. Post-operative review"
              />
            </div>
          </div>

          <div className="form-field" style={{ marginTop: 14 }}>
            <label htmlFor="appt-notes">{a.notesLabel}</label>
            <textarea
              id="appt-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 10 }}>
            <input
              id="appt-reminder-toggle"
              type="checkbox"
              checked={reminderEnabled}
              onChange={(e) => setReminderEnabled(e.target.checked)}
              style={{ width: 22, height: 22 }}
            />
            <label htmlFor="appt-reminder-toggle" style={{ fontWeight: 600 }}>
              {a.reminderToggleLabel}
            </label>
          </div>

          {errorMessage && (
            <p className="form-error" role="alert" style={{ marginTop: 12 }}>
              {errorMessage}
            </p>
          )}

          {statusMessage && (
            <p role="status" style={{ marginTop: 12, fontWeight: 700, color: 'var(--color-teal)' }}>
              {statusMessage}
            </p>
          )}

          <div className="chat-actions-row" style={{ marginTop: 18 }}>
            <button type="submit" id="save-appointment-btn" className="btn btn-primary">
              {a.saveButton}
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}
