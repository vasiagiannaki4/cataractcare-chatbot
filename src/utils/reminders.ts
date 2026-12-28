import type { EyeDropMedication, FollowUpAppointment } from '../content/types'

function formatIcsDateTime(dateStr: string, timeStr: string): string {
  const cleanDate = dateStr.replace(/-/g, '')
  const [hh = '09', mm = '00'] = timeStr.split(':')
  return `${cleanDate}T${hh.padStart(2, '0')}${mm.padStart(2, '0')}00`
}

function escapeIcsText(input: string): string {
  return input
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n')
}

export function buildMedicationRemindersIcs(
  medications: EyeDropMedication[],
  startDateKey: string
): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CataractCare//Academic Prototype//EN',
    'CALSCALE:GREGORIAN',
  ]

  for (const med of medications) {
    for (const time of med.times) {
      const dtStart = formatIcsDateTime(startDateKey, time)
      const [h, m] = time.split(':').map(Number)
      const endMins = (h || 8) * 60 + (m || 0) + 10
      const endH = String(Math.floor(endMins / 60) % 24).padStart(2, '0')
      const endM = String(endMins % 60).padStart(2, '0')
      const dtEnd = formatIcsDateTime(startDateKey, `${endH}:${endM}`)

      lines.push(
        'BEGIN:VEVENT',
        `UID:cataractcare-${med.id}-${time.replace(':', '')}@local`,
        `DTSTART:${dtStart}`,
        `DTEND:${dtEnd}`,
        'RRULE:FREQ=DAILY;COUNT=28',
        `SUMMARY:${escapeIcsText(`Eye Drops: ${med.name}`)}`,
        `DESCRIPTION:${escapeIcsText(`${med.dosageInstruction} — ${med.eye}. Always verify against your written hospital discharge prescription.`)}`,
        'BEGIN:VALARM',
        'TRIGGER:-PT0M',
        'ACTION:DISPLAY',
        `DESCRIPTION:${escapeIcsText(`Time for ${med.name}`)}`,
        'END:VALARM',
        'END:VEVENT'
      )
    }
  }

  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

export function buildAppointmentIcs(appointment: FollowUpAppointment): string {
  const dtStart = formatIcsDateTime(appointment.date, appointment.time)
  const [h, m] = appointment.time.split(':').map(Number)
  const endMins = (h || 10) * 60 + (m || 0) + 45
  const endH = String(Math.floor(endMins / 60) % 24).padStart(2, '0')
  const endM = String(endMins % 60).padStart(2, '0')
  const dtEnd = formatIcsDateTime(appointment.date, `${endH}:${endM}`)

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CataractCare//Academic Prototype//EN',
    'BEGIN:VEVENT',
    `UID:cataractcare-appointment-${appointment.date}@local`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcsText(`Cataract Follow-Up: ${appointment.clinicianOrClinic}`)}`,
    `LOCATION:${escapeIcsText(appointment.location)}`,
    `DESCRIPTION:${escapeIcsText(appointment.notes || 'Post-operative cataract follow-up appointment (saved manually in CataractCare).')}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT60M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Upcoming cataract follow-up appointment in 1 hour',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
}

export function triggerIcsDownload(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function isBrowserNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isBrowserNotificationSupported()) return 'unsupported'
  if (Notification.permission === 'granted') return 'granted'
  if (Notification.permission === 'denied') return 'denied'
  try {
    return await Notification.requestPermission()
  } catch {
    return 'denied'
  }
}
