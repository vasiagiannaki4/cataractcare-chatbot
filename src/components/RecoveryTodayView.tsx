import React, { useState } from 'react'
import type {
  ActiveView,
  ClinicalContentBundle,
  PatientDemoState,
} from '../content/types'
import {
  calculateRecoveryDay,
  getNextUpcomingDose,
  getTodayDateKey,
  getTodaysScheduledDoses,
  type ScheduledDoseSlot,
} from '../data/storage'
import { AlertIcon, CalendarIcon, CheckIcon, DropIcon, InfoIcon } from './Icons'

interface RecoveryTodayViewProps {
  content: ClinicalContentBundle
  patientState: PatientDemoState
  onUpdateSurgeryDate: (date: string) => void
  onConfirmRecordDose: (medicationId: string, time: string) => void
  onRemoveRecordedDose: (slotId: string) => void
  onNavigate: (view: ActiveView) => void
  onAskQuestion: (prompt: string) => void
}

export const RecoveryTodayView: React.FC<RecoveryTodayViewProps> = ({
  content,
  patientState,
  onUpdateSurgeryDate,
  onConfirmRecordDose,
  onRemoveRecordedDose,
  onNavigate,
  onAskQuestion,
}) => {
  const [pendingSlot, setPendingSlot] = useState<ScheduledDoseSlot | null>(null)
  const d = content.dashboard
  const todayKey = getTodayDateKey()
  const recoveryDay = calculateRecoveryDay(patientState.surgeryDate)
  const slots = getTodaysScheduledDoses(patientState, todayKey)
  const nextDose = getNextUpcomingDose(slots)

  return (
    <section aria-labelledby="recovery-today-heading">
      <div className="recovery-day-banner">
        <div>
          <span className="badge" style={{ marginBottom: 8 }}>
            {d.demoTag}
          </span>
          <h1 id="recovery-today-heading" style={{ marginBottom: 6 }}>
            {d.heading}
          </h1>
          <p style={{ marginBottom: 0 }}>
            {d.operatedEyeLabel}: <strong>{patientState.operatedEye}</strong>
          </p>
        </div>

        <div style={{ textAlign: 'left' }}>
          <div style={{ fontSize: '0.9rem' }}>{d.recoveryDayLabel}</div>
          <div className="recovery-day-number" data-testid="recovery-day-value">
            {d.recoveryDayPrefix} {recoveryDay}
          </div>
        </div>
      </div>

      {/* Manually configured surgery date */}
      <div className="card card-surface">
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="surgery-date-input">{d.surgeryDateLabel}</label>
            <input
              id="surgery-date-input"
              type="date"
              value={patientState.surgeryDate}
              onChange={(e) => {
                if (e.target.value) onUpdateSurgeryDate(e.target.value)
              }}
            />
            <span className="form-help">{d.surgeryDateHelp}</span>
          </div>

          <div className="form-field">
            <span style={{ fontWeight: 700, color: 'var(--color-heading)' }}>
              {d.nextDoseHeading}
            </span>
            {patientState.medications.length === 0 ? (
              <p style={{ marginBottom: 0 }}>{d.noScheduleBody}</p>
            ) : nextDose ? (
              <div
                style={{
                  background: 'var(--color-card-bg)',
                  border: '2px solid var(--color-success-border)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '12px 14px',
                }}
              >
                <div style={{ fontWeight: 800, color: 'var(--color-teal-text)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <DropIcon size={18} />
                  <span>
                    {nextDose.time} — {nextDose.medicationName}
                  </span>
                </div>
                <div className="dose-sub">
                  {nextDose.dosageInstruction} ({nextDose.eye})
                </div>
              </div>
            ) : (
              <p style={{ marginBottom: 0, fontWeight: 600 }}>{d.allDosesRecorded}</p>
            )}
          </div>
        </div>
      </div>

      {/* Today's self-reported eye drop checklist */}
      <div className="card">
        <div className="card-header-row">
          <h2 style={{ margin: 0 }}>{d.checklistHeading}</h2>
          <span className="badge badge-teal">
            <InfoIcon size={15} /> {d.selfReportedBadge}
          </span>
        </div>

        <div className="safety-callout" role="note">
          <InfoIcon size={20} />
          <span>{d.unrecordedNote}</span>
        </div>

        {patientState.medications.length === 0 ? (
          <div className="card card-warning" style={{ marginTop: 14, marginBottom: 0 }}>
            <h3>{d.noScheduleHeading}</h3>
            <p>{d.noScheduleBody}</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onNavigate('eye-drops')}
            >
              {content.navigation.cards.find((c) => c.id === 'eye-drops')?.title}
            </button>
          </div>
        ) : (
          <ul className="dose-list" data-testid="today-dose-checklist">
            {slots.map((slot) => (
              <li
                key={slot.id}
                className={`dose-item ${slot.isRecorded ? 'dose-item-recorded' : ''}`}
              >
                <span className="dose-time">{slot.time}</span>
                <div className="dose-details">
                  <div className="dose-name">{slot.medicationName}</div>
                  <div className="dose-sub">
                    {slot.dosageInstruction} · {slot.eye}
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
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
        )}
      </div>

      {/* Daily Golden Rules + Follow-Up + Urgent Help */}
      <div className="two-col-grid">
        <div className="card">
          <h2>{d.goldenRulesHeading}</h2>
          <ul style={{ paddingLeft: 20, marginBottom: 0 }}>
            {content.goldenRules.map((rule) => (
              <li key={rule.id} style={{ marginBottom: 12 }}>
                <strong>{rule.title}:</strong> {rule.detail}{' '}
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  style={{ marginTop: 6 }}
                  onClick={() => onAskQuestion(content.intents[rule.intentId].title)}
                >
                  {content.guidanceScreen.askInChatButton}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <div className="card">
            <div className="card-header-row">
              <h2 style={{ margin: 0 }}>{d.appointmentSummaryHeading}</h2>
              <CalendarIcon size={22} />
            </div>
            {patientState.appointment ? (
              <>
                {patientState.appointment.isDemo && (
                  <span className="badge" style={{ marginBottom: 10 }}>
                    {content.appointment.demoBadge}
                  </span>
                )}
                <p>
                  <strong>
                    {patientState.appointment.date} · {patientState.appointment.time}
                  </strong>
                  <br />
                  {patientState.appointment.clinicianOrClinic}
                  <br />
                  {patientState.appointment.location}
                </p>
              </>
            ) : (
              <p>{content.appointment.missingBody}</p>
            )}
            <button
              type="button"
              className="btn"
              onClick={() => onNavigate('appointment')}
            >
              {d.manageAppointmentLink}
            </button>
          </div>

          <div className="card card-urgent">
            <h2 style={{ color: 'var(--color-urgent-text)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertIcon size={22} />
              <span>{d.urgentCardHeading}</span>
            </h2>
            <p>{d.urgentCardBody}</p>
            <button
              type="button"
              className="btn btn-urgent"
              onClick={() => onNavigate('urgent')}
            >
              <AlertIcon size={20} />
              {content.navigation.urgentButton}
            </button>
          </div>
        </div>
      </div>

      {/* Explicit dose confirmation modal */}
      {pendingSlot && (
        <div
          className="dialog-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dose-dialog-title"
        >
          <div className="dialog-box">
            <h2 id="confirm-dose-dialog-title">{d.confirmDoseTitle}</h2>
            <p>{d.confirmDoseQuestion}</p>
            <div className="card card-surface" style={{ marginBottom: 12 }}>
              <strong>
                {pendingSlot.time} — {pendingSlot.medicationName}
              </strong>
              <div className="dose-sub">{pendingSlot.dosageInstruction}</div>
              <div className="dose-sub">{pendingSlot.eye}</div>
            </div>
            <div className="dialog-actions">
              <button
                type="button"
                id="confirm-dose-yes"
                className="btn btn-teal"
                onClick={() => {
                  onConfirmRecordDose(pendingSlot.medicationId, pendingSlot.time)
                  setPendingSlot(null)
                }}
              >
                <CheckIcon size={18} />
                {d.confirmYes}
              </button>
              <button
                type="button"
                id="confirm-dose-no"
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
