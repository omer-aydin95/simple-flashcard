<script setup lang="ts">
import { Plus, ArrowRight, Layers } from '@lucide/vue'
import { samples } from './samples'
defineEmits<{ create: []; sample: [index: number] }>()
</script>

<template>
  <main class="wrap welcome">
    <section class="hero">
      <div class="hero-copy">
        <h1>Create your first deck</h1>
        <p>Build Japanese flashcards for vocabulary, kanji and grammar. Study at your own pace.</p>
        <button class="primary" @click="$emit('create')"><Plus />Create deck</button>
      </div>
    </section>
    <section>
      <h2>Starter decks</h2>
      <p class="muted">Add a ready-made deck to try your first study session.</p>
      <div class="starters">
        <button
          v-for="(sample, i) of samples"
          :key="sample.name"
          class="sample"
          :aria-label="'Add ' + sample.name + ' starter deck'"
          @click="$emit('sample', i)"
        >
          <img :src="'./' + sample.art + '.svg'" alt="" />
          <span
            ><strong>{{ sample.name }}</strong
            ><small><Layers />{{ sample.cards.length }} cards</small></span
          >
          <ArrowRight />
        </button>
      </div>
    </section>
  </main>
</template>
