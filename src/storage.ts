import { empty, validProgress, type Library } from './library'

export const storageKey = 'kotoba.library.v1'

export function readLibrary(raw: string | null): Library {
  if (raw === null) return empty()
  const lib: Library = JSON.parse(raw)
  const decks = new Set(lib.decks.map((d) => d.id))
  const ids = new Set(lib.cards.map((c) => c.id))
  const f = lib.filters
  if (
    decks.size !== lib.decks.length ||
    ids.size !== lib.cards.length ||
    !lib.decks.every(
      (d) => typeof d.name === 'string' && d.name.trim() && typeof d.id === 'string' && d.id,
    ) ||
    !lib.cards.every(
      (c) =>
        decks.has(c.deckId) &&
        typeof c.id === 'string' &&
        c.id &&
        [c.question, c.answer, c.frontNote, c.backNote].every((x) => typeof x === 'string') &&
        validProgress(c.lastStudy, c.count),
    ) ||
    !lib.active.every((d) => decks.has(d)) ||
    !f ||
    ![f.random, f.studied, f.unseen].every((x) => typeof x === 'boolean') ||
    typeof f.from !== 'string' ||
    typeof f.to !== 'string' ||
    !(f.limit === '' || Number.isSafeInteger(f.limit))
  ) {
    throw new Error('Invalid saved library')
  }
  return lib
}

// Compare the stored snapshot while holding the lock, including when a suspended tab wakes.
export async function writeLibrary(expected: string | null, next: string | null) {
  function commit() {
    if (localStorage.getItem(storageKey) !== expected) return false
    if (next === null) localStorage.removeItem(storageKey)
    else localStorage.setItem(storageKey, next)
    return true
  }
  return navigator.locks ? navigator.locks.request(storageKey, commit) : commit()
}
