<script setup lang="ts">
import { reactive } from 'vue'
import { id, type Card, type Deck } from './library'
import { Trash2 } from '@lucide/vue'

const props = defineProps<{ card?: Card; decks: Deck[]; initialDeck: string; busy: boolean }>()
const emit = defineEmits<{ save: [card: Card]; remove: []; cancel: [] }>()
const draft = reactive<Card>(
  props.card
    ? { ...props.card }
    : {
        id: id(),
        deckId: props.initialDeck,
        question: '',
        frontNote: '',
        answer: '',
        backNote: '',
        lastStudy: '',
        count: 0,
      },
)
</script>

<template>
  <form @submit.prevent="emit('save', { ...draft })">
    <label
      >Deck
      <select v-model="draft.deckId" required>
        <option v-for="deck in decks" :key="deck.id" :value="deck.id">{{ deck.name }}</option>
      </select>
    </label>
    <label
      >Question<textarea
        v-model="draft.question"
        lang="ja"
        data-focus
        required
        rows="2"
        placeholder="食べる"
      ></textarea>
    </label>
    <label
      >Front note <small>Optional</small
      ><textarea v-model="draft.frontNote" lang="ja" rows="2" placeholder="毎朝パンを食べます。"></textarea>
    </label>
    <label>Answer<textarea v-model="draft.answer" required rows="2" placeholder="To eat"></textarea></label>
    <label
      >Back note <small>Optional</small
      ><textarea
        v-model="draft.backNote"
        rows="2"
        placeholder="たべる · I eat bread every morning."
      ></textarea>
    </label>
    <div class="actions">
      <button
        v-if="card"
        type="button"
        aria-label="Delete card"
        class="icon danger-link push"
        @click="emit('remove')"
      >
        <Trash2 />
      </button>
      <button type="button" class="secondary" @click="emit('cancel')">Cancel</button>
      <button class="primary" :disabled="busy || !draft.question.trim() || !draft.answer.trim()">
        {{ card ? 'Save changes' : 'Add card' }}
      </button>
    </div>
  </form>
</template>
