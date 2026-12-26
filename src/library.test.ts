import { describe, expect, it } from 'vitest'
import { choose, defaults, empty, matches, recordStudy, shuffled, today } from './library'
import { importCsv, exportCsv } from './csv'
import { addSample, samples } from './samples'
import { readLibrary } from './storage'

function library() {
  const lib = empty()
  for (const sample of samples.slice(0, 2)) addSample(lib, sample)
  recordStudy(lib, [lib.cards[0].id, lib.cards[10].id], '2026-12-05')
  recordStudy(lib, [lib.cards[0].id], '2026-12-20')
  return lib
}

describe('automatic selection and progress', () => {
  it('respects the latest date, inclusive bounds, and both statuses across decks', () => {
    const cards = library().cards
    const filters = { ...defaults(), from: '2026-12-05', to: '2026-12-05' }
    expect(matches(cards, filters)).toEqual(cards.slice(1))
    expect(choose(cards, { ...filters, unseen: false })).toEqual([cards[10].id])
    expect(choose(cards, { ...filters, studied: false })).toHaveLength(18)
    expect(choose(cards, { ...filters, limit: 0 })).toHaveLength(19)
    expect(choose(cards, { ...filters, limit: 2 })).toEqual([cards[1].id, cards[2].id])
  })
  it('samples without duplicates, applies one combined limit, and accepts a manual extra', () => {
    const lib = library()
    const ids = choose(lib.cards, { ...defaults(), limit: 12, random: true, studied: false })
    expect(new Set(ids).size).toBe(12)
    expect(ids).not.toContain(lib.cards[0].id)
    recordStudy(lib, [...ids, lib.cards[0].id], '2026-12-25')
    expect(lib.cards.filter((c) => c.lastStudy === '2026-12-25')).toHaveLength(13)
    expect(lib.cards[0].count).toBe(3)
    expect(lib.cards[10].count).toBe(1)
  })
  it('keeps every round complete and avoids a repeat at the boundary', () => {
    const cards = library().cards
    let last = cards[0]
    for (let i = 0; i < 100; i++) {
      const round = shuffled(cards, last)
      expect(new Set(round)).toEqual(new Set(cards))
      expect(round[0]).not.toBe(last)
      last = round.at(-1)!
    }
    expect(shuffled([last], last)).toEqual([last])
    expect(cards[0].count).toBe(2)
  })
  it('uses the local calendar near midnight', () => {
    expect(today(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05')
    expect(today(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
  it('handles missing storage and rejects invalid progress', () => {
    expect(readLibrary(null)).toEqual(empty())
    const lib = library()
    expect(readLibrary(JSON.stringify(lib))).toEqual(lib)
    lib.cards[0].count = 0
    expect(() => readLibrary(JSON.stringify(lib))).toThrow()
  })
})

describe('CSV', () => {
  it('round trips every field with Japanese, multiline text, quotes and spreadsheet prefixes', () => {
    const lib = library()
    Object.assign(lib.cards[0], {
      question: '日本語, "ことば"',
      frontNote: '朝\n夜',
      answer: '=1+1',
      backNote: "'-quoted",
    })
    const csv = exportCsv(lib)
    expect(csv).toContain("'=1+1")
    expect(importCsv(empty(), csv).next).toEqual(lib)
  })
  it('merges edited text by ID and preserves more recent local progress', () => {
    const lib = library()
    const csv = exportCsv(lib).replace('食べる', '食べます')
    recordStudy(lib, [lib.cards[0].id], '2026-12-26')
    const { next, updated, added } = importCsv(lib, csv)
    expect([updated, added]).toEqual([20, 0])
    expect(next.cards[0]).toEqual({ ...lib.cards[0], question: '食べます' })
  })
  it('allows minimal headers and creates decks by name', () => {
    const result = importCsv(empty(), 'question,deck_name,answer\n山,Kanji,mountain\n水,Kanji,water')
    expect(result.next.decks).toHaveLength(1)
    expect(result.next.cards[1]).toMatchObject({ count: 0, lastStudy: '', frontNote: '', backNote: '' })
  })
  it.each(['bad,2026-02-29,1', 'bad,,3', 'bad,2026-10-01,0', 'bad,2026-12-32,4', 'ok,,'])(
    'rejects a bad file atomically (%s)',
    (row) => {
      const lib = empty()
      const csv =
        'deck_name,question,answer,card_id,last_study_date,study_count\nDeck,one,1,ok,,\nDeck,two,2,' + row
      expect(() => importCsv(lib, csv)).toThrow('Row 3')
      expect(lib).toEqual(empty())
    },
  )
})
