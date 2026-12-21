<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{ name?: string | null; color?: string | null; size?: number }>(),
  { name: '', color: '', size: 22 }
)

const initial = computed(() => (props.name ?? '').trim().slice(0, 1) || '?')

const style = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
  fontSize: `${Math.max(10, Math.round(props.size * 0.42))}px`,
  background: props.color || undefined
}))
</script>

<template>
  <span
    class="avatar"
    :class="{ 'avatar--empty': !props.color }"
    :style="style"
    :title="props.name || '未分配'"
  >
    {{ initial }}
  </span>
</template>
