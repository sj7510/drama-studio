<script setup lang="ts">
import { computed } from 'vue'
import type { ProjectTaskDto, TaskKey, TaskStatus } from '@shared/types'
import { PROJECT_TASKS, TASK_STATUS_META } from '@shared/domain'

const props = defineProps<{ tasks: ProjectTaskDto[] }>()
const emit = defineEmits<{ update: [taskKey: TaskKey, status: TaskStatus] }>()

const items = computed(() =>
  PROJECT_TASKS.map((task) => ({
    ...task,
    status: (props.tasks.find((item) => item.taskKey === task.key)?.status ?? 'todo') as TaskStatus
  }))
)
</script>

<template>
  <div class="task-list card">
    <div v-for="item in items" :key="item.key" class="task-list__row">
      <span class="task-list__name">{{ item.label }}</span>
      <div class="segmented">
        <button
          v-for="meta in TASK_STATUS_META"
          :key="meta.value"
          class="segmented__item"
          :class="{ 'is-active': item.status === meta.value, 'is-primary': item.status === meta.value }"
          type="button"
          @click="emit('update', item.key, meta.value)"
        >
          {{ meta.label }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.task-list {
  padding: 4px 16px;
}

.task-list__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 0;
  border-bottom: 1px solid #f1f3f6;
}

.task-list__row:last-child {
  border-bottom: none;
}

.task-list__name {
  font-size: 13px;
}
</style>
