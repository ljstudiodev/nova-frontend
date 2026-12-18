<template>
  <div class="modal-body flex-1 overflow-y-auto bg-zinc-100 dark:bg-zinc-850">
    <slot />
  </div>
</template>

<script setup>
// Scrollable body of a modal: a tinted surface so the white, borderless fields stand out.
import { provideFormFieldStyle } from '@/composables/useFormFieldStyle'

// Every FormInput / FormSelect / FormMultiSelect inside gets the floating,
// borderless look (icon + label that moves up) without per-field props.
provideFormFieldStyle({ floating: true, flat: true })
</script>
