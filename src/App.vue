<script setup lang="ts">
import { computed, ref, shallowRef, onUnmounted } from 'vue'
import {
  ArrowRight,
  Check,
  ChevronDown,
  Download,
  Layers,
  ListFilter,
  Pencil,
  Plus,
  Search,
  Settings,
  Shuffle,
  Trash2,
  Upload,
  X,
} from '@lucide/vue'
import Dialog from './Dialog.vue'
import Study from './Study.vue'
import CardForm from './CardForm.vue'
import Filters from './Filters.vue'
import Welcome from './Welcome.vue'
import {
  addDeck,
  choose,
  keyOf,
  plural,
  recordStudy,
  type Card,
  type Deck,
  type Filters as FilterValues,
  type Library,
} from './library'
import { useLibrary } from './useLibrary'
import { download, importCsv } from './csv'
import { addSample, samples } from './samples'

const titles = {
  deck: 'New deck',
  manage: 'Manage decks',
  rename: 'Rename deck',
  deleteDeck: 'Delete deck?',
  card: 'Add card',
  edit: 'Edit card',
  deleteCard: 'Delete card?',
  filters: 'Select with filters',
  settings: 'Settings',
  reset: 'Reset all data?',
  import: 'Import CSV',
  export: 'Export CSV',
}
type Panel = keyof typeof titles
const panel = ref<Panel>()
const editing = ref<Card>()
const currentDeck = ref<Deck>()
const deckName = ref('')
const query = ref('')
const selected = ref<string[]>([])
const session = shallowRef<Card[]>([])
const preview = shallowRef<ReturnType<typeof importCsv>>()
const toast = ref('')
let timer: ReturnType<typeof setTimeout>
let importToken = 0
const { library: lib, busy, save, error, unreadable, refresh } = useLibrary(clearView)
const names = computed(() => new Map(lib.value.decks.map((d) => [d.id, d.name])))
const availableSamples = computed(() =>
  samples.filter((s) => !lib.value.decks.some((d) => keyOf(d.name) === keyOf(s.name))),
)
const active = computed(() => new Set(lib.value.active))
const checks = computed(() => new Set(selected.value))
const inDecks = computed(() => lib.value.cards.filter((c) => active.value.has(c.deckId)))
const listed = computed(() => {
  const q = keyOf(query.value)
  return q
    ? inDecks.value.filter((c) =>
        [c.question, c.frontNote, c.answer, c.backNote].some((t) => keyOf(t).includes(q)),
      )
    : inDecks.value
})
const allChecked = computed(
  () => listed.value.length > 0 && listed.value.every((c) => checks.value.has(c.id)),
)
const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' })
const displayDate = (d: string) => dateFormat.format(new Date(d + 'T12:00:00'))
const copy = () => structuredClone(lib.value)

function clearView() {
  session.value = []
  selected.value = []
  query.value = ''
  toast.value = ''
  close()
}
function close() {
  panel.value = undefined
  editing.value = undefined
  currentDeck.value = undefined
  deckName.value = ''
  preview.value = undefined
  importToken++
  if (!unreadable.value) error.value = ''
}
function open(view: Panel) {
  error.value = ''
  panel.value = view
}
function editCard(card: Card) {
  editing.value = card
  open('edit')
}
function manageDeck(deck: Deck, action: 'rename' | 'deleteDeck') {
  currentDeck.value = deck
  deckName.value = deck.name
  open(action)
}
function exportLibrary() {
  download(lib.value)
  close()
}
function notify(message: string) {
  clearTimeout(timer)
  toast.value = message
  timer = setTimeout(() => (toast.value = ''), 3000)
}
onUnmounted(() => clearTimeout(timer))

function pruneSelection() {
  const remaining = new Set(inDecks.value.map((c) => c.id))
  selected.value = selected.value.filter((id) => remaining.has(id))
}
async function finish(next: Library, message: string) {
  if (!(await save(next))) return
  pruneSelection()
  query.value = ''
  close()
  notify(message)
}

function saveDeck() {
  const next = copy()
  const name = deckName.value.trim()
  const deck = currentDeck.value
  if (!name) return
  if (next.decks.some((d) => d.id !== deck?.id && keyOf(d.name) === keyOf(name))) {
    error.value = 'This deck name is already in use.'
    return
  }
  if (deck) next.decks.find((d) => d.id === deck.id)!.name = name
  else addDeck(next, name)
  finish(next, deck ? 'Deck renamed' : 'Deck created')
}
function removeDeck() {
  const next = copy()
  const deckId = currentDeck.value!.id
  next.decks = next.decks.filter((d) => d.id !== deckId)
  next.cards = next.cards.filter((c) => c.deckId !== deckId)
  next.active = next.active.filter((d) => d !== deckId)
  finish(next, 'Deck deleted')
}
function sampleDeck(sample: (typeof samples)[number]) {
  const next = copy()
  addSample(next, sample)
  finish(next, sample.name + ' added')
}
async function toggleDeck(deckId?: string) {
  const next = copy()
  if (!deckId) next.active = next.decks.map((d) => d.id)
  else if (active.value.has(deckId)) next.active = next.active.filter((d) => d !== deckId)
  else next.active.push(deckId)
  if (await save(next)) pruneSelection()
}
function saveCard(card: Card) {
  const next = copy()
  const index = next.cards.findIndex((c) => c.id === card.id)
  if (index === -1) next.cards.push(card)
  else next.cards[index] = card
  if (!next.active.includes(card.deckId)) next.active.push(card.deckId)
  finish(next, index === -1 ? 'Card added' : 'Changes saved')
}
function removeCard() {
  const next = copy()
  next.cards = next.cards.filter((c) => c.id !== editing.value!.id)
  finish(next, 'Card deleted')
}
function toggleListed() {
  const ids = new Set(selected.value)
  for (const c of listed.value) {
    if (allChecked.value) ids.delete(c.id)
    else ids.add(c.id)
  }
  selected.value = Array.from(ids)
}
async function applyFilters(filters: FilterValues) {
  const chosen = choose(listed.value, filters)
  const next = copy()
  next.filters = filters
  if (await save(next)) {
    selected.value = chosen
    close()
    if (!chosen.length) notify('No cards matched. Adjust the filters to try again.')
  }
}
async function start() {
  if (!selected.value.length || busy.value) return
  const next = copy()
  const cards = recordStudy(next, selected.value)
  if (await save(next)) {
    toast.value = ''
    session.value = cards
    window.scrollTo(0, 0)
  }
}
async function loadFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const token = ++importToken
  preview.value = undefined
  error.value = ''
  try {
    const contents = await file.text()
    if (token === importToken) preview.value = importCsv(lib.value, contents)
  } catch (e) {
    if (token === importToken) error.value = e instanceof Error ? e.message : 'Could not read this file.'
    input.value = ''
  }
}
async function reset() {
  if (await save(null)) {
    clearView()
    notify('All app data cleared')
  }
}
</script>

<template>
  <header class="mast">
    <div class="wrap heading">
      <div class="brand"><img src="/mark.svg" alt="" />Kotoba</div>
      <nav v-if="!session.length" aria-label="Library tools">
        <button
          class="plain"
          aria-label="Import CSV"
          title="Import CSV"
          :disabled="unreadable"
          @click="open('import')"
        >
          <Upload /><span>Import CSV</span>
        </button>
        <button
          class="plain"
          aria-label="Export CSV"
          title="Export CSV"
          :disabled="unreadable || !lib.cards.length"
          @click="open('export')"
        >
          <Download /><span>Export CSV</span>
        </button>
        <span class="divider"></span>
        <button class="icon" aria-label="Settings" title="Settings" @click="open('settings')">
          <Settings />
        </button>
      </nav>
    </div>
  </header>
  <div v-if="unreadable" class="wrap recover">
    <h2>Saved data unavailable</h2>
    <p>Check your browser’s storage settings. Your library has not been overwritten.</p>
    <button class="secondary" @click="refresh">Retry</button>
  </div>
  <Study v-else-if="session.length" :cards="session" :names="names" @stop="session = []" />
  <Welcome v-else-if="!lib.decks.length" @create="open('deck')" @sample="sampleDeck(samples[$event])" />
  <main v-else class="wrap library">
    <div class="heading">
      <h1>My cards</h1>
      <button class="primary" @click="open('card')"><Plus />Add card</button>
    </div>
    <div class="deck-row">
      <button class="chip" :aria-pressed="active.size === lib.decks.length" @click="toggleDeck()">
        <Layers />All decks
      </button>
      <button
        v-for="d in lib.decks"
        :key="d.id"
        class="chip"
        :aria-pressed="active.has(d.id)"
        @click="toggleDeck(d.id)"
      >
        <Check v-if="active.has(d.id)" />{{ d.name }}
      </button>
      <button class="plain accent" @click="open('deck')"><Plus />New deck</button>
    </div>
    <div class="tools">
      <div class="search">
        <Search /><input type="search" v-model="query" aria-label="Search cards" placeholder="Search cards" />
      </div>
      <button class="secondary" @click="open('filters')"><ListFilter />Filters<ChevronDown /></button>
    </div>
    <div v-if="listed.length" class="list-head">
      <label class="inline"
        ><input
          type="checkbox"
          :checked="allChecked"
          :indeterminate="!allChecked && listed.some((c) => checks.has(c.id))"
          @change="toggleListed"
        />Select all</label
      >
      <span>{{ plural(listed.length) }}</span>
    </div>
    <ul class="cards" v-if="listed.length">
      <li v-for="card in listed" :key="card.id" :class="{ seen: card.count, checked: checks.has(card.id) }">
        <label>
          <input
            type="checkbox"
            v-model="selected"
            :value="card.id"
            :aria-label="'Select ' + card.question"
          />
          <span class="question"
            ><strong lang="ja">{{ card.question }}</strong
            ><small>{{ names.get(card.deckId) }}</small></span
          >
          <span class="status" v-if="card.count"
            >{{ displayDate(card.lastStudy) }}<small>{{ plural(card.count, 'session') }}</small></span
          >
          <span class="status" v-else>Never seen</span>
        </label>
        <button
          class="icon"
          :aria-label="'Edit ' + card.question"
          @click="editCard(card)"
        >
          <Pencil />
        </button>
      </li>
    </ul>
    <div class="empty" v-else>
      <Layers />
      <h2>
        {{ !active.size ? 'Choose a deck' : query ? 'No matching cards' : 'No cards in these decks yet' }}
      </h2>
      <button class="secondary" v-if="!active.size" @click="toggleDeck()">Show all decks</button>
      <button class="secondary" v-else-if="query" @click="query = ''">Clear search</button>
      <button class="secondary" v-else @click="open('card')">Add your first card</button>
    </div>
    <div class="dock">
      <div class="wrap heading">
        <div class="inline">
          <strong aria-live="polite">{{ selected.length }} selected</strong>
          <button v-if="selected.length" class="plain" aria-label="Clear selection" @click="selected = []">
            <X /><span>Clear</span>
          </button>
        </div>
        <button class="primary" :disabled="!selected.length || busy" @click="start">
          <Shuffle />Start study ({{ selected.length }})<ArrowRight />
        </button>
      </div>
    </div>
  </main>
  <div v-if="!panel && (toast || error)" class="toast" role="status">{{ error || toast }}</div>
  <Dialog v-if="panel" :key="panel" :title="titles[panel]" :error="error" @close="close">
    <form v-if="panel === 'deck' || panel === 'rename'" @submit.prevent="saveDeck">
      <label
        >Deck name<input v-model="deckName" placeholder="e.g. Everyday Japanese" data-focus required
      /></label>
      <div class="actions">
        <button class="secondary" type="button" @click="close">Cancel</button>
        <button class="primary" :disabled="!deckName.trim() || busy">
          {{ currentDeck ? 'Save changes' : 'Create deck' }}
        </button>
      </div>
      <template v-if="!currentDeck && availableSamples.length">
        <hr />
        <p class="muted">Or add a starter deck</p>
        <div class="inline starter-actions">
          <button
            v-for="s in availableSamples"
            :key="s.name"
            type="button"
            class="chip"
            @click="sampleDeck(s)"
          >
            <Plus />{{ s.name }}
          </button>
        </div>
      </template>
    </form>
    <template v-else-if="panel === 'manage'">
      <div v-for="deck of lib.decks" :key="deck.id" class="manage-item">
        <strong class="push">{{ deck.name }}</strong>
        <button
          class="icon"
          :aria-label="'Rename ' + deck.name"
          @click="manageDeck(deck, 'rename')"
        >
          <Pencil />
        </button>
        <button
          class="icon danger-link"
          :aria-label="'Delete ' + deck.name"
          @click="manageDeck(deck, 'deleteDeck')"
        >
          <Trash2 />
        </button>
      </div>
    </template>
    <CardForm
      v-else-if="panel === 'card' || panel === 'edit'"
      :card="editing"
      :decks="lib.decks"
      :busy="busy"
      :initial-deck="lib.active[lib.active.length - 1] || lib.decks[0].id"
      @remove="open('deleteCard')"
      @save="saveCard"
      @cancel="close"
    />
    <template v-else-if="panel === 'deleteCard' || panel === 'deleteDeck'">
      <p v-if="editing">Permanently delete “{{ editing.question }}” and its study progress?</p>
      <p v-else>
        Permanently delete “{{ currentDeck?.name }}” and all
        {{ plural(lib.cards.filter((c) => c.deckId === currentDeck?.id).length) }} in it?
      </p>
      <div class="actions">
        <button class="secondary" @click="close">Cancel</button>
        <button class="danger" :disabled="busy" @click="editing ? removeCard() : removeDeck()">
          Delete {{ editing ? 'card' : 'deck' }}
        </button>
      </div>
    </template>
    <Filters
      v-else-if="panel === 'filters'"
      :filters="lib.filters"
      :cards="listed"
      :busy="busy"
      @apply="applyFilters"
    />
    <template v-else-if="panel === 'settings'">
      <p class="muted">
        Cards and preferences stay in this browser on this site. Export a CSV to move your cards and progress
        to another device.
      </p>
      <button v-if="lib.decks.length && !unreadable" class="secondary" @click="open('manage')">
        <Layers />Manage decks
      </button>
      <hr />
      <button class="danger-link plain" @click="open('reset')"><Trash2 />Reset all data</button>
    </template>
    <template v-else-if="panel === 'reset'">
      <p v-if="unreadable">
        Resetting will permanently erase the unreadable library and all app preferences.
      </p>
      <p v-else>
        This will permanently delete
        <b>{{ plural(lib.decks.length, 'deck') }} and {{ plural(lib.cards.length) }}</b
        >, all study progress and preferences from this browser, including other open tabs.
      </p>
      <p>This cannot be undone.</p>
      <button v-if="lib.cards.length && !unreadable" class="secondary" @click="download(lib)">
        <Download />Export CSV
      </button>
      <div class="actions">
        <button class="secondary" @click="close">Cancel</button>
        <button class="danger" :disabled="busy" @click="reset">Delete all data</button>
      </div>
    </template>
    <template v-else-if="panel === 'import'">
      <p>
        Choose a UTF-8 CSV with <code>deck_name</code>, <code>question</code> and <code>answer</code>. Notes,
        IDs and progress are optional.
      </p>
      <button class="plain accent" @click="download({ ...lib, cards: [] })">
        <Download />Download template
      </button>
      <label>CSV file<input type="file" accept=".csv,text/csv" @change="loadFile" /></label>
      <p class="muted">
        Matching card IDs update text and keep local progress. Rows without a card ID create a new card every
        time.
      </p>
      <p v-if="preview" role="status">{{ preview.added }} new · {{ preview.updated }} to update</p>
      <div class="actions">
        <button class="secondary" @click="close">Cancel</button>
        <button
          class="primary"
          :disabled="!preview || busy"
          @click="preview && finish(preview.next, 'CSV imported')"
        >
          Import cards
        </button>
      </div>
    </template>
    <template v-else-if="panel === 'export'">
      <p>
        Download all {{ plural(lib.cards.length) }} with deck details, notes and study progress. Empty decks
        and preferences are excluded.
      </p>
      <div class="actions">
        <button class="secondary" @click="close">Cancel</button>
        <button class="primary" @click="exportLibrary">
          <Download />Download CSV
        </button>
      </div>
    </template>
  </Dialog>
</template>
