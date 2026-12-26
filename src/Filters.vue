<script setup lang="ts">
import { computed, reactive } from 'vue'
import { defaults, matches, plural, type Filters, type Card } from './library'
import { Shuffle } from '@lucide/vue'
const props = defineProps<{ filters: Filters; cards: Card[]; busy: boolean }>()
const emit = defineEmits<{ apply: [f: Filters] }>()
const draft = reactive({ ...props.filters })
const available = computed(() => matches(props.cards, draft).length)
const invalidDates = computed(() => draft.studied && draft.to && draft.from > draft.to)
</script>

<template>
  <form @submit.prevent="emit('apply', { ...draft })">
    <p class="muted">
      Apply to the current list, then adjust individual cards. This replaces your current selection.
    </p>
    <div class="checks">
      <label><input type="checkbox" v-model="draft.unseen" />Never seen</label>
      <label><input type="checkbox" v-model="draft.studied" />Previously studied</label>
    </div>
    <fieldset :disabled="!draft.studied">
      <legend>Last studied</legend>
      <div class="range">
        <label>From<input type="date" v-model="draft.from" /></label>
        <label>To<input type="date" v-model="draft.to" /></label>
      </div>
      <p class="alert" v-if="invalidDates">Choose an end date on or after the start date.</p>
    </fieldset>
    <label
      >Card limit<input
        v-model.number="draft.limit"
        type="number"
        min="0"
        step="1"
        placeholder="All matches"
        inputmode="numeric"
    /></label>
    <p class="hint">Leave blank or enter 0 to select all matches.</p>
    <label class="inline"><input type="checkbox" v-model="draft.random" /><Shuffle /> Pick randomly</label>
    <p class="muted">
      {{ plural(available) }} {{ available === 1 ? 'matches' : 'match' }} your filters. Study order is always
      shuffled.
    </p>
    <div class="actions">
      <button type="button" class="plain" @click="Object.assign(draft, defaults())">Reset filters</button>
      <button class="primary" :disabled="!!invalidDates || busy || (!draft.studied && !draft.unseen)">
        Select {{ plural(Math.min(draft.limit || available, available)) }}
      </button>
    </div>
  </form>
</template>
