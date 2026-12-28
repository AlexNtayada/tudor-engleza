import { describe, expect, it } from 'vitest'
import { alike, big, FORMS, letterById, letterLine, LETTERS } from './data'
import { buildExam, buildLetterLesson, buildRecap, type LetterStep } from './lessons'
import { sceneFor } from '../components/WorldBackdrop'
import { PLAYGROUND } from '../content'

const check = (s: LetterStep) => {
  if (s.type === 'find') {
    expect(s.choices).toHaveLength(3)
    expect(s.choices.filter((c) => c.id === s.letter.id)).toHaveLength(1)
    for (const a of s.choices) for (const b of s.choices) expect(alike(a.id, b.id)).toBe(false)
  }
  if (s.type === 'pairs') {
    const ids = (g: { letter: { id: string } }[]) => g.map((x) => x.letter.id).sort()
    expect(new Set(ids(s.top)).size).toBe(3)
    expect(ids(s.bottom)).toEqual(ids(s.top))
  }
  if (s.type === 'all') {
    expect(s.tiles).toHaveLength(12)
    const mine = s.tiles.filter((t) => t.letter.id === s.letter.id)
    for (const f of FORMS) expect(mine.some((t) => t.hand === f.hand && t.upper === f.upper)).toBe(true)
  }
}

describe('Litere', () => {
  it('has the 31 Romanian letters in order, with comma-below ș and ț', () => {
    expect(LETTERS.map((x) => x.id).join('')).toBe('aăâbcdefghiîjklmnopqrsștțuvwxyz')
    expect(big('ș') + big('ț') + big('î')).toBe('ȘȚÎ')
  })

  it('gives every letter a word that contains it and a painted scene', () => {
    for (const x of LETTERS) {
      expect(x.word).toContain(x.id)
      expect(sceneFor({ ...PLAYGROUND, scene: x.scene })).toBeTruthy()
    }
    expect(letterLine(letterById('b')!)).toBe('B, de la balon.')
    expect(letterLine(letterById('ă')!)).toBe('Ă, ca în măr.')
  })

  it('builds a solvable lesson for every letter', () => {
    for (const x of LETTERS)
      for (let i = 0; i < 20; i++) {
        const steps = buildLetterLesson(x)
        expect(steps[0].type).toBe('meet')
        steps.forEach(check)
      }
  })

  it('asks every letter exactly once in the exam', () => {
    for (let i = 0; i < 50; i++) {
      const steps = buildExam()
      steps.forEach(check)
      const asked = steps.flatMap((s) => (s.type === 'pairs' ? s.top.map((g) => g.letter.id) : [s.letter.id]))
      expect(asked.sort()).toEqual(LETTERS.map((x) => x.id).sort())
    }
  })

  it('builds a recap even from letters that look alike', () => {
    for (let i = 0; i < 50; i++) buildRecap(['a', 'ă', 'â'].map((id) => letterById(id)!)).forEach(check)
  })
})
