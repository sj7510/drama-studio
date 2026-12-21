<script setup lang="ts">
const icons: Record<string, string[]> = {
  dashboard: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M14 14h6v6h-6z'],
  projects: ['M3 7.5A1.5 1.5 0 0 1 4.5 6h3.6l1.8 2.2h9.6A1.5 1.5 0 0 1 21 9.7v7.8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z'],
  members: [
    'M15.5 19v-1.4a3.6 3.6 0 0 0-3.6-3.6H7.6A3.6 3.6 0 0 0 4 17.6V19',
    'M13.4 7.4a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 0 1 6.4 0z',
    'M19.5 19v-1.4a3.6 3.6 0 0 0-2.6-3.4',
    'M15.2 4.4a3.2 3.2 0 0 1 0 6'
  ],
  trash: [
    'M4 7h16',
    'M9.5 7V5.6A1.6 1.6 0 0 1 11.1 4h1.8a1.6 1.6 0 0 1 1.6 1.6V7',
    'M6.6 7l.8 11.2A1.7 1.7 0 0 0 9.1 20h5.8a1.7 1.7 0 0 0 1.7-1.6L17.4 7'
  ],
  search: ['M10.8 4.6a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4z', 'M15.4 15.4L20 20'],
  plus: ['M12 5v14', 'M5 12h14'],
  close: ['M6 6l12 12', 'M18 6L6 18'],
  edit: ['M4 20h4l10-10-4-4L4 16z', 'M13.6 6.4l4 4'],
  arrowLeft: ['M15 5l-7 7 7 7'],
  check: ['M5 12.5l4.5 4.5L19 7'],
  backup: ['M12 4v10', 'M8 10.5l4 4 4-4', 'M5 19h14']
}

const props = withDefaults(defineProps<{ name: keyof typeof icons | string; size?: number }>(), {
  size: 16
})

const paths = (): string[] => icons[props.name] ?? []
</script>

<template>
  <svg
    :width="props.size"
    :height="props.size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.7"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path v-for="d in paths()" :key="d" :d="d" />
  </svg>
</template>
