<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{ value: number; large?: boolean }>(), { large: false })
const width = computed(() => `${Math.min(100, Math.max(0, Math.round(props.value)))}%`)
</script>

<template>
  <div class="progress" :class="{ 'progress--lg': props.large }">
    <div class="progress__bar" :style="{ width }" />
  </div>
</template>
