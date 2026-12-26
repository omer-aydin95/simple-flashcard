import Papa from 'papaparse'
import { addDeck, id, keyOf, validProgress, type Library } from './library'

const columns = [
  'deck_id',
  'deck_name',
  'card_id',
  'question',
  'front_note',
  'answer',
  'back_note',
  'last_study_date',
  'study_count',
]
const formula = /^['=+@\-\t\r\n]/
function safe(value: string) {
  return formula.test(value) ? "'" + value : value
}
function unescapeCell(value: string) {
  return value.startsWith("'") && formula.test(value.slice(1)) ? value.slice(1) : value
}

export function exportCsv(lib: Library) {
  const names = new Map(lib.decks.map((d) => [d.id, d.name]))
  const rows = lib.cards.map((c) =>
    [
      c.deckId,
      names.get(c.deckId)!,
      c.id,
      c.question,
      c.frontNote,
      c.answer,
      c.backNote,
      c.lastStudy,
      String(c.count),
    ].map(safe),
  )
  return '\uFEFF' + Papa.unparse({ fields: columns, data: rows })
}

export function download(lib: Library) {
  const url = URL.createObjectURL(new Blob([exportCsv(lib)], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'kotoba-cards.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}

// Stage the entire file before touching the stored library.
export function importCsv(lib: Library, source: string) {
  const parsed = Papa.parse<string[]>(source.replace(/^\uFEFF/, ''), {
    skipEmptyLines: 'greedy',
    delimiter: ',',
  })
  if (parsed.errors.length) throw new Error('CSV error. ' + parsed.errors[0].message)
  const [head, ...rows] = parsed.data
  const headers = head?.map((h) => h.trim().toLowerCase()) ?? []
  if (
    !['deck_name', 'question', 'answer'].every((h) => headers.includes(h)) ||
    new Set(headers).size !== headers.length
  )
    throw new Error('Use unique column names including deck_name, question and answer.')
  if (!rows.length) throw new Error('This file has no card rows.')
  const next = structuredClone(lib)
  const existing = new Map(next.cards.map((c) => [c.id, c]))
  const seen = new Set<string>()
  let added = 0,
    updated = 0

  rows.forEach((row, index) => {
    const problem = (message: string) => new Error('Row ' + (index + 2) + ' — ' + message)
    if (row.length !== headers.length) throw problem('Check the number of columns.')
    const get = (name: string) => unescapeCell(row[headers.indexOf(name)] ?? '')
    const name = get('deck_name').trim()
    const cardId = get('card_id').trim() || id()
    const content = {
      question: get('question'),
      answer: get('answer'),
      frontNote: get('front_note'),
      backNote: get('back_note'),
    }
    if (!name || !content.question.trim() || !content.answer.trim())
      throw problem('Deck, question and answer are required.')
    if (seen.has(cardId)) throw problem('Duplicate card ID in this file.')
    seen.add(cardId)
    const card = existing.get(cardId)
    if (card) {
      Object.assign(card, content)
      updated++
      return
    }
    const lastStudy = get('last_study_date').trim()
    const rawCount = get('study_count').trim() || '0'
    const count = Number(rawCount)
    if (!/^\d+$/.test(rawCount) || !validProgress(lastStudy, count))
      throw problem('Use YYYY-MM-DD with a positive study count, or leave both progress fields blank.')
    const deckId = get('deck_id').trim()
    const deck =
      next.decks.find((d) => d.id === deckId) ?? next.decks.find((d) => keyOf(d.name) === keyOf(name))
    const target = deck?.id ?? addDeck(next, name, deckId || id())
    if (!next.active.includes(target)) next.active.push(target)
    next.cards.push({ ...content, id: cardId, deckId: target, count, lastStudy })
    added++
  })
  return { next, added, updated }
}
