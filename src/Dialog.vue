<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { X } from '@lucide/vue'

defineProps<{ title: string; error: string }>()
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()
onMounted(() => {
  dialog.value?.showModal()
  dialog.value?.querySelector<HTMLElement>('[data-focus]')?.focus()
})
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <dialog
    ref="dialog"
    aria-labelledby="dialog-title"
    @cancel.prevent="emit('close')"
    @click.self="emit('close')"
  >
    <div class="modal">
      <div class="heading">
        <h2 id="dialog-title">{{ title }}</h2>
        <button class="icon" aria-label="Close" @click="emit('close')"><X /></button>
      </div>
      <p v-if="error" role="alert" class="alert">{{ error }}</p>
      <slot />
    </div>
  </dialog>
</template>
