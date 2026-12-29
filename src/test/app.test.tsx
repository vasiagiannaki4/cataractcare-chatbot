import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { STORAGE_KEYS } from '../data/storage'

describe('CataractCare UI, Display Modes, Accessibility, Medication Checklist & Persistence Tests', () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.removeAttribute('data-font-size')
    document.documentElement.removeAttribute('data-display-mode')
  })

  it('displays exact welcome message, disclaimer, concise five navigation cards, urgent button, prominent input label, and en-GB soft-light defaults', () => {
    render(<App />)

    expect(document.documentElement.lang).toBe('en-GB')
    expect(document.documentElement.getAttribute('data-display-mode')).toBe('soft-light')
    expect(document.documentElement.getAttribute('data-font-size')).toBe('standard')

    // Welcome message appears ONLY once, inside the main conversation area
    const chatPanel = screen.getByTestId('chat-panel')
    const welcomeMessages = screen.getAllByText(
      /Welcome to CataractCare\. I'm here to help you navigate your recovery following cataract surgery\. How can I help you today\?/i
    )
    expect(welcomeMessages).toHaveLength(1)
    expect(within(chatPanel).getByTestId('welcome-message')).toBeInTheDocument()

    // Compact grouped audio control cluster & About section present
    expect(screen.getByTestId('audio-control-cluster')).toBeInTheDocument()
    expect(screen.getByTestId('about-section')).toBeInTheDocument()
    expect(screen.queryByTestId('demo-data-warning')).not.toBeInTheDocument()

    expect(
      screen.getByText(
        /CataractCare is an academic prototype providing educational information and recovery support/i
      )
    ).toBeInTheDocument()

    // No language selector and Reset demonstration data is moved inside Settings menu
    expect(screen.queryByRole('button', { name: /Ελληνικά/i })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Reset demonstration data/i })
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Settings/i })).toBeInTheDocument()

    // Prominent visible conversational input attached directly inside conversation area
    expect(within(chatPanel).getByLabelText(/Ask CataractCare a question/i)).toBeInTheDocument()

    const navGrid = screen.getByTestId('main-nav-cards')
    const cards = within(navGrid).getAllByRole('button')
    expect(cards).toHaveLength(5)
    expect(navGrid).toHaveTextContent('My recovery today')
    expect(navGrid).toHaveTextContent("Recovery day, today's drops, and golden rules.")
    expect(navGrid).toHaveTextContent('My eye drops')
    expect(navGrid).toHaveTextContent('Recovery guidance')
    expect(navGrid).toHaveTextContent('My follow-up appointment')
    expect(navGrid).toHaveTextContent('Contact my care team')

    expect(screen.getByRole('button', { name: /I have an urgent concern/i })).toBeInTheDocument()
  })

  it('supports font enlargement up to 200% and all three display modes (Soft light, Dark, Black & white) with localStorage persistence', async () => {
    const user = userEvent.setup()
    render(<App />)

    expect(document.documentElement.getAttribute('data-display-mode')).toBe('soft-light')

    await user.click(screen.getByRole('button', { name: 'Extra-large' }))
    expect(document.documentElement.getAttribute('data-font-size')).toBe('xlarge')

    await user.click(screen.getByRole('button', { name: /^Dark$/i }))
    expect(document.documentElement.getAttribute('data-display-mode')).toBe('dark')

    await user.click(screen.getByRole('button', { name: /Black & white/i }))
    expect(document.documentElement.getAttribute('data-display-mode')).toBe('high-contrast')

    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.accessibility) || '{}')
    expect(saved.fontSize).toBe('xlarge')
    expect(saved.displayMode).toBe('high-contrast')

    await user.click(screen.getByRole('button', { name: /Soft light/i }))
    expect(document.documentElement.getAttribute('data-display-mode')).toBe('soft-light')
  })

  it('handles self-reported medication checklist confirmation, missing prescription testing, and Settings menu demo reset', async () => {
    const user = userEvent.setup()
    render(<App />)

    // Navigate to My recovery today — demonstration warning must be visible here
    await user.click(screen.getByRole('button', { name: /My recovery today/i }))
    expect(screen.getByTestId('demo-data-warning')).toBeInTheDocument()
    expect(screen.getByTestId('recovery-day-value')).toHaveTextContent(/Day 3/i)
    expect(
      screen.getByText(/An unrecorded dose does not necessarily mean a missed dose/i)
    ).toBeInTheDocument()
    expect(screen.getAllByText('Not yet logged').length).toBeGreaterThanOrEqual(1)

    // Click Record dose and confirm in modal
    const recordButtons = screen.getAllByRole('button', { name: 'Record dose' })
    const initialRecordButtonCount = recordButtons.length
    await user.click(recordButtons[0])

    const confirmBtn = screen.getByRole('button', { name: /Yes, record this dose/i })
    await user.click(confirmBtn)

    const updatedRecordButtons = screen.getAllByRole('button', { name: 'Record dose' })
    expect(updatedRecordButtons.length).toBe(initialRecordButtonCount - 1)

    // Navigate to My eye drops and test missing prescription state
    await user.click(screen.getByRole('button', { name: /^Main menu$/i }))
    await user.click(screen.getByRole('button', { name: /My eye drops/i }))
    await user.click(
      screen.getByRole('button', { name: /Test missing prescription state/i })
    )
    expect(screen.getByTestId('missing-prescription-panel')).toBeInTheDocument()

    // Open Settings menu -> Reset demonstration data -> confirm
    await user.click(screen.getByRole('button', { name: /Settings/i }))
    expect(screen.getByTestId('settings-modal')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Reset demonstration data/i }))
    await user.click(screen.getByRole('button', { name: /Yes, reset demonstration data/i }))

    // Verify restored back to home with demo schedule intact
    await user.click(screen.getByRole('button', { name: /My recovery today/i }))
    expect(screen.getByTestId('today-dose-checklist')).toBeInTheDocument()
  })

  it('shows accessible error on empty chat submit and triggers urgent override on concerning symptom', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /^Send$/i }))
    expect(screen.getByText(/Please enter a question/i)).toBeInTheDocument()

    const input = screen.getByLabelText(/Ask CataractCare a question/i)
    await user.type(input, 'When can I drive? Also my eye has severe pain and dark shadow')
    await user.click(screen.getByRole('button', { name: /^Send$/i }))

    expect(
      screen.getAllByText(/Urgent eye safety guidance — routine topics have been paused/i).length
    ).toBeGreaterThanOrEqual(1)
  })

  it('supports English (UK) Text-to-Speech play, pause, resume, stop, replay, and Settings auto-read toggle', async () => {
    const spokenUtterances: { lang: string; text: string }[] = []
    const speakMock = vi.fn((u: { lang: string; text: string }) => {
      spokenUtterances.push({ lang: u.lang, text: u.text })
    })
    const pauseMock = vi.fn()
    const resumeMock = vi.fn()
    const cancelMock = vi.fn()

    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        speak: speakMock,
        pause: pauseMock,
        resume: resumeMock,
        cancel: cancelMock,
        getVoices: () => [],
      },
    })

    class MockUtterance {
      text: string
      lang = ''
      rate = 1
      pitch = 1
      onstart: (() => void) | null = null
      onend: (() => void) | null = null
      onerror: (() => void) | null = null
      constructor(text: string) {
        this.text = text
      }
    }
    vi.stubGlobal('SpeechSynthesisUtterance', MockUtterance)

    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /Read reply/i }))
    expect(speakMock).toHaveBeenCalledTimes(1)
    expect(spokenUtterances[0].lang).toBe('en-GB')

    await user.click(screen.getByRole('button', { name: /Pause audio/i }))
    expect(pauseMock).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: /Resume audio/i }))
    expect(resumeMock).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: /Replay audio/i }))
    expect(speakMock).toHaveBeenCalledTimes(2)

    await user.click(screen.getByRole('button', { name: /Stop audio/i }))
    expect(cancelMock).toHaveBeenCalled()

    // Verify auto-read toggle inside Settings menu
    await user.click(screen.getByRole('button', { name: /Settings/i }))
    const autoReadBtn = screen.getByRole('button', { name: /Auto-read new replies aloud/i })
    await user.click(autoReadBtn)
    expect(autoReadBtn).toHaveAttribute('aria-pressed', 'true')

    vi.unstubAllGlobals()
  })

  it('gates English (UK) voice input behind privacy disclosure and requires transcript review before submission', async () => {
    let constructedCount = 0
    let configuredLang = ''
    const startSpy = vi.fn()

    class MockSpeechRecognition {
      lang = ''
      interimResults = true
      continuous = false
      maxAlternatives = 1
      onresult: ((e: unknown) => void) | null = null
      onerror: ((e: unknown) => void) | null = null
      onend: (() => void) | null = null
      start = () => {
        configuredLang = this.lang
        startSpy()
        this.onresult?.({
          results: [{ isFinal: true, 0: { transcript: 'How do I put my drops in' } }],
        })
        this.onend?.()
      }
      stop = vi.fn()
      abort = vi.fn()
      constructor() {
        constructedCount += 1
      }
    }

    Object.defineProperty(window, 'SpeechRecognition', {
      configurable: true,
      value: MockSpeechRecognition,
    })

    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /Voice input/i }))
    expect(screen.getByText(/Before you use voice input/i)).toBeInTheDocument()
    expect(constructedCount).toBe(0)

    await user.click(screen.getByRole('button', { name: /Start voice input/i }))
    expect(startSpy).toHaveBeenCalledTimes(1)
    expect(configuredLang).toBe('en-GB')

    const transcriptBox = screen.getByLabelText(/Recognised speech/i)
    expect(transcriptBox).toHaveValue('How do I put my drops in')

    await user.clear(transcriptBox)
    await user.type(transcriptBox, 'When can I drive again?')
    await user.click(screen.getByRole('button', { name: /Send this question/i }))

    expect(screen.getByRole('heading', { name: /Returning to driving/i })).toBeInTheDocument()
    expect(screen.getAllByText(/DVLA/i).length).toBeGreaterThanOrEqual(1)

    delete (window as unknown as Record<string, unknown>).SpeechRecognition
  })

  it('provides supplementary "How do I prepare for surgery?" button in Recovery guidance without overcrowding Home, and renders I19 with TTS, sources and fasting follow-up', async () => {
    const spokenUtterances: { lang: string; text: string }[] = []
    const speakMock = vi.fn((u: { lang: string; text: string }) => {
      spokenUtterances.push({ lang: u.lang, text: u.text })
    })
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        speak: speakMock,
        pause: vi.fn(),
        resume: vi.fn(),
        cancel: vi.fn(),
        getVoices: () => [],
      },
    })
    class MockUtterance {
      text: string
      lang = ''
      rate = 1
      pitch = 1
      onstart: (() => void) | null = null
      onend: (() => void) | null = null
      onerror: (() => void) | null = null
      constructor(text: string) {
        this.text = text
      }
    }
    vi.stubGlobal('SpeechSynthesisUtterance', MockUtterance)

    const user = userEvent.setup()
    render(<App />)

    // Home remains focused on the 5 post-operative navigation cards
    expect(screen.queryByRole('button', { name: /How do I prepare for surgery\?/i })).not.toBeInTheDocument()

    // Navigate to Recovery guidance
    await user.click(screen.getByRole('button', { name: /Recovery guidance/i }))
    const preOpCard = screen.getByTestId('pre-op-guidance-card')
    const prepareBtn = within(preOpCard).getByRole('button', {
      name: /How do I prepare for surgery\?/i,
    })
    expect(prepareBtn).toBeInTheDocument()

    // Clicking the button asks I19 in the chat panel
    await user.click(prepareBtn)

    const chatPanel = screen.getByTestId('chat-panel')
    expect(
      within(chatPanel).getByRole('heading', { name: /Preparing for your cataract surgery/i })
    ).toBeInTheDocument()
    expect(
      within(chatPanel).getByText(/Read the instructions provided by your surgical team\./i)
    ).toBeInTheDocument()
    expect(
      within(chatPanel).getByText(
        /Arrange transport home, as you should not drive yourself following surgery\./i
      )
    ).toBeInTheDocument()
    expect(
      within(chatPanel).getByText(
        /Always follow the specific instructions provided by your hospital\./i
      )
    ).toBeInTheDocument()

    // Verified NHS & Moorfields sources are displayed
    expect(within(chatPanel).getByRole('link', { name: /NHS — Cataract surgery/i })).toHaveAttribute(
      'href',
      'https://www.nhs.uk/tests-and-treatments/cataract-surgery/'
    )
    expect(
      within(chatPanel).getByRole('link', {
        name: /Moorfields Eye Hospital — Cataract: diagnosis and treatment/i,
      })
    ).toHaveAttribute(
      'href',
      'https://www.moorfields.nhs.uk/eye-conditions/cataract/diagnosis-and-treatment'
    )

    // TTS read-aloud control is available on the I19 reply and speaks the guidance in en-GB
    const readAloudButtons = within(chatPanel).getAllByRole('button', {
      name: /Read this message aloud/i,
    })
    expect(readAloudButtons.length).toBeGreaterThanOrEqual(2)
    await user.click(readAloudButtons[readAloudButtons.length - 1])
    expect(speakMock).toHaveBeenCalledTimes(1)
    expect(spokenUtterances[0].lang).toBe('en-GB')
    expect(spokenUtterances[0].text).toContain('Preparing for your cataract surgery')

    // Follow-up option for fasting/eating triggers dedicated pre-op fasting/medication response
    await user.click(
      within(chatPanel).getByRole('button', { name: /Can I eat before my operation\?/i })
    )
    expect(
      within(chatPanel).getByRole('heading', {
        name: /Eating, drinking and usual medication before cataract surgery/i,
      })
    ).toBeInTheDocument()
    expect(
      within(chatPanel).getByText(/Do not independently stop your usual medication/i)
    ).toBeInTheDocument()

    vi.unstubAllGlobals()
  })
})

