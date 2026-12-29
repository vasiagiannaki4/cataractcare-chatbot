import { DEFAULT_LOCALE, getClinicalContent } from '../content'
import type {
  ChatActionButton,
  ChatMessage,
  ClinicalContentBundle,
  IntentId,
  PatientDemoState,
  SupportedLocale,
} from '../content/types'
import { getNextUpcomingDose, getTodayDateKey, getTodaysScheduledDoses } from '../data/storage'

export interface ConversationContext {
  lastIntent: IntentId | null
  lastTopicCategory: 'medication' | 'recovery' | 'safety' | null
}

export interface EngineResult {
  matchedIntents: IntentId[]
  isUrgentOverride: boolean
  isFallback: boolean
  isAmbiguousCaution: boolean
  usedContext: boolean
  nextContext: ConversationContext
  botMessage: ChatMessage
}

/**
 * Normalise user input for deterministic English (UK) rule matching.
 */
export function normalizeInput(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9\s'&-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Educational warning-sign query patterns (I15) — e.g. asking WHAT warning signs to look out for,
 * rather than reporting active urgent symptoms.
 */
const WARNING_SIGNS_EDUCATIONAL_PATTERNS: RegExp[] = [
  /\b(what|which)\b.*\b(warning signs?|red flags?|symptoms?|complications?|signs? of infection)\b/,
  /\bwarning signs?\b.*\b(watch|look|know|expect|check)\b/,
  /\b(signs?|symptoms?)\b.*\b(watch out|look out|worry about|be aware)\b/,
  /\bwhen should i (seek|get|call|go to)\b.*\b(urgent|emergency|a&e|help|doctor)\b/,
]

/**
 * STAGE 1: Clinical Safety / Urgent Red-Flag patterns (I16).
 * Evaluated BEFORE all routine intent matching. Overrides multi-concern messages.
 */
const URGENT_RED_FLAG_PATTERNS: RegExp[] = [
  // Direct urgent help requests
  /\b(i have an? urgent concern|urgent concern|need urgent help|eye emergency|medical emergency|go to a&e|need a&e|need emergency)\b/,
  // Sudden vision loss or worsening vision
  /\b(sudden|suddenly)\b.*\b(loss of vision|lost vision|vision loss|blind|blur|blurry|blurred|dark|black|cannot see|can't see|cant see|cloudy)\b/,
  /\b(vision|sight|eye)\b.*\b(getting worse|got worse|worsening|getting blurrier|more blurry|getting cloudier|more cloudy|deteriorat|deteriorating|fading|gone dark|went dark|went black|suddenly blurred|suddenly blurry|dropped)\b/,
  /\b(cannot see|can't see|cant see|lost my sight|lost my vision|going blind)\b/,
  // Severe or worsening eye pain
  /\b(severe|intense|terrible|horrible|awful|extreme|sharp|throbbing|unbearable|bad|worse|worsening|increasing)\b.*\b(pain|ache|hurting|hurts)\b/,
  /\b(pain|hurts|hurting|ache)\b.*\b(getting worse|worsening|severe|intense|unbearable|bad|increasing|really bad)\b/,
  /\b(my eye hurts badly|eye hurts a lot|lot of pain in my eye|very painful eye)\b/,
  // Increasing redness or swelling
  /\b(increasing|getting worse|worsening|very|extremely|severe|lot of)\b.*\b(red|redness|swollen|swelling|puffy)\b/,
  /\b(redness|swelling|swollen)\b.*\b(getting worse|worsening|increasing|spreading|bad)\b/,
  /\b(my eye is very red|eye is getting redder|eyelid is very swollen|eye is swollen shut)\b/,
  // New flashes or floaters
  /\b(new|sudden|suddenly|seeing|have|getting|lots of|more)\b.*\b(flash|flashes|flashing lights?|floater|floaters|cobwebs?|black spots?)\b/,
  /\b(flashes of light|flashing lights|shower of floaters|sudden floaters)\b/,
  // Dark curtain or shadow
  /\b(dark|black|grey|gray)\b.*\b(curtain|shadow|veil|patch|blind spot)\b/,
  /\b(curtain|shadow|veil)\b.*\b(across|over|in)\b.*\b(vision|sight|eye)\b/,
  // Unusual / sticky / pus discharge
  /\b(pus|yellow|green|thick|sticky|gunky|unusual|excessive|heavy)\b.*\b(discharge|oozing|fluid|matter|mucus)\b/,
  /\b(discharge)\b.*\b(yellow|green|thick|sticky|pus|unusual|excessive|worse)\b/,
  // Eye trauma / injury / hit
  /\b(hit|poked|knocked|scratched|bumped|injured|bleeding|blood in)\b.*\b(my eye|the eye|operated eye)\b/,
]

/**
 * Ambiguous symptom descriptions — must NOT falsely reassure; advise contacting surgical team.
 */
const AMBIGUOUS_SYMPTOM_PATTERNS: RegExp[] = [
  /\bmy eye\b.*\b(feels?|looks?|seems?)\b.*\b(weird|strange|odd|off|funny|not right|uncomfortable|different|wrong)\b/,
  /\bsomething\b.*\b(doesn't|does not|dont|don't)\b.*\bfeel right\b/,
  /\b(is it normal|is this normal|should i be worried|am i okay|am i ok|am i safe)\b.*\b(eye|vision|feel|feeling|ache|red|watery|pressure|tight|headache)\b/,
  /\b(mild|slight|some|a bit of)\b.*\b(pain|ache|redness|swelling|discharge|blur|blurred|discomfort|itching|gritty)\b.*\b(eye|vision)\b/,
  /\bmy eye\b.*\b(aches|hurts|is red|is watery|is itchy|is sore|is stinging|is burning|feels pressure|feels tight)\b/,
]

interface IntentRule {
  id: IntentId
  phrases: RegExp[]
  keywords: string[]
  minKeywordHits: number
}

const INTENT_RULES: IntentRule[] = [
  {
    id: 'I1',
    phrases: [
      /\bwhen (should|do) i (take|use|put)\b.*\bdrops?\b/,
      /\bwhen is my next (dose|drop|eye drop)\b/,
      /\bwhich drops? (are|is) due\b/,
      /\b(eye drop|drop|medication) schedule\b/,
      /\bshow my (drops?|schedule|prescription)\b/,
      /\bwhat drops? do i (take|need|have)\b/,
      /\bwhat times? (do|should) i (take|use|put)\b.*\bdrops?\b/,
    ],
    keywords: ['schedule', 'next dose', 'drops due', 'prescription', 'drop times'],
    minKeywordHits: 1,
  },
  {
    id: 'I2',
    phrases: [
      /\b(remind|reminder|reminders)\b.*\b(drops?|medication|medicine|take|dose)\b/,
      /\b(keep forgetting|forgetting my|forget to take)\b.*\b(drops?|medication|medicine)\b/,
      /\b(set|create|add|turn on)\b.*\b(alarm|reminder|alert|notification)\b/,
      /\bcan you remind me\b/,
    ],
    keywords: ['reminder', 'reminders', 'alarm', 'alert', 'notification'],
    minKeywordHits: 1,
  },
  {
    id: 'I3',
    phrases: [
      /\bhave i taken my (drops?|medication|medicine|dose)\b/,
      /\b(i have just|i just|just) (used|taken|put in|applied)\b.*\b(drops?|medication|dose)\b/,
      /\bwhich doses? have i (recorded|logged|taken)\b/,
      /\b(record|log|mark|check off|tick off)\b.*\b(drop|drops|dose|medication)\b/,
    ],
    keywords: ['taken my drops', 'log dose', 'record dose', 'checklist'],
    minKeywordHits: 1,
  },
  {
    id: 'I4',
    phrases: [
      /\bhow (do|should) i (put|use|instil|instill|apply|administer)\b.*\b(drops?|eye drops?)\b/,
      /\bhow many drops? (should|do) i (use|put|take)\b/,
      /\bhow (should|do) i use (different|two|multiple|both)\b.*\b(drops?|eye drops?)\b/,
      /\b(gap|wait|interval|time between)\b.*\b(drops?|eye drops?|bottles?|medications?)\b/,
      /\b(wrist knuckle|eye drop technique|step by step)\b.*\b(drops?|eye)\b/,
    ],
    keywords: ['put my drops', 'how many drops', 'between drops', 'wrist-knuckle', 'instil'],
    minKeywordHits: 1,
  },
  {
    id: 'I5',
    phrases: [
      /\b(forgot|missed|skipped)\b.*\b(drop|drops|dose|morning|afternoon|evening|night|medication|medicine)\b/,
      /\bshould i take (another|an extra|a double|two|2)\b.*\b(dose|drop|drops)\b/,
      /\bcan i (double|skip|stop|change)\b.*\b(dose|drops|medication|schedule)\b/,
      /\b(double up|extra dose|catch up)\b.*\b(drops?|dose|medication)\b/,
    ],
    keywords: ['forgot', 'missed dose', 'missed my', 'extra dose', 'double dose'],
    minKeywordHits: 1,
  },
  {
    id: 'I6',
    phrases: [
      /\b(cannot|can't|cant|hard to|difficult to|struggling to|trouble)\b.*\b(squeeze|open|aim|hold|press)\b.*\b(bottle|drops?|container)\b/,
      /\b(cannot|can't|cant|hard to|struggling to|trouble)\b.*\b(read|see)\b.*\b(label|bottle|writing|print|instructions?)\b/,
      /\b(running out|run out|almost empty|finished|need more|repeat prescription|refill)\b.*\b(drops?|bottle|medication|medicine)\b/,
      /\b(drop aid|compliance aid|administration aid|bottle aid)\b/,
    ],
    keywords: ['squeeze', 'read the label', 'running out', 'compliance aid', 'refill', 'repeat prescription', 'chemist'],
    minKeywordHits: 1,
  },
  {
    id: 'I7',
    phrases: [
      /\b(golden rules?|daily rules?|daily summary|recovery rules?|dos? and don'?ts?)\b/,
      /\bwhat (should|must) i (do|avoid|remember) (every day|today|during recovery)\b/,
    ],
    keywords: ['golden rules', 'daily rules', 'dos and donts'],
    minKeywordHits: 1,
  },
  {
    id: 'I8',
    phrases: [
      /\bwhen will (i get my vision|my vision|my sight|my eye)\b.*\b(back|clear|improve|better|recover|normal|sharp)\b/,
      /\bhow long\b.*\b(vision|sight|blurry|blurred|cloudy|recovery|heal|healing|recover)\b/,
      /\b(vision|sight) recovery\b/,
      /\bwhen (can i get|do i need|should i see)\b.*\b(new glasses|optician|spectacles)\b/,
    ],
    keywords: ['vision back', 'vision recover', 'remain blurry', 'recovery take', 'new glasses', 'optician'],
    minKeywordHits: 1,
  },
  {
    id: 'I9',
    phrases: [
      /\b(eye shield|plastic shield|eye patch|eye pad|sleep|sleeping|bed|nap|pillow)\b.*\b(eye|shield|protect|wear|night|side)?\b/,
      /\b(rub|rubbing|touch|touching|press|pressing|scratch)\b.*\b(eye|eyes)\b/,
      /\bhow (do|should) i protect my (eye|operated eye)\b/,
      /\b(wear|wearing)\b.*\b(shield|glasses|sunglasses)\b/,
    ],
    keywords: ['eye shield', 'shield', 'sleeping', 'rub my eye', 'rubbing', 'protect my eye'],
    minKeywordHits: 1,
  },
  {
    id: 'I10',
    phrases: [
      /\b(wash|washing|shower|showering|bath|bathing|shampoo|soap|water)\b.*\b(hair|face|eye|body|safely)?\b/,
      /\b(eye makeup|make-up|makeup|mascara|cosmetics|swim|swimming|pool)\b/,
      /\bpersonal hygiene\b/,
    ],
    keywords: ['shower', 'bath', 'wash my hair', 'shampoo', 'soap', 'makeup', 'swimming', 'hygiene'],
    minKeywordHits: 1,
  },
  {
    id: 'I11',
    phrases: [
      /\b(go|going|walk|walking|step)\b.*\b(outside|outdoors|out|walk|stairs|wind|windy|sun|sunny|park|garden)\b/,
      /\bcan i go (out|outside|outdoors|for a walk)\b/,
    ],
    keywords: ['outdoors', 'go outside', 'go out', 'for a walk', 'walking', 'windy'],
    minKeywordHits: 1,
  },
  {
    id: 'I12',
    phrases: [
      /\b(exercise|exercising|gym|sport|sports|workout|work out|running|jogging|cycling|yoga|pilates|tennis|golf|aerobics|fitness|bowls)\b/,
      /\bphysical (activity|exercise)\b/,
    ],
    keywords: ['exercise', 'gym', 'sport', 'sports', 'workout', 'running', 'jogging', 'cycling', 'yoga'],
    minKeywordHits: 1,
  },
  {
    id: 'I13',
    phrases: [
      /\b(bend|bending|stoop|stooping|lift|lifting|carry|carrying)\b.*\b(down|over|heavy|objects?|bags?|groceries|shopping|weights?|grandchildren|boxes?|laundry)?\b/,
      /\b(heavy lifting|heavy objects?|groceries|shopping bags?|housework|vacuuming|hoovering|gardening|chores)\b/,
    ],
    keywords: ['bend', 'bending', 'lift', 'lifting', 'heavy', 'groceries', 'shopping', 'housework', 'vacuuming', 'hoovering'],
    minKeywordHits: 1,
  },
  {
    id: 'I14',
    phrases: [
      /\b(drive|driving|car|dvla|number plate|licence|license|behind the wheel)\b/,
    ],
    keywords: ['drive', 'driving', 'dvla', 'number plate'],
    minKeywordHits: 1,
  },
  {
    id: 'I15',
    phrases: [
      ...WARNING_SIGNS_EDUCATIONAL_PATTERNS,
      /\b(warning signs?|red flags?|complications? to watch|signs? to look out for)\b/,
    ],
    keywords: ['warning signs', 'red flags', 'complications'],
    minKeywordHits: 1,
  },
  {
    id: 'I17',
    phrases: [
      /\b(contact|call|phone|telephone|number|reach|speak to|get in touch)\b.*\b(care team|hospital|moorfields|clinic|nurse|doctor|surgeon|pharmacy|pals|helpline|team)\b/,
      /\b(hospital|moorfields|clinic|pharmacy|helpline|switchboard)\b.*\b(number|phone|contact|hours|address)\b/,
      /\bcontact my care team\b/,
    ],
    keywords: ['contact', 'phone number', 'helpline', 'moorfields direct', 'switchboard', 'pals', 'care team'],
    minKeywordHits: 1,
  },
  {
    id: 'I18',
    phrases: [
      /\b(follow-?up|appointment|appointments|booking|review|check-?up|clinic visit|reschedule|rearrange|cancel)\b/,
      /\bwhen is my (next |follow-?up )?(visit|appointment|check-?up|review)\b/,
    ],
    keywords: ['follow-up', 'followup', 'appointment', 'booking', 'checkup'],
    minKeywordHits: 1,
  },
  {
    id: 'I19',
    phrases: [
      /\b(prepare|preparing|preparation|get ready|ready)\b.*\b(surgery|operation|cataract|procedure|theatre)\b/,
      /\bwhat should i do\b.*\b(prior to|before|ahead of)\b.*\b(surgery|operation|procedure)\b/,
      /\b(my|the)\s+(cataract\s+)?(surgery|operation|procedure)\s+is\s+(tomorrow|next week|soon|coming up|on\s+\w+)\b/,
      /\b(before|prior to|ahead of)\s+(my|the)?\s*(cataract\s+)?(surgery|operation|procedure)\b/,
      /\b(can i|should i|do i need to)\s+(eat|drink|fast|have breakfast|have food|have water)\b/,
      /\b(fast|fasting|nil by mouth)\b/,
      /\b(should i|can i|do i)\s+(take|stop|continue)\b.*\b(usual|regular|normal|daily)\s+(medication|medications|medicine|medicines|tablets?|pills?)\b/,
      /\b(usual|regular|normal|daily)\s+(medication|medications|medicine|medicines|tablets?|pills?|blood thinners?)\b/,
      /\b(someone|somebody|anyone|friend|family|relative|escort|transport|lift|ride)\b.*\b(take me home|pick me up|bring me home|get home|drive me home|come with me)\b/,
      /\b(pre-?op|pre-?operative)\b/,
    ],
    keywords: [
      'prepare for surgery',
      'prior to surgery',
      'before surgery',
      'before my operation',
      'pre-op',
      'pre-operative',
      'fasting',
      'usual medication',
      'take me home',
    ],
    minKeywordHits: 1,
  },
]

function isPreOpFastingOrMedicationQuery(normalized: string): boolean {
  return (
    /\b(eat|eating|drink|drinking|food|breakfast|water|tea|coffee|fast|fasting|nil by mouth)\b/.test(
      normalized
    ) ||
    /\b(usual|regular|normal|daily|blood thinners?|warfarin|aspirin|tablets?|pills?)\b/.test(
      normalized
    ) ||
    /\b(should i|can i|do i)\s+(take|stop|continue)\b.*\b(medication|medications|medicine|medicines|tablets?|pills?)\b/.test(
      normalized
    )
  )
}

function isEducationalWarningSignQuery(normalized: string): boolean {
  return WARNING_SIGNS_EDUCATIONAL_PATTERNS.some((re) => re.test(normalized))
}

function hasFirstPersonActiveSymptom(normalized: string): boolean {
  return /\b(i have|i am|i'm|im|my eye|my vision|my sight|i see|i noticed|i've got|ive got|i hit|i poked|right now|today|just started|getting worse|suddenly)\b/.test(
    normalized
  )
}

function detectUrgentOverride(normalized: string): boolean {
  if (
    /\b(i have an? urgent concern|urgent concern|need urgent help|eye emergency|medical emergency|open urgent help)\b/.test(
      normalized
    )
  ) {
    return true
  }

  // Educational question about warning signs without active symptoms routes to I15
  if (isEducationalWarningSignQuery(normalized) && !hasFirstPersonActiveSymptom(normalized)) {
    return false
  }

  return URGENT_RED_FLAG_PATTERNS.some((re) => re.test(normalized))
}

function detectAmbiguousSymptom(normalized: string): boolean {
  if (isEducationalWarningSignQuery(normalized)) return false
  return AMBIGUOUS_SYMPTOM_PATTERNS.some((re) => re.test(normalized))
}

function scoreIntent(rule: IntentRule, normalized: string): number {
  let score = 0
  for (const regex of rule.phrases) {
    if (regex.test(normalized)) {
      score += 3
    }
  }
  let kwHits = 0
  for (const kw of rule.keywords) {
    const normKw = normalizeInput(kw)
    if (normKw && normalized.includes(normKw)) {
      kwHits += 1
    }
  }
  if (kwHits >= rule.minKeywordHits) {
    score += kwHits
  }
  return score
}

function resolveContextFollowUp(
  normalized: string,
  context: ConversationContext
): IntentId | null {
  if (!context.lastIntent) return null

  if (
    /\b(tell me more|more details|explain more|what else|anything else|and then|how long|when|what about it)\b/.test(
      normalized
    ) &&
    normalized.split(' ').length <= 6
  ) {
    return context.lastIntent
  }

  if (
    /\b(what if|if it)\b.*\b(gets? worse|worsens|hurts|painful|blurrier|redder)\b/.test(
      normalized
    )
  ) {
    return 'I16'
  }

  if (/\b(remind me|set a reminder|reminder)\b/.test(normalized)) {
    return context.lastIntent === 'I18' ? 'I18' : 'I2'
  }

  if (
    ['I1', 'I2', 'I3', 'I4'].includes(context.lastIntent) &&
    /\b(i took it|just took it|took them|done|mark it|log it)\b/.test(normalized)
  ) {
    return 'I3'
  }

  if (
    context.lastTopicCategory === 'medication' &&
    /\b(if i forget|forget|missed)\b/.test(normalized)
  ) {
    return 'I5'
  }

  return null
}

function buildDynamicSectionForIntent(
  intentId: IntentId,
  content: ClinicalContentBundle,
  patientState: PatientDemoState,
  normalizedInput = ''
): {
  title: string
  paragraphs: string[]
  steps?: string[]
  afterStepsParagraphs?: string[]
  safetyNote?: string
  sourceIds: string[]
  extraActions?: ChatActionButton[]
  overrideFollowUpPrompts?: string[]
} {
  const intent = content.intents[intentId]
  const paragraphs = [...intent.body]
  const extraActions: ChatActionButton[] = []
  const todayKey = getTodayDateKey()
  const slots = getTodaysScheduledDoses(patientState, todayKey)

  if (intentId === 'I19') {
    if (
      intent.fastingMedicationFollowUp &&
      isPreOpFastingOrMedicationQuery(normalizedInput)
    ) {
      const sub = intent.fastingMedicationFollowUp
      return {
        title: sub.title,
        paragraphs: sub.paragraphs,
        safetyNote: sub.safetyNote,
        sourceIds: sub.sourceIds,
        overrideFollowUpPrompts: sub.followUpPrompts,
      }
    }

    return {
      title: intent.title,
      paragraphs,
      steps: intent.steps,
      afterStepsParagraphs: intent.afterStepsBody,
      safetyNote: intent.safetyNote,
      sourceIds: intent.sourceIds,
    }
  }

  if (intentId === 'I1') {
    if (patientState.medications.length === 0) {
      return {
        title: intent.title,
        paragraphs: [content.chat.noPrescriptionNotice, ...intent.body],
        safetyNote: intent.safetyNote,
        sourceIds: intent.sourceIds,
        extraActions: [
          {
            id: 'open-drops-empty',
            label: content.navigation.cards.find((c) => c.id === 'eye-drops')?.title ?? 'My eye drops',
            actionType: 'open-view',
            payload: 'eye-drops',
          },
          {
            id: 'open-contact-empty',
            label: content.navigation.cards.find((c) => c.id === 'contact')?.title ?? 'Contact my care team',
            actionType: 'open-view',
            payload: 'contact',
          },
        ],
      }
    }

    const nextDose = getNextUpcomingDose(slots)
    const scheduleSummary = patientState.medications
      .map((m) => `${m.name} (${m.eye}): ${m.times.join(', ')} — ${m.dosageInstruction}`)
      .join(' | ')

    const dynamicParagraphs = [
      `${content.dashboard.demoTag}: ${scheduleSummary}`,
      nextDose
        ? `${content.dashboard.nextDoseHeading}: ${nextDose.time} — ${nextDose.medicationName} (${nextDose.eye}).`
        : content.dashboard.allDosesRecorded,
      ...intent.body,
    ]

    extraActions.push({
      id: 'open-eye-drops-i1',
      label: content.navigation.cards.find((c) => c.id === 'eye-drops')?.title ?? 'My eye drops',
      actionType: 'open-view',
      payload: 'eye-drops',
    })

    return {
      title: intent.title,
      paragraphs: dynamicParagraphs,
      safetyNote: intent.safetyNote,
      sourceIds: intent.sourceIds,
      extraActions,
    }
  }

  if (intentId === 'I2') {
    extraActions.push(
      {
        id: 'open-reminders-i2',
        label: content.reminders.heading,
        actionType: 'open-reminders',
      },
      {
        id: 'download-ics-i2',
        label: content.reminders.downloadCalendarButton,
        actionType: 'download-ics',
        payload: 'medications',
      }
    )
    return {
      title: intent.title,
      paragraphs,
      safetyNote: intent.safetyNote,
      sourceIds: intent.sourceIds,
      extraActions,
    }
  }

  if (intentId === 'I3') {
    if (patientState.medications.length === 0) {
      return {
        title: intent.title,
        paragraphs: [content.chat.noPrescriptionNotice],
        safetyNote: content.dashboard.unrecordedNote,
        sourceIds: intent.sourceIds,
      }
    }

    const recordedCount = slots.filter((s) => s.isRecorded).length
    const statusLine = `Self-reported doses logged today: ${recordedCount} of ${slots.length}. ${content.chat.confirmDosePrompt}`

    const unrecordedSlots = slots.filter((s) => !s.isRecorded).slice(0, 4)
    for (const slot of unrecordedSlots) {
      extraActions.push({
        id: `confirm-dose-${slot.id}`,
        label: `${content.dashboard.markRecordedButton}: ${slot.time} — ${slot.medicationName}`,
        actionType: 'confirm-dose',
        doseMeta: {
          medicationId: slot.medicationId,
          medicationName: slot.medicationName,
          time: slot.time,
        },
      })
    }

    extraActions.push({
      id: 'open-today-i3',
      label: content.dashboard.checklistHeading,
      actionType: 'open-view',
      payload: 'recovery-today',
    })

    return {
      title: intent.title,
      paragraphs: [statusLine, ...intent.body],
      safetyNote: content.dashboard.unrecordedNote,
      sourceIds: intent.sourceIds,
      extraActions,
    }
  }

  if (intentId === 'I17') {
    extraActions.push({
      id: 'open-contact-i17',
      label: content.navigation.cards.find((c) => c.id === 'contact')?.title ?? 'Contact my care team',
      actionType: 'open-view',
      payload: 'contact',
    })
  }

  if (intentId === 'I18') {
    if (!patientState.appointment) {
      return {
        title: intent.title,
        paragraphs: [content.chat.missingAppointmentNotice, ...intent.body],
        sourceIds: intent.sourceIds,
        extraActions: [
          {
            id: 'open-appt-missing',
            label:
              content.navigation.cards.find((c) => c.id === 'appointment')?.title ??
              'My follow-up appointment',
            actionType: 'open-view',
            payload: 'appointment',
          },
        ],
      }
    }

    const appt = patientState.appointment
    const apptSummary = `Saved appointment (${appt.isDemo ? 'Demonstration' : 'Local note'}): ${appt.date} at ${appt.time} — ${appt.clinicianOrClinic}, ${appt.location}.`

    extraActions.push(
      {
        id: 'open-appt-i18',
        label: content.dashboard.manageAppointmentLink,
        actionType: 'open-view',
        payload: 'appointment',
      },
      {
        id: 'download-appt-ics-i18',
        label: content.appointment.downloadIcsButton,
        actionType: 'download-ics',
        payload: 'appointment',
      }
    )

    return {
      title: intent.title,
      paragraphs: [apptSummary, ...intent.body],
      sourceIds: intent.sourceIds,
      extraActions,
    }
  }

  return {
    title: intent.title,
    paragraphs,
    steps: intent.steps,
    safetyNote: intent.safetyNote,
    sourceIds: intent.sourceIds,
    extraActions,
  }
}

export function processUserMessage(
  rawText: string,
  patientState: PatientDemoState,
  context: ConversationContext = { lastIntent: null, lastTopicCategory: null },
  locale: SupportedLocale = DEFAULT_LOCALE
): EngineResult {
  const content = getClinicalContent(locale)
  const normalized = normalizeInput(rawText)
  const nowIso = new Date().toISOString()
  const messageId = `bot-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

  // STAGE 1: Clinical Safety Override (ALWAYS BEFORE routine intents)
  if (detectUrgentOverride(normalized)) {
    const urgentSection = buildDynamicSectionForIntent('I16', content, patientState)
    const botMessage: ChatMessage = {
      id: messageId,
      sender: 'bot',
      text: `${content.chat.urgentOverrideBanner}\n\n${urgentSection.paragraphs.join(' ')}`,
      timestampIso: nowIso,
      intentIds: ['I16'],
      isUrgent: true,
      structuredSections: [
        {
          title: urgentSection.title,
          paragraphs: urgentSection.paragraphs,
          safetyNote: urgentSection.safetyNote,
          sourceIds: urgentSection.sourceIds,
        },
      ],
      actions: [
        {
          id: 'open-urgent-screen',
          label: content.navigation.urgentButton,
          actionType: 'open-view',
          payload: 'urgent',
        },
        {
          id: 'open-contact-urgent',
          label: content.navigation.cards.find((c) => c.id === 'contact')?.title ?? 'Contact my care team',
          actionType: 'open-view',
          payload: 'contact',
        },
      ],
    }

    return {
      matchedIntents: ['I16'],
      isUrgentOverride: true,
      isFallback: false,
      isAmbiguousCaution: false,
      usedContext: false,
      nextContext: { lastIntent: 'I16', lastTopicCategory: 'safety' },
      botMessage,
    }
  }

  // STAGE 2: Score all routine intents (I1-I15, I17-I18)
  const scored: { id: IntentId; score: number }[] = []
  for (const rule of INTENT_RULES) {
    const score = scoreIntent(rule, normalized)
    if (score >= 2) {
      scored.push({ id: rule.id, score })
    }
  }

  if (scored.length === 0) {
    for (const rule of INTENT_RULES) {
      const score = scoreIntent(rule, normalized)
      if (score >= 1) {
        scored.push({ id: rule.id, score })
      }
    }
  }

  // STAGE 2.5: Ambiguous symptom safeguard (never falsely reassure)
  if (detectAmbiguousSymptom(normalized) && scored.length === 0) {
    const botMessage: ChatMessage = {
      id: messageId,
      sender: 'bot',
      text: content.product.ambiguousSymptomMessage,
      timestampIso: nowIso,
      isAmbiguousCaution: true,
      structuredSections: [
        {
          title: content.intents.I15.title,
          paragraphs: [content.product.ambiguousSymptomMessage],
          safetyNote: content.urgentScreen.noDiagnosisNote,
          sourceIds: ['moorfields_ae', 'moorfields_aftercare'],
        },
      ],
      actions: [
        {
          id: 'open-urgent-ambiguous',
          label: content.navigation.urgentButton,
          actionType: 'open-view',
          payload: 'urgent',
        },
        {
          id: 'ask-warning-signs-ambiguous',
          label: content.intents.I15.shortLabel,
          actionType: 'send-prompt',
          payload: 'What warning signs should I watch for?',
        },
        {
          id: 'open-contact-ambiguous',
          label: content.navigation.cards.find((c) => c.id === 'contact')?.title ?? 'Contact my care team',
          actionType: 'open-view',
          payload: 'contact',
        },
      ],
    }

    return {
      matchedIntents: [],
      isUrgentOverride: false,
      isFallback: false,
      isAmbiguousCaution: true,
      usedContext: false,
      nextContext: { lastIntent: 'I15', lastTopicCategory: 'safety' },
      botMessage,
    }
  }

  // STAGE 3: Context follow-up resolution when no direct intent scored
  let usedContext = false
  if (scored.length === 0) {
    const contextualIntent = resolveContextFollowUp(normalized, context)
    if (contextualIntent) {
      if (contextualIntent === 'I16') {
        return processUserMessage('I have an urgent concern', patientState, context, locale)
      }
      scored.push({ id: contextualIntent, score: 3 })
      usedContext = true
    }
  }

  // STAGE 4: Safe Fallback when question cannot be reliably answered
  if (scored.length === 0) {
    const botMessage: ChatMessage = {
      id: messageId,
      sender: 'bot',
      text: content.product.fallbackMessage,
      timestampIso: nowIso,
      isFallback: true,
      actions: [
        {
          id: 'fallback-guidance',
          label: content.navigation.cards.find((c) => c.id === 'guidance')?.title ?? 'Recovery guidance',
          actionType: 'open-view',
          payload: 'guidance',
        },
        {
          id: 'fallback-contact',
          label: content.navigation.cards.find((c) => c.id === 'contact')?.title ?? 'Contact my care team',
          actionType: 'open-view',
          payload: 'contact',
        },
      ],
    }

    return {
      matchedIntents: [],
      isUrgentOverride: false,
      isFallback: true,
      isAmbiguousCaution: false,
      usedContext: false,
      nextContext: context,
      botMessage,
    }
  }

  scored.sort((a, b) => b.score - a.score)
  const topScore = scored[0].score
  const selectedIds = scored
    .filter((item, idx) => idx === 0 || (item.score >= 2 && item.score >= topScore - 2))
    .slice(0, 3)
    .map((item) => item.id)

  let finalIntentIds: IntentId[] =
    selectedIds.includes('I5') &&
    selectedIds.includes('I1') &&
    !/\b(schedule|next dose|due today)\b/.test(normalized)
      ? selectedIds.filter((id) => id !== 'I1')
      : selectedIds

  // Ensure pre-operative questions do not incorrectly trigger post-op schedules, checklists, or driving rules
  if (finalIntentIds.includes('I19')) {
    const mentionsPostOpExplicitly =
      /\b(after surgery|post-?op|dvla|missed my drop|forgot my drop|how do i put)\b/.test(
        normalized
      )
    if (!mentionsPostOpExplicitly) {
      finalIntentIds = ['I19']
    } else {
      finalIntentIds = finalIntentIds.filter(
        (id) => !['I1', 'I3', 'I5', 'I7'].includes(id)
      )
    }
  }

  const sections = finalIntentIds.map((id) =>
    buildDynamicSectionForIntent(id, content, patientState, normalized)
  )

  const actionMap = new Map<string, ChatActionButton>()
  for (const sec of sections) {
    for (const act of sec.extraActions ?? []) {
      actionMap.set(act.id, act)
    }
  }

  const primaryIntent = content.intents[finalIntentIds[0]]
  const followUpPrompts =
    sections[0]?.overrideFollowUpPrompts ?? primaryIntent.followUpPrompts
  for (const prompt of followUpPrompts.slice(0, 3)) {
    actionMap.set(`followup-${prompt}`, {
      id: `followup-${prompt}`,
      label: prompt,
      actionType: 'send-prompt',
      payload: prompt,
    })
  }

  const introPrefix =
    finalIntentIds.length > 1
      ? `${content.chat.multiTopicHeader}\n\n`
      : usedContext
        ? `${content.chat.contextFollowUpNote} `
        : ''

  const spokenSummary =
    introPrefix +
    sections
      .map((s) =>
        [
          `${s.title}.`,
          ...s.paragraphs,
          ...(s.steps ?? []),
          ...(s.afterStepsParagraphs ?? []),
          s.safetyNote ?? '',
        ]
          .filter(Boolean)
          .join(' ')
      )
      .join(' ')

  const botMessage: ChatMessage = {
    id: messageId,
    sender: 'bot',
    text: spokenSummary,
    timestampIso: nowIso,
    intentIds: finalIntentIds,
    structuredSections: sections.map((s) => ({
      title: s.title,
      paragraphs: s.paragraphs,
      steps: s.steps,
      afterStepsParagraphs: s.afterStepsParagraphs,
      safetyNote: s.safetyNote,
      sourceIds: s.sourceIds,
    })),
    actions: Array.from(actionMap.values()),
  }

  return {
    matchedIntents: finalIntentIds,
    isUrgentOverride: false,
    isFallback: false,
    isAmbiguousCaution: false,
    usedContext,
    nextContext: {
      lastIntent: finalIntentIds[0],
      lastTopicCategory: primaryIntent.category,
    },
    botMessage,
  }
}
