import { useCallback, useEffect, useRef, useState } from 'react'
import { DEFAULT_LOCALE, getClinicalContent } from './content'
import type {
  AccessibilitySettings,
  ActiveView,
  ChatActionButton,
  ChatMessage,
  DisplayMode,
  EyeDropMedication,
  FollowUpAppointment,
  FontSizeOption,
  IntentId,
  PatientDemoState,
} from './content/types'
import {
  createDefaultAppointment,
  createDefaultMedications,
  getTodayDateKey,
  getTodaysScheduledDoses,
  loadAccessibilitySettings,
  loadPatientState,
  recordSelfReportedDose,
  removeSelfReportedDose,
  resetAllDemoData,
  saveAccessibilitySettings,
  savePatientState,
} from './data/storage'
import { processUserMessage, type ConversationContext } from './engine/nlu'
import {
  buildAppointmentIcs,
  buildMedicationRemindersIcs,
  triggerIcsDownload,
} from './utils/reminders'
import {
  isTtsSupported,
  pauseSpeech,
  resumeSpeech,
  speakText,
  stopSpeech,
  type SpeechStatus,
} from './utils/speech'
import { AboutSection } from './components/AboutSection'
import { AccessibilityToolbar } from './components/AccessibilityToolbar'
import { AppointmentView } from './components/AppointmentView'
import { ChatComposer } from './components/ChatComposer'
import { ChatPanel } from './components/ChatPanel'
import { ContactView } from './components/ContactView'
import { EyeDropsView } from './components/EyeDropsView'
import { GuidanceView } from './components/GuidanceView'
import {
  AlertIcon,
  BookGuidanceIcon,
  CalendarIcon,
  DropIcon,
  HomeIcon,
  InfoIcon,
  PhoneCareIcon,
  SunChecklistIcon,
} from './components/Icons'
import { CataractCareLogo } from './components/Logo'
import { RecoveryTodayView } from './components/RecoveryTodayView'
import { SettingsModal } from './components/SettingsModal'
import { UrgentHelpView } from './components/UrgentHelpView'

function createInitialWelcomeMessage(): ChatMessage {
  const bundle = getClinicalContent(DEFAULT_LOCALE)
  return {
    id: `welcome-${DEFAULT_LOCALE}`,
    sender: 'bot',
    text: bundle.product.welcomeMessage,
    timestampIso: new Date().toISOString(),
  }
}

export function App() {
  const content = getClinicalContent(DEFAULT_LOCALE)
  const [settings, setSettings] = useState<AccessibilitySettings>(() =>
    loadAccessibilitySettings()
  )
  const [patientState, setPatientState] = useState<PatientDemoState>(() =>
    loadPatientState()
  )
  const [activeView, setActiveView] = useState<ActiveView>('home')
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createInitialWelcomeMessage(),
  ])
  const [context, setContext] = useState<ConversationContext>({
    lastIntent: null,
    lastTopicCategory: null,
  })
  const [speechStatus, setSpeechStatus] = useState<SpeechStatus>('idle')
  const [lastSpokenText, setLastSpokenText] = useState<string>('')
  const [politeAnnouncement, setPoliteAnnouncement] = useState<string>('')
  const [assertiveAnnouncement, setAssertiveAnnouncement] = useState<string>('')
  const [inAppReminderBanner, setInAppReminderBanner] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [resetDialogOpen, setResetDialogOpen] = useState(false)
  const [chatDoseConfirm, setChatDoseConfirm] = useState<{
    medicationId: string
    medicationName: string
    time: string
  } | null>(null)

  const mainHeadingRef = useRef<HTMLDivElement | null>(null)
  const ttsSupported = isTtsSupported()

  // Apply document accessibility attributes & persist settings
  useEffect(() => {
    document.documentElement.lang = content.locale
    document.documentElement.setAttribute('data-font-size', settings.fontSize)
    document.documentElement.setAttribute('data-display-mode', settings.displayMode)
    saveAccessibilitySettings(settings)
  }, [content.locale, settings])

  // Persist demonstration patient state locally
  useEffect(() => {
    savePatientState(patientState)
  }, [patientState])

  // Clean up speech synthesis on unmount
  useEffect(() => {
    return () => {
      stopSpeech()
    }
  }, [])

  // Optional in-tab reminder poller (strictly while page is open)
  useEffect(() => {
    if (!patientState.reminders.browserRemindersEnabled || patientState.medications.length === 0) {
      return
    }

    const checkReminders = () => {
      const now = new Date()
      const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`
      const todayKey = getTodayDateKey(now)
      const slots = getTodaysScheduledDoses(patientState, todayKey)
      const due = slots.find((s) => s.time === currentHHMM && !s.isRecorded)
      if (!due) return

      const triggerKey = `${todayKey}__${due.medicationId}__${due.time}`
      if (patientState.reminders.lastTriggeredKey === triggerKey) return

      const alertText = `Eye drop reminder (${due.time}): ${due.medicationName} — ${due.dosageInstruction}`

      setInAppReminderBanner(alertText)
      setPoliteAnnouncement(alertText)

      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification('CataractCare', { body: alertText })
        } catch {
          // Fallback to on-screen banner already set above.
        }
      }

      setPatientState((prev) => ({
        ...prev,
        reminders: { ...prev.reminders, lastTriggeredKey: triggerKey },
      }))
    }

    const timer = window.setInterval(checkReminders, 30_000)
    return () => window.clearInterval(timer)
  }, [patientState])

  const announcePolite = useCallback((msg: string) => {
    setPoliteAnnouncement('')
    window.setTimeout(() => setPoliteAnnouncement(msg), 20)
  }, [])

  const announceAssertive = useCallback((msg: string) => {
    setAssertiveAnnouncement('')
    window.setTimeout(() => setAssertiveAnnouncement(msg), 20)
  }, [])

  const handleSpeakText = useCallback(
    (text: string) => {
      if (!ttsSupported || !text.trim()) return
      setLastSpokenText(text)
      const started = speakText(text, content.locale, {
        onStart: () => setSpeechStatus('speaking'),
        onEnd: () => setSpeechStatus('idle'),
        onError: () => setSpeechStatus('idle'),
      })
      if (started) {
        setSpeechStatus('speaking')
      }
    },
    [content.locale, ttsSupported]
  )

  const handlePauseOrResume = () => {
    if (speechStatus === 'speaking') {
      pauseSpeech()
      setSpeechStatus('paused')
    } else if (speechStatus === 'paused') {
      resumeSpeech()
      setSpeechStatus('speaking')
    }
  }

  const handleStopSpeech = () => {
    stopSpeech()
    setSpeechStatus('idle')
  }

  const handleReplaySpeech = () => {
    if (lastSpokenText) {
      handleSpeakText(lastSpokenText)
    }
  }

  const handlePlayLatestReply = () => {
    const latestBot = [...messages].reverse().find((m) => m.sender === 'bot')
    if (latestBot) {
      handleSpeakText(latestBot.text)
    }
  }

  const handleChangeFontSize = (fontSize: FontSizeOption) => {
    setSettings((prev) => ({ ...prev, fontSize }))
    announcePolite(
      `${content.accessibilityToolbar.fontSizeLabel}: ${content.accessibilityToolbar.fontSizes[fontSize]}`
    )
  }

  const handleChangeDisplayMode = (displayMode: DisplayMode) => {
    setSettings((prev) => ({ ...prev, displayMode }))
    announcePolite(
      `${content.accessibilityToolbar.displayModeLabel}: ${content.accessibilityToolbar.displayModes[displayMode]}`
    )
  }

  const handleToggleAutoRead = () => {
    setSettings((prev) => {
      const next = !prev.autoReadAloud
      announcePolite(`${content.accessibilityToolbar.autoReadLabel}: ${next ? 'On' : 'Off'}`)
      return { ...prev, autoReadAloud: next }
    })
  }

  const handleConfirmResetDemo = () => {
    const fresh = resetAllDemoData()
    setPatientState(fresh)
    setContext({ lastIntent: null, lastTopicCategory: null })
    setMessages([createInitialWelcomeMessage()])
    setInAppReminderBanner(null)
    setResetDialogOpen(false)
    setSettingsOpen(false)
    setActiveView('home')
    announcePolite(content.accessibilityToolbar.resetDemoDone)
  }

  const handleNavigate = (view: ActiveView) => {
    setActiveView(view)
    if (view === 'urgent') {
      announceAssertive(content.urgentScreen.heading)
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const handleUserMessage = (rawText: string) => {
    const trimmed = rawText.trim()
    if (!trimmed) return

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: 'user',
      text: trimmed,
      timestampIso: new Date().toISOString(),
    }

    const result = processUserMessage(trimmed, patientState, context, content.locale)

    setMessages((prev) => [...prev, userMsg, result.botMessage])
    setContext(result.nextContext)
    setActiveView('home')

    if (result.isUrgentOverride) {
      announceAssertive(content.chat.urgentOverrideBanner)
    } else {
      announcePolite(result.botMessage.text.slice(0, 180))
    }

    if (settings.autoReadAloud && ttsSupported) {
      handleSpeakText(result.botMessage.text)
    }
  }

  const handleOpenIntentInChat = (intentId: IntentId) => {
    const intent = content.intents[intentId]
    handleUserMessage(intent.title)
  }

  const handleConfirmRecordDose = (
    medicationId: string,
    time: string,
    fromChat = false
  ) => {
    const { nextState, alreadyRecorded } = recordSelfReportedDose(
      patientState,
      medicationId,
      time
    )
    setPatientState(nextState)

    const feedback = alreadyRecorded
      ? content.chat.doseAlreadyRecorded
      : content.chat.doseRecordedSuccess

    announcePolite(feedback)

    if (fromChat) {
      const botFeedback: ChatMessage = {
        id: `bot-dose-${Date.now()}`,
        sender: 'bot',
        text: feedback,
        timestampIso: new Date().toISOString(),
        intentIds: ['I3'],
      }
      setMessages((prev) => [...prev, botFeedback])
    }
  }

  const handleRemoveRecordedDose = (slotId: string) => {
    setPatientState((prev) => removeSelfReportedDose(prev, slotId))
  }

  const handleTriggerChatAction = (action: ChatActionButton) => {
    switch (action.actionType) {
      case 'send-prompt':
        if (action.payload) handleUserMessage(action.payload)
        break
      case 'open-view':
        if (action.payload) handleNavigate(action.payload as ActiveView)
        break
      case 'open-reminders':
        handleNavigate('eye-drops')
        break
      case 'confirm-dose':
        if (action.doseMeta) {
          setChatDoseConfirm(action.doseMeta)
        }
        break
      case 'download-ics':
        if (action.payload === 'appointment' && patientState.appointment) {
          triggerIcsDownload(
            'cataractcare-follow-up-appointment.ics',
            buildAppointmentIcs(patientState.appointment)
          )
        } else if (patientState.medications.length > 0) {
          triggerIcsDownload(
            'cataractcare-eye-drop-reminders.ics',
            buildMedicationRemindersIcs(patientState.medications, getTodayDateKey())
          )
        }
        break
    }
  }

  const handleAddMedication = (med: Omit<EyeDropMedication, 'id' | 'isDemo'>) => {
    const newMed: EyeDropMedication = {
      ...med,
      id: `custom-drop-${Date.now()}`,
      isDemo: false,
    }
    setPatientState((prev) => ({
      ...prev,
      medications: [...prev.medications, newMed],
    }))
  }

  const handleRemoveMedication = (medicationId: string) => {
    setPatientState((prev) => ({
      ...prev,
      medications: prev.medications.filter((m) => m.id !== medicationId),
      doseLogs: prev.doseLogs.filter((l) => l.medicationId !== medicationId),
    }))
  }

  const handleClearAllMedications = () => {
    setPatientState((prev) => ({
      ...prev,
      medications: [],
      doseLogs: [],
    }))
    announcePolite(content.dashboard.noScheduleHeading)
  }

  const handleRestoreDemoMedications = () => {
    setPatientState((prev) => ({
      ...prev,
      medications: createDefaultMedications(),
    }))
  }

  const handleSaveAppointment = (appointment: FollowUpAppointment) => {
    setPatientState((prev) => ({ ...prev, appointment }))
    announcePolite(content.appointment.savedConfirmation)
  }

  const handleClearAppointment = () => {
    setPatientState((prev) => ({ ...prev, appointment: null }))
    announcePolite(content.appointment.clearedConfirmation)
  }

  const handleRestoreDemoAppointment = () => {
    setPatientState((prev) => ({
      ...prev,
      appointment: createDefaultAppointment(),
    }))
  }

  const renderNavIcon = (id: Exclude<ActiveView, 'home' | 'urgent'>) => {
    switch (id) {
      case 'recovery-today':
        return <SunChecklistIcon size={24} />
      case 'eye-drops':
        return <DropIcon size={24} />
      case 'guidance':
        return <BookGuidanceIcon size={24} />
      case 'appointment':
        return <CalendarIcon size={24} />
      case 'contact':
        return <PhoneCareIcon size={24} />
    }
  }

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        {content.navigation.skipToMain}
      </a>

      {/* Screen reader live announcers */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {politeAnnouncement}
      </div>
      <div className="sr-only" role="alert" aria-live="assertive" aria-atomic="true">
        {assertiveAnnouncement}
      </div>

      {/* Visible academic prototype disclaimer */}
      <div className="disclaimer-bar" role="region" aria-label="Clinical safety disclaimer">
        <div className="container">
          <p>{content.product.disclaimer}</p>
        </div>
      </div>

      {/* Simplified Persistent Accessibility Toolbar */}
      <AccessibilityToolbar
        content={content}
        settings={settings}
        ttsSupported={ttsSupported}
        speechStatus={speechStatus}
        hasSpokenText={Boolean(lastSpokenText)}
        onChangeFontSize={handleChangeFontSize}
        onChangeDisplayMode={handleChangeDisplayMode}
        onPlayLatest={handlePlayLatestReply}
        onPauseOrResume={handlePauseOrResume}
        onStopSpeech={handleStopSpeech}
        onReplaySpeech={handleReplaySpeech}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* Persistent Header with Logo, Product Name, Tagline, Main Menu, and Urgent Concern */}
      <header className="app-header">
        <div className="container header-inner">
          <button
            type="button"
            className="brand-block"
            onClick={() => handleNavigate('home')}
            aria-label={`${content.product.name} — ${content.navigation.mainMenu}`}
          >
            <CataractCareLogo size={46} />
            <span className="brand-text">
              <span className="brand-name">{content.product.name}</span>
              <span className="brand-tagline">{content.product.tagline}</span>
            </span>
          </button>

          <nav className="header-actions" aria-label="Primary actions">
            <button
              type="button"
              id="nav-main-menu"
              className={`btn ${activeView === 'home' ? 'btn-active' : ''}`}
              onClick={() => handleNavigate('home')}
            >
              <HomeIcon size={20} />
              {content.navigation.mainMenu}
            </button>

            <button
              type="button"
              id="persistent-urgent-btn"
              className="btn btn-urgent"
              onClick={() => handleNavigate('urgent')}
            >
              <AlertIcon size={20} />
              {content.navigation.urgentButton}
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" className="main-content" ref={mainHeadingRef} tabIndex={-1}>
        <div className="container">
          {/* In-app reminder banner if triggered while tab is open */}
          {inAppReminderBanner && (
            <div className="card card-warning" role="alert">
              <div className="card-header-row" style={{ marginBottom: 0 }}>
                <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <AlertIcon size={20} />
                  {inAppReminderBanner}
                </strong>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setInAppReminderBanner(null)}
                >
                  {content.dashboard.dismissLabel}
                </button>
              </div>
            </div>
          )}

          {/* Demonstration data warning shown wherever fictional patient information is displayed */}
          {(activeView === 'recovery-today' ||
            activeView === 'eye-drops' ||
            activeView === 'appointment') && (
            <div
              className="demo-pill-banner"
              role="note"
              data-testid="demo-data-warning"
            >
              <InfoIcon size={20} />
              <span>{content.product.demoBanner}</span>
            </div>
          )}

          {activeView === 'home' && (
            <>
              {/* Conversation area placed prominently near the top with welcome message & attached input */}
              <ChatPanel
                content={content}
                messages={messages}
                ttsSupported={ttsSupported}
                onSpeakText={handleSpeakText}
                onSelectPrompt={handleUserMessage}
                onTriggerAction={handleTriggerChatAction}
                onClearChat={() => {
                  setMessages([createInitialWelcomeMessage()])
                  setContext({ lastIntent: null, lastTopicCategory: null })
                }}
                footerSlot={
                  <ChatComposer
                    content={content}
                    onSubmitMessage={handleUserMessage}
                    onAnnounce={announcePolite}
                    embedded
                  />
                }
              />

              {/* Balanced responsive navigation cards directly beneath the conversation */}
              <section
                className="nav-cards-section"
                aria-labelledby="nav-cards-heading"
              >
                <h2 id="nav-cards-heading" className="section-sub-heading">
                  Explore your recovery support
                </h2>
                <nav aria-label={content.navigation.mainMenu}>
                  <div className="nav-cards-grid" data-testid="main-nav-cards">
                    {content.navigation.cards.map((card) => (
                      <button
                        key={card.id}
                        type="button"
                        id={`nav-card-${card.id}`}
                        className="nav-card"
                        onClick={() => handleNavigate(card.id)}
                      >
                        <span className="nav-card-header">
                          <span className="nav-card-icon">{renderNavIcon(card.id)}</span>
                          <span className="nav-card-title">{card.title}</span>
                        </span>
                        <p className="nav-card-desc">{card.description}</p>
                      </button>
                    ))}
                  </div>
                </nav>
              </section>
            </>
          )}

          {activeView === 'recovery-today' && (
            <RecoveryTodayView
              content={content}
              patientState={patientState}
              onUpdateSurgeryDate={(surgeryDate) =>
                setPatientState((prev) => ({ ...prev, surgeryDate }))
              }
              onConfirmRecordDose={(medId, time) => handleConfirmRecordDose(medId, time, false)}
              onRemoveRecordedDose={handleRemoveRecordedDose}
              onNavigate={handleNavigate}
              onAskQuestion={handleUserMessage}
            />
          )}

          {activeView === 'eye-drops' && (
            <EyeDropsView
              content={content}
              patientState={patientState}
              ttsSupported={ttsSupported}
              onSpeakText={handleSpeakText}
              onConfirmRecordDose={(medId, time) => handleConfirmRecordDose(medId, time, false)}
              onRemoveRecordedDose={handleRemoveRecordedDose}
              onAddMedication={handleAddMedication}
              onRemoveMedication={handleRemoveMedication}
              onClearAllMedications={handleClearAllMedications}
              onRestoreDemoMedications={handleRestoreDemoMedications}
              onToggleBrowserReminders={(enabled) =>
                setPatientState((prev) => ({
                  ...prev,
                  reminders: { ...prev.reminders, browserRemindersEnabled: enabled },
                }))
              }
              onAskQuestion={handleUserMessage}
            />
          )}

          {activeView === 'guidance' && (
            <GuidanceView
              content={content}
              ttsSupported={ttsSupported}
              onSpeakText={handleSpeakText}
              onOpenIntentInChat={handleOpenIntentInChat}
              onAskQuestion={handleUserMessage}
            />
          )}

          {activeView === 'appointment' && (
            <AppointmentView
              key={
                patientState.appointment
                  ? `${patientState.appointment.date}-${patientState.appointment.time}-${patientState.appointment.isDemo}`
                  : 'no-appointment'
              }
              content={content}
              appointment={patientState.appointment}
              onSaveAppointment={handleSaveAppointment}
              onClearAppointment={handleClearAppointment}
              onRestoreDemoAppointment={handleRestoreDemoAppointment}
            />
          )}

          {activeView === 'contact' && <ContactView content={content} />}

          {activeView === 'urgent' && (
            <UrgentHelpView
              content={content}
              ttsSupported={ttsSupported}
              onSpeakText={handleSpeakText}
              onReturnToMain={() => handleNavigate('home')}
            />
          )}

          {/* Non-overlapping inline question composer beneath sub-views */}
          {activeView !== 'home' && activeView !== 'urgent' && (
            <ChatComposer
              content={content}
              onSubmitMessage={handleUserMessage}
              onAnnounce={announcePolite}
            />
          )}
        </div>
      </main>

      {/* Footer with clearly labelled About section (project info, references, non-affiliation) */}
      <footer className="app-footer">
        <div className="container">
          <AboutSection content={content} />
        </div>
      </footer>

      {/* Settings Menu Dialog (Auto-read & Reset demonstration data) */}
      {settingsOpen && !resetDialogOpen && (
        <SettingsModal
          content={content}
          settings={settings}
          ttsSupported={ttsSupported}
          onToggleAutoRead={handleToggleAutoRead}
          onRequestResetDemo={() => setResetDialogOpen(true)}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* Reset Demonstration Data Confirmation Dialog */}
      {resetDialogOpen && (
        <div
          className="dialog-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
        >
          <div className="dialog-box">
            <h2 id="reset-dialog-title">{content.accessibilityToolbar.resetDemoLabel}</h2>
            <p>{content.accessibilityToolbar.resetDemoConfirm}</p>
            <div className="dialog-actions">
              <button
                type="button"
                id="confirm-reset-yes"
                className="btn btn-primary"
                onClick={handleConfirmResetDemo}
              >
                {content.accessibilityToolbar.resetDemoConfirmYes}
              </button>
              <button
                type="button"
                id="confirm-reset-no"
                className="btn"
                onClick={() => setResetDialogOpen(false)}
              >
                {content.dashboard.confirmNo}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Chat Dose Confirmation Dialog (prevents accidental duplicates from chat I3) */}
      {chatDoseConfirm && (
        <div
          className="dialog-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="chat-dose-confirm-title"
        >
          <div className="dialog-box">
            <h2 id="chat-dose-confirm-title">{content.dashboard.confirmDoseTitle}</h2>
            <p>{content.dashboard.confirmDoseQuestion}</p>
            <div className="card card-surface">
              <strong>
                {chatDoseConfirm.time} — {chatDoseConfirm.medicationName}
              </strong>
            </div>
            <div className="dialog-actions">
              <button
                type="button"
                id="chat-dose-confirm-yes"
                className="btn btn-teal"
                onClick={() => {
                  handleConfirmRecordDose(
                    chatDoseConfirm.medicationId,
                    chatDoseConfirm.time,
                    true
                  )
                  setChatDoseConfirm(null)
                }}
              >
                {content.dashboard.confirmYes}
              </button>
              <button
                type="button"
                id="chat-dose-confirm-no"
                className="btn"
                onClick={() => setChatDoseConfirm(null)}
              >
                {content.dashboard.confirmNo}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
