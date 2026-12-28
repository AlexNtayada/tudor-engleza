import { shuffle } from '../lessons'
import { alike, FORMS, LETTERS, type Form, type Letter } from './data'

/** A letter written in one of the four ways. */
export interface Glyph extends Form {
  letter: Letter
}

export type LetterStep =
  /** See the four forms and hear the word. */
  | { type: 'meet'; letter: Letter }
  /** One question, one letter to tap, all written the same way. */
  | { type: 'find'; letter: Letter; form: Form; choices: Letter[] }
  /** Tap the letter everywhere it shows up, in any form. */
  | { type: 'all'; letter: Letter; tiles: Glyph[] }
  /** Match each letter on top with the same letter below, written differently. */
  | { type: 'pairs'; top: Glyph[]; bottom: Glyph[] }

type Rng = () => number

/** Other letters that can't be confused with this one, nor with each other. */
function others(letter: Letter, n: number, rnd: Rng, pool: Letter[] = LETTERS): Letter[] {
  const out: Letter[] = []
  // Letters outside the pool only fill in when the pool is too small.
  for (const x of [...shuffle(pool, rnd), ...shuffle(LETTERS, rnd)]) {
    if (out.length === n) break
    if ([letter, ...out].every((y) => y.id !== x.id && !alike(y.id, x.id))) out.push(x)
  }
  return out
}

function find(letter: Letter, form: Form, rnd: Rng, pool?: Letter[]): LetterStep {
  return { type: 'find', letter, form, choices: shuffle([letter, ...others(letter, 2, rnd, pool)], rnd) }
}

function pairs(letters: Letter[], top: Form, bottom: Form, rnd: Rng): LetterStep {
  const write = (form: Form) => shuffle(letters, rnd).map((letter) => ({ letter, hand: form.hand, upper: form.upper }))
  return { type: 'pairs', top: write(top), bottom: write(bottom) }
}

const TILES = 12

function all(letter: Letter, rnd: Rng): LetterStep {
  // Each form at least once, plus one more at random.
  const right = [...FORMS, FORMS[Math.floor(rnd() * FORMS.length)]].map(({ hand, upper }) => ({ letter, hand, upper }))
  const pool = LETTERS.filter((x) => x.id !== letter.id && !alike(x.id, letter.id))
  const rest = shuffle(pool, rnd)
    .slice(0, TILES - right.length)
    .map((x, i) => ({ letter: x, hand: FORMS[i % 4].hand, upper: FORMS[i % 4].upper }))
  return { type: 'all', letter, tiles: shuffle([...right, ...rest], rnd) }
}

const [PRINT_SMALL, PRINT_BIG, HAND_SMALL, HAND_BIG] = FORMS

/** The lesson of one letter: meet it, find each form, find it everywhere, then match the forms. */
export function buildLetterLesson(letter: Letter, rnd: Rng = Math.random): LetterStep[] {
  const trio = () => [letter, ...others(letter, 2, rnd)]
  return [
    { type: 'meet', letter },
    ...FORMS.map((f) => find(letter, f, rnd)),
    all(letter, rnd),
    pairs(trio(), PRINT_BIG, PRINT_SMALL, rnd),
    pairs(trio(), PRINT_SMALL, HAND_SMALL, rnd),
    pairs(trio(), PRINT_BIG, HAND_BIG, rnd),
  ]
}

/** Letters needed before the mixed game makes sense. */
export const RECAP_MIN = 3

/** A mixed round with the letters learned so far. */
export function buildRecap(learned: Letter[], rnd: Rng = Math.random): LetterStep[] {
  const queue = shuffle(learned, rnd)
  const steps = Array.from({ length: 8 }, (_, i) => find(queue[i % queue.length], FORMS[i % 4], rnd, learned))
  const lead = queue[0]
  const trio = [lead, ...others(lead, 2, rnd, learned)]
  return [...shuffle(steps, rnd), pairs(trio, PRINT_SMALL, HAND_SMALL, rnd), pairs(trio, PRINT_BIG, HAND_BIG, rnd)]
}
