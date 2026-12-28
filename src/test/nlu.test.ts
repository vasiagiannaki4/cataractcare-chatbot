import { describe, expect, it } from 'vitest'
import { DEFAULT_LOCALE, getClinicalContent, SUPPORTED_LOCALES } from '../content'
import type { IntentId } from '../content/types'
import {
  createDefaultPatientState,
  recordSelfReportedDose,
} from '../data/storage'
import { processUserMessage } from '../engine/nlu'

const defaultState = createDefaultPatientState(new Date('2026-12-27T10:00:00Z'))

describe('CataractCare Content Registry (English UK only, structured for future locales)', () => {
  it('registers English (UK) only and contains no unvalidated clinical translations', () => {
    expect(DEFAULT_LOCALE).toBe('en-GB')
    expect(SUPPORTED_LOCALES).toEqual(['en-GB'])
    const content = getClinicalContent('en-GB')
    expect(content.locale).toBe('en-GB')
    expect(content.localeName).toBe('English (UK)')
    expect(Object.keys(content.intents)).toHaveLength(18)
  })
})

describe('CataractCare Rule-Based NLU Engine — All 18 Intents (3+ formulations each)', () => {
  const intentFormulations: Record<IntentId, string[]> = {
    I1: [
      'When should I take my drops?',
      'When is my next dose?',
      'Which drops are due today?',
    ],
    I2: [
      'Can you remind me to take my drops?',
      'I keep forgetting my medication',
      'Can I set an alarm for my eye drops?',
    ],
    I3: [
      'Have I taken my drops today?',
      'I have just used my drops',
      'Which doses have I recorded?',
    ],
    I4: [
      'How do I put my drops in?',
      'How many drops should I use?',
      'How should I use different eye drops?',
    ],
    I5: [
      'I forgot my morning drops',
      'Should I take another dose?',
      'I missed my medication',
    ],
    I6: [
      'I cannot squeeze the bottle',
      'I cannot read the medication label',
      'I am running out of eye drops',
    ],
    I7: [
      'Show me the daily golden rules',
      'What are the recovery rules I should follow every day?',
      'What are the dos and donts during recovery?',
    ],
    I8: [
      'When will I get my vision back?',
      'How long will my vision remain blurry?',
      'How long does recovery take?',
    ],
    I9: [
      'Do I need to wear an eye shield while sleeping?',
      'Can I rub my eye if it itches?',
      'How should I protect my operated eye at night?',
    ],
    I10: [
      'Can I shower and wash my hair today?',
      'How do I keep soap and water out of my eye?',
      'When can I wear eye makeup or go swimming?',
    ],
    I11: [
      'When can I go outside for a walk?',
      'Is going outdoors in windy weather safe?',
      'Can I walk up stairs after cataract surgery?',
    ],
    I12: [
      'When can I go back to the gym?',
      'Can I resume playing sports or running?',
      'What physical exercise is safe right now?',
    ],
    I13: [
      'Can I bend down to pick something up?',
      'Is it safe to carry groceries and heavy shopping bags?',
      'Can I lift heavy objects or do hoovering housework?',
    ],
    I14: [
      'When can I start driving again?',
      'What are the DVLA eyesight rules for driving?',
      'Can I drive my car this week?',
    ],
    I15: [
      'What warning signs should I watch for after cataract surgery?',
      'Which symptoms of complications should I look out for?',
      'When should I seek urgent eye help?',
    ],
    I16: [
      'I have an urgent concern',
      'My vision suddenly went dark and I have severe eye pain',
      'I am seeing new flashes of light and a dark curtain across my vision',
    ],
    I17: [
      'How do I contact my care team?',
      'What is the phone number for Moorfields hospital?',
      'Who can I call at the pharmacy or eye helpline?',
    ],
    I18: [
      'When is my follow-up appointment?',
      'How do I manage or reschedule my clinic review?',
      'I have not received my follow-up booking letter',
    ],
  }

  for (const [intentId, prompts] of Object.entries(intentFormulations) as [
    IntentId,
    string[],
  ][]) {
    it(`recognises ${intentId} across at least 3 distinct formulations`, () => {
      expect(prompts.length).toBeGreaterThanOrEqual(3)
      for (const prompt of prompts) {
        const result = processUserMessage(prompt, defaultState)
        expect(
          result.matchedIntents,
          `Expected "${prompt}" to match ${intentId}, got [${result.matchedIntents.join(', ')}]`
        ).toContain(intentId)
        expect(result.isFallback).toBe(false)
      }
    })
  }

  it('recognises common UK phrasing (optician, chemist, eye pad, hoovering)', () => {
    expect(
      processUserMessage('When should I see my optician for new glasses?', defaultState)
        .matchedIntents
    ).toContain('I8')
    expect(
      processUserMessage('Can the chemist help with a drop aid?', defaultState).matchedIntents
    ).toContain('I6')
    expect(
      processUserMessage('When can I take off my eye pad?', defaultState).matchedIntents
    ).toContain('I9')
    expect(
      processUserMessage('Is hoovering allowed this week?', defaultState).matchedIntents
    ).toContain('I13')
  })
})

describe('Clinical Safety Architecture & Edge Cases', () => {
  it('overrides routine conversation branches when an urgent concern appears alongside multiple concerns', () => {
    const multiUrgentQueries = [
      'When can I drive and go for a walk? Also my vision is getting worse and my eye has severe pain',
      'Can I wash my hair today? By the way I just noticed new flashes and floaters',
      'When is my next eye drop due? My eye is very red, swollen, and leaking yellow pus discharge',
      'How long does recovery take? There is a dark shadow moving across my vision',
    ]

    for (const query of multiUrgentQueries) {
      const result = processUserMessage(query, defaultState)
      expect(result.isUrgentOverride).toBe(true)
      expect(result.matchedIntents).toEqual(['I16'])
      expect(result.botMessage.isUrgent).toBe(true)
      expect(result.botMessage.text).not.toMatch(/you are safe|nothing to worry about/i)
    }
  })

  it('handles multiple routine concerns in a single message', () => {
    const result = processUserMessage(
      'Can I wash my hair in the shower and go outside for a walk today?',
      defaultState
    )
    expect(result.isUrgentOverride).toBe(false)
    expect(result.matchedIntents).toContain('I10')
    expect(result.matchedIntents).toContain('I11')
    expect(result.botMessage.structuredSections?.length).toBeGreaterThanOrEqual(2)
  })

  it('responds with clinical caution rather than false reassurance for ambiguous symptoms', () => {
    const result = processUserMessage(
      'My eye feels weird today, is that normal?',
      defaultState
    )
    expect(result.isAmbiguousCaution).toBe(true)
    expect(result.botMessage.isAmbiguousCaution).toBe(true)
    expect(result.botMessage.text).toMatch(/cannot assess your eye/i)
    expect(result.botMessage.text).toMatch(/contact your surgical team/i)
  })

  it('returns the exact required safe fallback response for unsupported questions', () => {
    const enContent = getClinicalContent('en-GB')
    const unknownQueries = [
      'What is the weather forecast in London tomorrow?',
      'Can you prescribe me stronger antibiotics?',
      'Tell me how to bake sourdough bread',
    ]
    for (const q of unknownQueries) {
      const result = processUserMessage(q, defaultState)
      expect(result.isFallback).toBe(true)
      expect(result.botMessage.text).toBe(enContent.product.fallbackMessage)
    }
  })

  it('prevents unsupported medication changes (never recommends doubling doses)', () => {
    const result = processUserMessage(
      'I missed my morning drop — can I double my dose now?',
      defaultState
    )
    expect(result.matchedIntents).toContain('I5')
    expect(result.botMessage.text).toMatch(/Do not take an extra or double dose/i)
    expect(result.botMessage.text).toMatch(/pharmacist|surgical team/i)
  })

  it('never invents a prescription when no schedule is saved', () => {
    const emptyState = { ...defaultState, medications: [], doseLogs: [] }
    const result = processUserMessage('When should I take my drops?', emptyState)
    expect(result.matchedIntents).toContain('I1')
    expect(result.botMessage.text).toMatch(/No eye drop schedule is currently saved/i)
    expect(result.botMessage.text).toMatch(/discharge instructions/i)
  })

  it('directs patient to hospital appointments team when appointment details are missing', () => {
    const noApptState = { ...defaultState, appointment: null }
    const result = processUserMessage('When is my follow-up appointment?', noApptState)
    expect(result.matchedIntents).toContain('I18')
    expect(result.botMessage.text).toMatch(/not connected to hospital booking systems/i)
    expect(result.botMessage.text).toMatch(/appointments team/i)
  })

  it('supports conversational context for follow-up questions', () => {
    const turn1 = processUserMessage('When should I take my drops?', defaultState)
    expect(turn1.nextContext.lastIntent).toBe('I1')

    const turn2 = processUserMessage('I just took it', defaultState, turn1.nextContext)
    expect(turn2.usedContext).toBe(true)
    expect(turn2.matchedIntents).toContain('I3')

    const visionTurn = processUserMessage('When will my vision recover?', defaultState)
    const urgentFollowUp = processUserMessage(
      'What if it gets worse?',
      defaultState,
      visionTurn.nextContext
    )
    expect(urgentFollowUp.isUrgentOverride).toBe(true)
    expect(urgentFollowUp.matchedIntents).toEqual(['I16'])
  })

  it('prevents duplicate self-reported dose records in storage helper', () => {
    const first = recordSelfReportedDose(defaultState, 'demo-drop-a', '12:00', '2026-12-27')
    expect(first.alreadyRecorded).toBe(false)
    const second = recordSelfReportedDose(first.nextState, 'demo-drop-a', '12:00', '2026-12-27')
    expect(second.alreadyRecorded).toBe(true)
    expect(second.nextState.doseLogs.length).toBe(first.nextState.doseLogs.length)
  })
})
