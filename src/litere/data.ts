// The Romanian alphabet module ("Litere"): every letter in its four written forms, with a word the
// child knows. All in Romanian; the letters are the 31 of the official alphabet.

/** How a letter is written: printed or by hand, small or capital. */
export interface Form {
  hand: boolean
  upper: boolean
}

export const FORMS: (Form & { id: string; label: string; say: string })[] = [
  { id: 'print-small', hand: false, upper: false, label: 'mică de tipar', say: 'Litera mică de tipar.' },
  { id: 'print-big', hand: false, upper: true, label: 'mare de tipar', say: 'Litera mare de tipar.' },
  { id: 'hand-small', hand: true, upper: false, label: 'mică de mână', say: 'Litera mică de mână.' },
  { id: 'hand-big', hand: true, upper: true, label: 'mare de mână', say: 'Litera mare de mână.' },
]

export interface Letter {
  /** Small printed letter; also the key saved in the progress. */
  id: string
  word: string
  emoji: string
  /** Painted landscape behind the lesson (components/scene/<id>.webp). */
  scene: string
}

const l = (id: string, word: string, emoji: string, scene: string): Letter => ({ id, word, emoji, scene })

export const LETTERS: Letter[] = [
  l('a', 'albină', '🐝', 'bugs'),
  l('ă', 'măr', '🍎', 'garden'),
  l('â', 'pâine', '🍞', 'food'),
  l('b', 'balon', '🎈', 'toys'),
  l('c', 'casă', '🏠', 'house'),
  l('d', 'delfin', '🐬', 'ocean'),
  l('e', 'elefant', '🐘', 'jungle'),
  l('f', 'fluture', '🦋', 'bugs'),
  l('g', 'gogoașă', '🍩', 'food'),
  l('h', 'hipopotam', '🦛', 'jungle'),
  l('i', 'inimă', '❤️', 'feelings'),
  l('î', 'înghețată', '🍦', 'food'),
  l('j', 'jucărie', '🧸', 'toys'),
  l('k', 'kiwi', '🥝', 'garden'),
  l('l', 'leu', '🦁', 'jungle'),
  l('m', 'maimuță', '🐒', 'jungle'),
  l('n', 'nor', '☁️', 'weather'),
  l('o', 'oaie', '🐑', 'animals'),
  l('p', 'pisică', '🐱', 'animals'),
  l('q', 'quiche', '🥧', 'food'),
  l('r', 'rachetă', '🚀', 'transport'),
  l('s', 'soare', '☀️', 'weather'),
  l('ș', 'șarpe', '🐍', 'nature'),
  l('t', 'tractor', '🚜', 'transport'),
  l('ț', 'țestoasă', '🐢', 'ocean'),
  l('u', 'urs', '🐻', 'nature'),
  l('v', 'vacă', '🐮', 'animals'),
  l('w', 'wifi', '📶', 'house'),
  l('x', 'taxi', '🚕', 'transport'),
  l('y', 'yoyo', '🪀', 'toys'),
  l('z', 'zebră', '🦓', 'jungle'),
]

export const letterById = (id: string): Letter | undefined => LETTERS.find((x) => x.id === id)

export const big = (id: string): string => id.toLocaleUpperCase('ro')

/** What the friend says about a letter: "B, de la balon." / "Ă, ca în măr." */
export const letterLine = (x: Letter): string => `${big(x.id)}, ${x.word.startsWith(x.id) ? 'de la' : 'ca în'} ${x.word}.`

export const askLine = (x: Letter): string => `Unde e litera ${big(x.id)}?`

export const HELLO_LINE = 'Hai la litere!'
export const PAIRS_LINE = 'Găsește perechile!'
/** Shared with the other games, so it is already recorded. */
export const AGAIN_LINE = 'Mai încearcă!'

/** Letters that look (or, for â/î, sound) too much alike to stand next to each other in a first lesson. */
const ALIKE = ['aăâ', 'iîâjl', 'sș', 'tț', 'bdpq', 'mnw', 'uvyw', 'oc', 'gq']

export function alike(a: string, b: string): boolean {
  return a !== b && ALIKE.some((g) => g.includes(a) && g.includes(b))
}

/** Every line the module speaks (for the voice recorder). */
export function letterLines(): string[] {
  return [HELLO_LINE, PAIRS_LINE, AGAIN_LINE, ...FORMS.map((f) => f.say), ...LETTERS.flatMap((x) => [letterLine(x), askLine(x)])]
}
