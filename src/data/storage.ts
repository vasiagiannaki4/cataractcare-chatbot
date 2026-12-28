import type {
  AccessibilitySettings,
  DoseLogEntry,
  EyeDropMedication,
  FollowUpAppointment,
  PatientDemoState,
} from '../content/types'

export const STORAGE_KEYS = {
  patientState: 'cataractcare_demo_patient_state_v1',
  accessibility: 'cataractcare_accessibility_settings_v1',
} as const

export function getTodayDateKey(now: Date = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function offsetDateKey(daysOffset: number, baseDate: Date = new Date()): string {
  const d = new Date(baseDate)
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() + daysOffset)
  return getTodayDateKey(d)
}

export function calculateRecoveryDay(surgeryDateKey: string, today: Date = new Date()): number {
  const parts = surgeryDateKey.split('-').map(Number)
  if (parts.length !== 3 || parts.some(Number.isNaN)) return 0
  const surgery = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0)
  const current = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12, 0, 0)
  const diffMs = current.getTime() - surgery.getTime()
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24))
  return Math.max(0, diffDays)
}

export function createDoseLogId(dateKey: string, medicationId: string, time: string): string {
  return `${dateKey}__${medicationId}__${time}`
}

export function createDefaultMedications(): EyeDropMedication[] {
  return [
    {
      id: 'demo-drop-a',
      name: 'Demonstration Antibiotic Eye Drop (Example A)',
      purpose: 'Fictional demonstration antibiotic drop — check your own discharge prescription',
      eye: 'Right eye (Demonstration)',
      dosageInstruction: '1 drop (as written on fictional demo discharge sheet)',
      times: ['08:00', '12:00', '16:00', '20:00'],
      isDemo: true,
    },
    {
      id: 'demo-drop-b',
      name: 'Demonstration Anti-inflammatory Eye Drop (Example B)',
      purpose: 'Fictional demonstration anti-inflammatory drop — leave at least 5 minutes after Drop A',
      eye: 'Right eye (Demonstration)',
      dosageInstruction: '1 drop, 5 minutes after Drop A (fictional demo)',
      times: ['08:05', '12:05', '16:05', '20:05'],
      isDemo: true,
    },
  ]
}

export function createDefaultAppointment(baseDate: Date = new Date()): FollowUpAppointment {
  return {
    date: offsetDateKey(11, baseDate),
    time: '10:30',
    location: 'Day Surgery Ophthalmology Outpatients (Fictional Demonstration Clinic)',
    clinicianOrClinic: 'Post-operative Cataract Review (Demonstration)',
    notes: 'Bring your printed discharge sheet and eye drop bottles. Ask about resuming driving and updating glasses.',
    reminderEnabled: true,
    isDemo: true,
  }
}

export function createDefaultPatientState(baseDate: Date = new Date()): PatientDemoState {
  const todayKey = getTodayDateKey(baseDate)
  return {
    surgeryDate: offsetDateKey(-3, baseDate),
    operatedEye: 'Right eye (Demonstration)',
    medications: createDefaultMedications(),
    doseLogs: [
      {
        id: createDoseLogId(todayKey, 'demo-drop-a', '08:00'),
        dateKey: todayKey,
        medicationId: 'demo-drop-a',
        time: '08:00',
        recordedAtIso: new Date(baseDate.getTime() - 1000 * 60 * 60).toISOString(),
        selfReported: true,
      },
    ],
    reminders: {
      browserRemindersEnabled: false,
      enabledTimes: ['08:00', '12:00', '16:00', '20:00'],
    },
    appointment: createDefaultAppointment(baseDate),
    isDemoData: true,
  }
}

export function createDefaultAccessibilitySettings(): AccessibilitySettings {
  return {
    fontSize: 'standard',
    displayMode: 'soft-light',
    autoReadAloud: false,
  }
}

export function loadPatientState(): PatientDemoState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.patientState)
    if (!raw) return createDefaultPatientState()
    const parsed = JSON.parse(raw) as Partial<PatientDemoState>
    if (
      typeof parsed.surgeryDate !== 'string' ||
      !Array.isArray(parsed.medications) ||
      !Array.isArray(parsed.doseLogs)
    ) {
      return createDefaultPatientState()
    }
    return {
      surgeryDate: parsed.surgeryDate,
      operatedEye: parsed.operatedEye || 'Right eye (Demonstration)',
      medications: parsed.medications,
      doseLogs: parsed.doseLogs,
      reminders: parsed.reminders ?? {
        browserRemindersEnabled: false,
        enabledTimes: [],
      },
      appointment: parsed.appointment ?? null,
      isDemoData: parsed.isDemoData ?? true,
    }
  } catch {
    return createDefaultPatientState()
  }
}

export function savePatientState(state: PatientDemoState): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.patientState, JSON.stringify(state))
  } catch {
    // Storage quota or private mode failure handled gracefully without crashing.
  }
}

export function loadAccessibilitySettings(): AccessibilitySettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.accessibility)
    if (!raw) return createDefaultAccessibilitySettings()
    const parsed = JSON.parse(raw) as Partial<AccessibilitySettings> & {
      highContrast?: boolean
    }
    const displayMode =
      parsed.displayMode === 'dark' ||
      parsed.displayMode === 'high-contrast' ||
      parsed.displayMode === 'soft-light'
        ? parsed.displayMode
        : parsed.highContrast
          ? 'high-contrast'
          : 'soft-light'

    return {
      fontSize:
        parsed.fontSize === 'large' || parsed.fontSize === 'xlarge'
          ? parsed.fontSize
          : 'standard',
      displayMode,
      autoReadAloud: Boolean(parsed.autoReadAloud),
    }
  } catch {
    return createDefaultAccessibilitySettings()
  }
}

export function saveAccessibilitySettings(settings: AccessibilitySettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.accessibility, JSON.stringify(settings))
  } catch {
    // Ignore storage errors gracefully.
  }
}

export function resetAllDemoData(): PatientDemoState {
  const fresh = createDefaultPatientState()
  savePatientState(fresh)
  return fresh
}

export interface ScheduledDoseSlot {
  id: string
  medicationId: string
  medicationName: string
  eye: string
  dosageInstruction: string
  time: string
  isDemo: boolean
  isRecorded: boolean
  recordedAtIso?: string
}

export function getTodaysScheduledDoses(
  state: PatientDemoState,
  dateKey: string = getTodayDateKey()
): ScheduledDoseSlot[] {
  const logMap = new Map<string, DoseLogEntry>()
  for (const log of state.doseLogs) {
    if (log.dateKey === dateKey) {
      logMap.set(log.id, log)
    }
  }

  const slots: ScheduledDoseSlot[] = []
  for (const med of state.medications) {
    for (const time of med.times) {
      const slotId = createDoseLogId(dateKey, med.id, time)
      const existing = logMap.get(slotId)
      slots.push({
        id: slotId,
        medicationId: med.id,
        medicationName: med.name,
        eye: med.eye,
        dosageInstruction: med.dosageInstruction,
        time,
        isDemo: med.isDemo,
        isRecorded: Boolean(existing),
        recordedAtIso: existing?.recordedAtIso,
      })
    }
  }

  return slots.sort((a, b) => a.time.localeCompare(b.time))
}

export function getNextUpcomingDose(
  slots: ScheduledDoseSlot[],
  now: Date = new Date()
): ScheduledDoseSlot | null {
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  const unrecorded = slots.filter((slot) => !slot.isRecorded)
  if (unrecorded.length === 0) return null

  const upcoming = unrecorded.find((slot) => {
    const [h, m] = slot.time.split(':').map(Number)
    if (Number.isNaN(h) || Number.isNaN(m)) return false
    return h * 60 + m >= nowMinutes
  })

  return upcoming ?? unrecorded[0]
}

export function recordSelfReportedDose(
  state: PatientDemoState,
  medicationId: string,
  time: string,
  dateKey: string = getTodayDateKey()
): { nextState: PatientDemoState; alreadyRecorded: boolean } {
  const id = createDoseLogId(dateKey, medicationId, time)
  const exists = state.doseLogs.some((entry) => entry.id === id)
  if (exists) {
    return { nextState: state, alreadyRecorded: true }
  }

  const newEntry: DoseLogEntry = {
    id,
    dateKey,
    medicationId,
    time,
    recordedAtIso: new Date().toISOString(),
    selfReported: true,
  }

  return {
    nextState: {
      ...state,
      doseLogs: [...state.doseLogs, newEntry],
    },
    alreadyRecorded: false,
  }
}

export function removeSelfReportedDose(
  state: PatientDemoState,
  slotId: string
): PatientDemoState {
  return {
    ...state,
    doseLogs: state.doseLogs.filter((entry) => entry.id !== slotId),
  }
}
