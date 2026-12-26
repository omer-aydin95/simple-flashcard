export interface Deck {
  id: string
  name: string
}
export interface Content {
  question: string
  frontNote: string
  answer: string
  backNote: string
}
export interface Card extends Content {
  id: string
  deckId: string
  lastStudy: string
  count: number
}
export interface Filters {
  unseen: boolean
  studied: boolean
  from: string
  to: string
  limit: number | ''
  random: boolean
}
export interface Library {
  decks: Deck[]
  cards: Card[]
  active: string[]
  filters: Filters
}

export const defaults = (): Filters => ({
  unseen: true,
  studied: true,
  from: '',
  to: '',
  limit: '',
  random: false,
})
export const empty = (): Library => ({ decks: [], cards: [], active: [], filters: defaults() })
export const id = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => n.toString(16).padStart(8, '0')).join('')
export const keyOf = (name: string) => name.trim().toLowerCase()
export const plural = (n: number, word = 'card') => n + ' ' + word + (n === 1 ? '' : 's')

export function addDeck(lib: Library, name: string, deckId = id()) {
  if (!name.trim()) throw new Error('Enter a deck name.')
  if (lib.decks.some((d) => keyOf(d.name) === keyOf(name)))
    throw new Error('That deck name is already in use.')
  lib.decks.push({ id: deckId, name: name.trim() })
  lib.active.push(deckId)
  return deckId
}

export function today(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((v) => String(v).padStart(2, '0'))
    .join('-')
}

export function validProgress(lastStudy: string, count: number) {
  if (lastStudy === '') return count === 0
  const time = Date.parse(lastStudy)
  return (
    Number.isSafeInteger(count) &&
    count > 0 &&
    Number.isFinite(time) &&
    /^\d{4}-\d\d-\d\d$/.test(lastStudy) &&
    new Date(time).toISOString().slice(0, 10) === lastStudy
  )
}

export function shuffled<T>(items: T[], previous?: T): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  if (copy.length > 1 && copy[0] === previous) {
    const other = 1 + Math.floor(Math.random() * (copy.length - 1))
    ;[copy[0], copy[other]] = [copy[other], copy[0]]
  }
  return copy
}

export function matches(cards: Card[], f: Filters) {
  return cards.filter((c) =>
    c.count === 0
      ? f.unseen
      : f.studied && (!f.from || c.lastStudy >= f.from) && (!f.to || c.lastStudy <= f.to),
  )
}

export function choose(cards: Card[], f: Filters) {
  const pool = matches(cards, f)
  return (f.random ? shuffled(pool) : pool).slice(0, f.limit || pool.length).map((c) => c.id)
}

export function recordStudy(lib: Library, selected: string[], date = today()) {
  const ids = new Set(selected)
  const cards = lib.cards.filter((c) => ids.has(c.id))
  if (!cards.length || cards.length !== ids.size) throw new Error('Check the selected cards and try again.')
  for (const card of cards) {
    card.lastStudy = date
    card.count++
  }
  return cards
}
