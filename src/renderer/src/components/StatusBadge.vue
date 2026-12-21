<script setup lang="ts">
withDefaults(defineProps<{ label: string; color: string; bg: string; dot?: boolean }>(), {
  dot: false
})
</script>

<template>
  <span class="badge" :class="{ 'badge--dot': dot }" :style="{ color, background: bg }">
    {{ label }}
  </span>
</template>
