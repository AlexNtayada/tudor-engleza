import { useEffect, useRef, useState } from 'react'
import type React from 'react'
import { Mascot, type Mood } from '../components/Mascot'
import { WorldBackdrop } from '../components/WorldBackdrop'
import { PLAYGROUND } from '../content'
import type { Progress } from '../progress'
import { sfx } from '../sfx'
import { speakRo, stopSpeaking } from '../speech'
import { AGAIN_LINE, askLine, big, FORMS, HELLO_LINE, letterLine, LETTERS, PAIRS_LINE, type Form, type Letter } from './data'
import { EXAM, RECAP_MIN, type Glyph, type LetterStep } from './lessons'
// The handwriting taught in Romanian schools; bundled so it also works offline.
import '@fontsource/playwrite-ro/400.css'
import './litere.css'

/** How far (in em) the ink of a handwritten letter sits from the middle of its box; used to centre it. */
const INK_SHIFT: Record<string, number> = {
  c: 0.03, d: 0.07, e: -0.06, g: -0.04, h: -0.09, i: 0.05, î: 0.09, j: -0.13, k: -0.07, o: 0.06,
  p: -0.08, r: -0.09, s: -0.14, t: 0.05, ț: 0.03, v: 0.05, w: 0.05, C: 0.15, D: 0.03, E: 0.09,
  F: 0.1, G: 0.06, H: 0.08, I: 0.08, Î: 0.17, K: 0.17, N: 0.11, O: 0.08, P: 0.05, Q: 0.06,
  S: 0.11, Ș: 0.06, T: 0.15, Ț: 0.19, U: 0.1, V: 0.19, W: 0.19, X: 0.07, Y: 0.12, Z: 0.03,
}

/** One letter, drawn on school notebook lines when handwritten. */
export function LetterGlyph({ letter, hand, upper, lines = hand }: Form & { letter: string; lines?: boolean }) {
  const ch = upper ? big(letter) : letter
  const size = hand ? 62 : 92
  return (
    <svg className={`lt-glyph ${hand ? 'lt-hand' : 'lt-print'}`} viewBox="0 -16 120 116" aria-hidden>
      {lines && (
        <g className="lt-lines">
          <line x1="2" x2="118" y1="35" y2="35" />
          <line x1="2" x2="118" y1="66" y2="66" className="lt-base" />
        </g>
      )}
      <text x={60 - (hand ? (INK_SHIFT[ch] ?? 0) * size : 0)} y="66" fontSize={size} textAnchor="middle">
        {ch}
      </text>
    </svg>
  )
}

/** The word, with the lesson's letter coloured. */
function MarkedWord({ letter, hand = false }: { letter: Letter; hand?: boolean }) {
  const at = letter.word.indexOf(letter.id)
  return (
    <span className={hand ? 'lt-word lt-word-hand' : 'lt-word'}>
      {letter.word.slice(0, at)}
      <b>{letter.id}</b>
      {letter.word.slice(at + 1)}
    </span>
  )
}

function Meet({ letter, onNext }: { letter: Letter; onNext: () => void }) {
  const [seen, setSeen] = useState<string[]>([])
  const ready = seen.length === FORMS.length
  return (
    <div className="lt-meet">
      <div className="lt-forms">
        {FORMS.map((f, i) => (
          <button
            key={f.id}
            className={`card pop-in lt-form ${seen.includes(f.id) ? 'lt-seen' : ''}`}
            style={{ animationDelay: `${i * 120}ms` }}
            aria-label={`${big(letter.id)}, litera ${f.label}`}
            onClick={() => {
              sfx.tap()
              void speakRo(f.say)
              setSeen((s) => (s.includes(f.id) ? s : [...s, f.id]))
            }}
          >
            <LetterGlyph letter={letter.id} hand={f.hand} upper={f.upper} />
            <span className="lt-form-name">{f.label}</span>
          </button>
        ))}
      </div>
      <div className="lt-meet-foot">
        <button className="card lt-word-card" onClick={() => void speakRo(letterLine(letter))} aria-label={letter.word}>
          <span className="lt-emoji">{letter.emoji}</span>
          <span className="lt-words">
            <MarkedWord letter={letter} />
            <MarkedWord letter={letter} hand />
          </span>
        </button>
        <button className={`go-btn ${ready ? 'go-ready' : ''}`} onClick={onNext} aria-label="Mai departe">
          ➜
        </button>
      </div>
    </div>
  )
}

interface GameProps<T extends LetterStep['type']> {
  step: Extract<LetterStep, { type: T }>
  onDone: () => void
  /** `attempt` counts the misses of this step, from 1. */
  onWrong: (attempt: number) => void
}

function FindOne({ step, onDone, onWrong }: GameProps<'find'>) {
  const [wrong, setWrong] = useState<string[]>([])
  const [done, setDone] = useState(false)
  return (
    <div className="choices lt-choices">
      {step.choices.map((c, i) => {
        const right = c.id === step.letter.id
        const cls = done && right ? 'card-right' : wrong.includes(c.id) ? 'card-wrong' : wrong.length >= 2 && right ? 'card-hint' : ''
        return (
          <button
            key={c.id}
            className={`card pop-in ${cls}`}
            style={{ animationDelay: `${i * 80}ms` }}
            aria-label={`Litera ${step.form.upper ? big(c.id) : c.id}`}
            onClick={() => {
              if (done || wrong.includes(c.id)) return
              if (right) {
                setDone(true)
                onDone()
              } else {
                setWrong([...wrong, c.id])
                onWrong(wrong.length + 1)
              }
            }}
          >
            <LetterGlyph letter={c.id} hand={step.form.hand} upper={step.form.upper} />
          </button>
        )
      })}
    </div>
  )
}

function FindAll({ step, onDone, onWrong }: GameProps<'all'>) {
  const [found, setFound] = useState<number[]>([])
  const [wrong, setWrong] = useState<number[]>([])
  const isRight = (t: Glyph) => t.letter.id === step.letter.id
  const total = step.tiles.filter(isRight).length
  return (
    <div className="lt-all">
      <div className="lt-count" aria-label={`${found.length} din ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < found.length ? 'on' : ''}>
            ★
          </span>
        ))}
      </div>
      <div className="lt-tiles">
        {step.tiles.map((t, i) => {
          const cls = found.includes(i) ? 'card-right' : wrong.includes(i) ? 'card-wrong' : wrong.length >= 3 && isRight(t) ? 'card-hint' : ''
          return (
            <button
              key={i}
              className={`card ${cls}`}
              aria-label={`Litera ${t.upper ? big(t.letter.id) : t.letter.id}${t.hand ? ' de mână' : ''}`}
              onClick={() => {
                if (found.includes(i) || wrong.includes(i) || found.length === total) return
                if (!isRight(t)) {
                  setWrong([...wrong, i])
                  return onWrong(wrong.length + 1)
                }
                setFound([...found, i])
                if (found.length + 1 === total) onDone()
                else sfx.tap()
              }}
            >
              <LetterGlyph letter={t.letter.id} hand={t.hand} upper={t.upper} lines={false} />
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Border and background of each pair, in the order they are found; a picked card already wears the next pair's colour. */
const PAIR_COLORS = [
  ['#f07a13', '#ffe3c4'],
  ['#1f8fd6', '#d3edff'],
  ['#9b4fd1', '#eedcfb'],
]

function Pairs({ step, onDone, onWrong }: GameProps<'pairs'>) {
  const [picked, setPicked] = useState<{ row: 0 | 1; id: string } | undefined>()
  /** Matched letters, in the order they were found (gives each pair its colour). */
  const [matched, setMatched] = useState<string[]>([])
  const [shake, setShake] = useState<{ ids: string[]; n: number }>({ ids: [], n: 0 })
  const tap = (row: 0 | 1, id: string) => {
    if (matched.includes(id)) return
    if (!picked || picked.row === row) {
      sfx.tap()
      return setPicked({ row, id })
    }
    setPicked(undefined)
    if (picked.id !== id) {
      setShake({ ids: [`${picked.row}${picked.id}`, `${row}${id}`], n: shake.n + 1 })
      return onWrong(shake.n + 1)
    }
    setMatched([...matched, id])
    if (matched.length + 1 === step.top.length) onDone()
    else sfx.correct()
  }
  const row = (glyphs: Glyph[], r: 0 | 1) => (
    <div className="lt-pair-row">
      {glyphs.map((g) => {
        const id = g.letter.id
        const pair = matched.indexOf(id)
        const isPicked = picked?.row === r && picked.id === id
        const color = PAIR_COLORS[pair >= 0 ? pair : isPicked ? matched.length : -1]
        const shaking = shake.ids.includes(`${r}${id}`)
        return (
          <button
            // A new key restarts the shake when the same card is missed again.
            key={shaking ? `${id}-${shake.n}` : id}
            className={`card ${isPicked ? 'lt-picked' : ''} ${pair >= 0 ? 'lt-matched' : ''} ${shaking && pair < 0 ? 'lt-shake' : ''}`}
            style={color && ({ '--pair': color[0], '--pair-bg': color[1] } as React.CSSProperties)}
            aria-pressed={isPicked}
            aria-label={`Litera ${g.upper ? big(id) : id}${g.hand ? ' de mână' : ''}`}
            onClick={() => tap(r, id)}
          >
            <LetterGlyph letter={id} hand={g.hand} upper={g.upper} />
          </button>
        )
      })}
    </div>
  )
  return (
    <div className="lt-pairs">
      {row(step.top, 0)}
      {row(step.bottom, 1)}
    </div>
  )
}

const prompt = (s: LetterStep): string => (s.type === 'meet' ? letterLine(s.letter) : s.type === 'pairs' ? PAIRS_LINE : askLine(s.letter))

function bubble(s: LetterStep): string {
  switch (s.type) {
    case 'meet':
      return 'Atinge fiecare literă!'
    case 'find':
      return askLine(s.letter)
    case 'all':
      return `Atinge toate literele ${big(s.letter.id)}!`
    case 'pairs':
      return PAIRS_LINE
  }
}

/** A lesson: one letter in its four forms, or (without `letter`) a mixed round or the exam. */
export function LetterLesson({
  letter,
  steps,
  onFinish,
  onExit,
}: {
  letter?: Letter
  steps: LetterStep[]
  onFinish: (mistakes: number) => void
  onExit: () => void
}) {
  const [index, setIndex] = useState(0)
  const [mood, setMood] = useState<Mood>('talk')
  const mistakes = useRef(0)
  const timer = useRef<number>()
  const step = steps[index]

  const sayPrompt = () => {
    setMood('talk')
    void speakRo(prompt(step)).then(() => setMood((m) => (m === 'talk' ? 'idle' : m)))
  }

  useEffect(() => {
    const t = setTimeout(sayPrompt, 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index])
  useEffect(
    () => () => {
      clearTimeout(timer.current)
      stopSpeaking()
    },
    [],
  )

  const next = () => {
    if (index + 1 >= steps.length) onFinish(mistakes.current)
    else setIndex(index + 1)
  }

  const onDone = () => {
    sfx.correct()
    setMood('happy')
    if (step.type !== 'pairs') void speakRo(letterLine((step as { letter: Letter }).letter))
    timer.current = window.setTimeout(next, step.type === 'pairs' ? 1500 : 2300)
  }

  const onWrong = (attempt: number) => {
    sfx.wrong()
    setMood('oops')
    if (attempt <= 2) mistakes.current++
    void speakRo(step.type === 'pairs' ? AGAIN_LINE : [AGAIN_LINE, prompt(step)])
    setTimeout(() => setMood((m) => (m === 'oops' ? 'idle' : m)), 1400)
  }

  return (
    <div className="lesson-wrap lt-lesson">
      <WorldBackdrop world={{ ...PLAYGROUND, scene: letter?.scene ?? 'school' }} />
      <div className="lesson">
        <header className="lesson-top">
          <button className="icon-btn" onClick={onExit} aria-label="Ieșire">
            ✕
          </button>
          <div className="progress">
            <div className="progress-fill" style={{ width: `${(index / steps.length) * 100}%` }} />
          </div>
        </header>
        <div className="lesson-guide">
          <Mascot mood={mood} size={130} />
          <div className="bubble">
            <span className="bubble-text">{bubble(step)}</span>
            <span className="speak-btns">
              <button className="speak-btn" onClick={sayPrompt} aria-label="Ascultă din nou">
                🔊
              </button>
            </span>
          </div>
        </div>
        <main className="lesson-stage" key={index}>
          {step.type === 'meet' && <Meet letter={step.letter} onNext={next} />}
          {step.type === 'find' && <FindOne step={step} onDone={onDone} onWrong={onWrong} />}
          {step.type === 'all' && <FindAll step={step} onDone={onDone} onWrong={onWrong} />}
          {step.type === 'pairs' && <Pairs step={step} onDone={onDone} onWrong={onWrong} />}
        </main>
      </div>
    </div>
  )
}

function Stars({ best }: { best: number }) {
  return (
    <span className="lt-stars" aria-hidden>
      {[1, 2, 3].map((n) => (
        <span key={n} className={n <= best ? 'on' : ''}>
          ★
        </span>
      ))}
    </span>
  )
}

/** The letters page: the whole alphabet, with the stars won; any letter can be opened. */
export function Litere({ progress, onStart }: { progress: Progress; onStart: (letterId?: string) => void }) {
  const won = progress.letters ?? {}
  const learned = LETTERS.filter((x) => won[x.id])
  const examStars = won[EXAM] ?? 0
  const nextUp = LETTERS.find((x) => !won[x.id])
  useEffect(() => {
    const t = setTimeout(() => void speakRo(HELLO_LINE), 300)
    return () => {
      clearTimeout(t)
      stopSpeaking()
    }
  }, [])
  const start = (id?: string) => {
    sfx.tap()
    onStart(id)
  }
  return (
    <div className="page page-white lt-page">
      <h2 className="page-title">Litere</h2>
      <div className="play-hello">
        <Mascot mood="talk" size={110} />
        <span className="bubble">Ce literă învățăm azi?</span>
      </div>
      <div className="lt-extra">
        {learned.length >= RECAP_MIN && (
          <button className="big-btn lt-recap" onClick={() => start()}>
            🎲 Amestecă literele
          </button>
        )}
        <button className="lt-exam" onClick={() => start(EXAM)} aria-label={`Examenul literelor, ${examStars} stele`}>
          <span className="lt-exam-icon">🎓</span>
          <span className="lt-exam-text">
            <b>Examenul literelor</b>
            <Stars best={examStars} />
          </span>
        </button>
      </div>
      <div className="lt-grid">
        {LETTERS.map((x) => {
          const best = won[x.id] ?? 0
          return (
            <button
              key={x.id}
              className={`lt-tile ${best ? 'lt-won' : ''} ${x.id === nextUp?.id ? 'lt-next' : ''}`}
              onClick={() => start(x.id)}
              aria-label={`Litera ${big(x.id)}, ${best} stele`}
            >
              <span className="lt-tile-print">
                {big(x.id)}
                {x.id}
              </span>
              <span className="lt-tile-hand">
                {big(x.id)} {x.id}
              </span>
              <Stars best={best} />
            </button>
          )
        })}
      </div>
    </div>
  )
}
