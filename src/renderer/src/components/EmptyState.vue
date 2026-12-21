<script setup lang="ts">
defineProps<{ title: string; desc?: string }>()
</script>

<template>
  <div class="empty">
    <span class="empty__title">{{ title }}</span>
    <span v-if="desc" style="font-size: 12.5px">{{ desc }}</span>
    <slot />
  </div>
</template>
