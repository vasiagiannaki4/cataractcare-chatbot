import { DEFAULT_LOCALE, type SupportedLocale } from '../content'

export type SpeechStatus = 'idle' | 'speaking' | 'paused'

interface SpeechRecognitionAlternativeLike {
  transcript: string
}

interface SpeechRecognitionResultLike {
  isFinal: boolean
  0: SpeechRecognitionAlternativeLike
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>
}

interface SpeechRecognitionErrorEventLike {
  error: string
}

export interface SpeechRecognitionInstance {
  lang: string
  interimResults: boolean
  continuous: boolean
  maxAlternatives: number
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
  }
}

export function isTtsSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  )
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
}

export function createSpeechRecognition(
  locale: SupportedLocale = DEFAULT_LOCALE
): SpeechRecognitionInstance | null {
  if (!isSpeechRecognitionSupported()) return null
  const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!Ctor) return null
  const recognition = new Ctor()
  recognition.lang = locale
  recognition.interimResults = true
  recognition.continuous = false
  recognition.maxAlternatives = 1
  return recognition
}

export function speakText(
  text: string,
  locale: SupportedLocale = DEFAULT_LOCALE,
  callbacks: {
    onStart?: () => void
    onEnd?: () => void
    onError?: () => void
  } = {}
): boolean {
  if (!isTtsSupported() || !text.trim()) return false
  try {
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = locale
    utterance.rate = 0.94
    utterance.pitch = 1

    const voices = window.speechSynthesis.getVoices()
    const primaryPrefix = locale.split('-')[0].toLowerCase()
    const matchingVoice =
      voices.find((v) => v.lang.toLowerCase() === locale.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(primaryPrefix))
    if (matchingVoice) {
      utterance.voice = matchingVoice
    }

    utterance.onstart = () => callbacks.onStart?.()
    utterance.onend = () => callbacks.onEnd?.()
    utterance.onerror = () => callbacks.onError?.()

    window.speechSynthesis.speak(utterance)
    return true
  } catch {
    callbacks.onError?.()
    return false
  }
}

export function pauseSpeech(): void {
  if (!isTtsSupported()) return
  try {
    window.speechSynthesis.pause()
  } catch {
    // Ignore pause failures on engines that do not support pause.
  }
}

export function resumeSpeech(): void {
  if (!isTtsSupported()) return
  try {
    window.speechSynthesis.resume()
  } catch {
    // Ignore resume failures gracefully.
  }
}

export function stopSpeech(): void {
  if (!isTtsSupported()) return
  try {
    window.speechSynthesis.cancel()
  } catch {
    // Ignore cancel failures gracefully.
  }
}
