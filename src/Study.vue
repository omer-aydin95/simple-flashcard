<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { shuffled, type Card } from './library'
import { ArrowRight, RotateCw, X } from '@lucide/vue'
const props = defineProps<{ cards: Card[]; names: Map<string, string> }>()
const emit = defineEmits<{ stop: [] }>()
const order = ref(shuffled(props.cards))
const index = ref(0)
const round = ref(1)
const back = ref(false)
const current = computed(() => order.value[index.value])
function advance() {
  if (!back.value) {
    back.value = true
    return
  }
  back.value = false
  if (index.value === order.value.length - 1) {
    order.value = shuffled(order.value, current.value)
    index.value = 0
    round.value++
  } else index.value++
}
function keydown(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('stop')
  if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
    e.preventDefault()
    if (!e.repeat) advance()
  }
}
onMounted(() => window.addEventListener('keydown', keydown))
onUnmounted(() => window.removeEventListener('keydown', keydown))
</script>

<template>
  <main class="study">
    <div class="heading">
      <strong>Round {{ round }}　·　{{ index + 1 }} / {{ order.length }}</strong>
      <button class="secondary" @click="emit('stop')"><X />Stop study</button>
    </div>
    <progress :max="order.length" :value="index + 1" aria-label="Round progress"></progress>
    <article class="study-card" aria-live="polite">
      <div class="deck-tag">{{ names.get(current.deckId) }}</div>
      <div class="face" :key="current.id + String(back) + round">
        <small>{{ back ? 'Answer' : 'Question' }}</small>
        <h1 :lang="back ? undefined : 'ja'">{{ back ? current.answer : current.question }}</h1>
        <p :lang="back ? undefined : 'ja'">{{ back ? current.backNote : current.frontNote }}</p>
      </div>
      <button class="primary" @click="advance">
        {{ back ? 'Next card' : 'Show answer' }}<ArrowRight v-if="back" /><RotateCw v-else />
      </button>
    </article>
    <p class="shortcut">Press Space to reveal or continue</p>
  </main>
</template>
