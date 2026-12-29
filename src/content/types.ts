/**
 * Supported clinical content locales.
 * The initial prototype ships with English (UK) only.
 * Additional locales may be registered once professionally translated
 * and clinically reviewed (see src/content/index.ts).
 */
export type SupportedLocale = 'en-GB'

export type FontSizeOption = 'standard' | 'large' | 'xlarge'

export type DisplayMode = 'soft-light' | 'dark' | 'high-contrast'

export type IntentId =
  | 'I1'
  | 'I2'
  | 'I3'
  | 'I4'
  | 'I5'
  | 'I6'
  | 'I7'
  | 'I8'
  | 'I9'
  | 'I10'
  | 'I11'
  | 'I12'
  | 'I13'
  | 'I14'
  | 'I15'
  | 'I16'
  | 'I17'
  | 'I18'
  | 'I19'

export type ActiveView =
  | 'home'
  | 'recovery-today'
  | 'eye-drops'
  | 'guidance'
  | 'appointment'
  | 'contact'
  | 'urgent'

export interface SourceReference {
  id: string
  label: string
  organization: string
  url: string
}

export interface IntentContent {
  id: IntentId
  category: 'medication' | 'recovery' | 'safety'
  title: string
  shortLabel: string
  summary: string
  body: string[]
  steps?: string[]
  afterStepsBody?: string[]
  safetyNote?: string
  sourceIds: string[]
  followUpPrompts: string[]
  priorityOphthalmologist?: boolean
  fastingMedicationFollowUp?: {
    title: string
    paragraphs: string[]
    safetyNote: string
    sourceIds: string[]
    followUpPrompts: string[]
  }
}

export interface ContactEntry {
  id: string
  category: 'urgent' | 'routine'
  name: string
  description: string
  phone?: string
  hours?: string
  address?: string
  url?: string
  urlLabel?: string
}

export interface ClinicalContentBundle {
  locale: SupportedLocale
  localeName: string
  contentVersion: string
  clinicalReviewStatus: 'academic_prototype_en_gb'
  product: {
    name: string
    subtitle: string
    tagline: string
    welcomeMessage: string
    disclaimer: string
    fallbackMessage: string
    ambiguousSymptomMessage: string
    noAffiliationNote: string
    notValidatedNote: string
    demoBanner: string
  }
  navigation: {
    skipToMain: string
    mainMenu: string
    urgentButton: string
    cards: {
      id: Exclude<ActiveView, 'home' | 'urgent'>
      title: string
      description: string
    }[]
  }
  accessibilityToolbar: {
    regionLabel: string
    fontSizeLabel: string
    fontSizes: Record<FontSizeOption, string>
    displayModeLabel: string
    displayModes: Record<DisplayMode, string>
    ttsLabel: string
    autoReadLabel: string
    playLabel: string
    pauseLabel: string
    resumeLabel: string
    stopLabel: string
    replayLabel: string
    ttsUnsupported: string
    settingsLabel: string
    settingsTitle: string
    settingsCloseLabel: string
    settingsAudioHeading: string
    settingsAudioHint: string
    settingsDemoHeading: string
    settingsDemoHint: string
    resetDemoLabel: string
    resetDemoConfirm: string
    resetDemoConfirmYes: string
    resetDemoDone: string
  }
  chat: {
    regionLabel: string
    composerRegionLabel: string
    inputLabel: string
    inputPlaceholder: string
    emptyInputError: string
    sendButton: string
    micButton: string
    micStopButton: string
    micUnsupported: string
    micPrivacyTitle: string
    micPrivacyBody: string
    micAllowStart: string
    micCancel: string
    micListening: string
    micPermissionDenied: string
    micGenericError: string
    micEmptyTranscriptError: string
    micReviewTitle: string
    micReviewLabel: string
    micReviewSubmit: string
    micReviewRetry: string
    micReviewDiscard: string
    readAloudMessage: string
    sourcePrefix: string
    quickPromptsHeading: string
    quickPrompts: string[]
    youLabel: string
    botLabel: string
    urgentOverrideBanner: string
    multiTopicHeader: string
    contextFollowUpNote: string
    confirmDosePrompt: string
    doseAlreadyRecorded: string
    doseRecordedSuccess: string
    noPrescriptionNotice: string
    missingAppointmentNotice: string
    clearChatLabel: string
  }
  dashboard: {
    heading: string
    demoTag: string
    recoveryDayLabel: string
    recoveryDayPrefix: string
    surgeryDateLabel: string
    surgeryDateHelp: string
    operatedEyeLabel: string
    nextDoseHeading: string
    noNextDose: string
    allDosesRecorded: string
    noScheduleHeading: string
    noScheduleBody: string
    checklistHeading: string
    selfReportedBadge: string
    unrecordedNote: string
    markRecordedButton: string
    recordedButton: string
    undoRecordButton: string
    confirmDoseTitle: string
    confirmDoseQuestion: string
    confirmYes: string
    confirmNo: string
    goldenRulesHeading: string
    appointmentSummaryHeading: string
    manageAppointmentLink: string
    urgentCardHeading: string
    urgentCardBody: string
    toggleEmptyScheduleLabel: string
    restoreDemoScheduleLabel: string
    addDropHeading: string
    dropNameLabel: string
    dropEyeLabel: string
    dropTimesLabel: string
    dropNotesLabel: string
    addDropButton: string
    removeDropButton: string
    dropNameError: string
    dropTimesError: string
    scheduleDisclaimer: string
    dismissLabel: string
  }
  reminders: {
    heading: string
    honestWarningTitle: string
    honestWarningBody: string
    enableBrowserLabel: string
    disableBrowserLabel: string
    notificationUnsupported: string
    notificationDenied: string
    notificationActive: string
    downloadCalendarButton: string
    phoneAlarmHeading: string
    phoneAlarmTips: string[]
  }
  appointment: {
    heading: string
    notConnectedNotice: string
    demoBadge: string
    editHeading: string
    dateLabel: string
    timeLabel: string
    locationLabel: string
    clinicianLabel: string
    notesLabel: string
    saveButton: string
    clearButton: string
    restoreDemoButton: string
    validationError: string
    savedConfirmation: string
    clearedConfirmation: string
    missingHeading: string
    missingBody: string
    reminderToggleLabel: string
    downloadIcsButton: string
  }
  urgentScreen: {
    heading: string
    subheading: string
    doNotWaitBanner: string
    noDiagnosisNote: string
    symptomsHeading: string
    symptoms: string[]
    contactsHeading: string
    returnToChat: string
  }
  contactsScreen: {
    heading: string
    notMonitoredNotice: string
    urgentSectionHeading: string
    routineSectionHeading: string
    officialContactPageLabel: string
  }
  guidanceScreen: {
    heading: string
    priorityNote: string
    priorityBadge: string
    askInChatButton: string
    readAloudButton: string
    filterAll: string
    filterMedication: string
    filterRecovery: string
    filterSafety: string
  }
  goldenRules: {
    id: string
    title: string
    detail: string
    intentId: IntentId
  }[]
  sources: Record<string, SourceReference>
  contacts: ContactEntry[]
  intents: Record<IntentId, IntentContent>
}

export interface EyeDropMedication {
  id: string
  name: string
  purpose: string
  eye: string
  dosageInstruction: string
  times: string[] // HH:mm format
  isDemo: boolean
}

export interface DoseLogEntry {
  id: string // `${dateKey}__${medicationId}__${time}`
  dateKey: string // YYYY-MM-DD
  medicationId: string
  time: string
  recordedAtIso: string
  selfReported: true
}

export interface FollowUpAppointment {
  date: string // YYYY-MM-DD
  time: string // HH:mm
  location: string
  clinicianOrClinic: string
  notes: string
  reminderEnabled: boolean
  isDemo: boolean
}

export interface ReminderSettings {
  browserRemindersEnabled: boolean
  enabledTimes: string[]
  lastTriggeredKey?: string
}

export interface AccessibilitySettings {
  fontSize: FontSizeOption
  displayMode: DisplayMode
  autoReadAloud: boolean
}

export interface PatientDemoState {
  surgeryDate: string // YYYY-MM-DD
  operatedEye: string
  medications: EyeDropMedication[]
  doseLogs: DoseLogEntry[]
  reminders: ReminderSettings
  appointment: FollowUpAppointment | null
  isDemoData: boolean
}

export interface ChatActionButton {
  id: string
  label: string
  actionType:
    | 'send-prompt'
    | 'open-view'
    | 'confirm-dose'
    | 'open-reminders'
    | 'download-ics'
  payload?: string
  doseMeta?: {
    medicationId: string
    medicationName: string
    time: string
  }
}

export interface ChatMessage {
  id: string
  sender: 'user' | 'bot'
  text: string
  timestampIso: string
  intentIds?: IntentId[]
  isUrgent?: boolean
  isFallback?: boolean
  isAmbiguousCaution?: boolean
  structuredSections?: {
    title: string
    paragraphs: string[]
    steps?: string[]
    afterStepsParagraphs?: string[]
    safetyNote?: string
    sourceIds: string[]
  }[]
  actions?: ChatActionButton[]
}
