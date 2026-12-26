import { ref, shallowRef, onMounted, onUnmounted } from 'vue'
import { empty, type Library } from './library'
import { readLibrary, writeLibrary, storageKey } from './storage'

export function useLibrary(onExternalChange: () => void) {
  const library = shallowRef<Library>(empty())
  const error = ref('')
  const unreadable = ref(false)
  const busy = ref(false)
  let snapshot: string | null = null

  function refresh() {
    try {
      const raw = localStorage.getItem(storageKey)
      if (raw === snapshot && !unreadable.value) return
      snapshot = raw
      onExternalChange()
      library.value = readLibrary(raw)
      unreadable.value = false
      error.value = ''
    } catch {
      library.value = empty()
      unreadable.value = true
      error.value =
        'Could not load saved data. Check browser storage and retry. Your saved data has not been overwritten.'
    }
  }

  async function save(next: Library | null) {
    if (busy.value || (unreadable.value && next)) return false
    busy.value = true
    try {
      const raw = next ? JSON.stringify(next) : null
      if (!(await writeLibrary(snapshot, raw))) {
        refresh()
        if (!unreadable.value)
          error.value = 'The library changed in another tab. Check the updated cards and try again.'
        return false
      }
      snapshot = raw
      library.value = next ?? empty()
      unreadable.value = false
      error.value = ''
      return true
    } catch {
      error.value = 'Could not save changes. Allow site storage or free up space, then try again.'
      return false
    } finally {
      busy.value = false
    }
  }

  function handleStorage(event: StorageEvent) {
    if (event.key === null || event.key === storageKey) refresh()
  }
  onMounted(() => {
    refresh()
    window.addEventListener('storage', handleStorage)
    window.addEventListener('pageshow', refresh)
    document.addEventListener('visibilitychange', refresh)
  })
  onUnmounted(() => {
    window.removeEventListener('storage', handleStorage)
    window.removeEventListener('pageshow', refresh)
    document.removeEventListener('visibilitychange', refresh)
  })
  return { library, save, busy, error, unreadable, refresh }
}
