<script setup lang="ts">
import { toasts } from '../composables/useToast'
</script>

<template>
  <div class="toast-stack">
    <div
      v-for="item in toasts"
      :key="item.id"
      class="toast"
      :class="{ 'toast--error': item.type === 'error' }"
    >
      {{ item.text }}
    </div>
  </div>
</template>
