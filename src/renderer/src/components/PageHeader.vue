<script setup lang="ts">
defineProps<{ title?: string }>()
</script>

<template>
  <header class="page-header">
    <h1 class="page-title">
      <slot name="title">{{ title }}</slot>
    </h1>
    <div class="page-header-actions">
      <slot />
    </div>
  </header>
</template>
