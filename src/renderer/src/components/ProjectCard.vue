<script setup lang="ts">
import { computed } from 'vue'
import type { ProjectSummary } from '@shared/types'
import { deadlineInfo, formatDate, projectStatusMeta } from '@shared/domain'
import ProgressBar from './ProgressBar.vue'
import StatusBadge from './StatusBadge.vue'
import MemberChips from './MemberChips.vue'

const props = defineProps<{ project: ProjectSummary }>()
const emit = defineEmits<{ open: [] }>()

const status = computed(() => projectStatusMeta(props.project.status))
const deadline = computed(() => deadlineInfo(props.project.plannedEndDate, props.project.status))
const dateRange = computed(
  () => `${formatDate(props.project.startDate)} → ${formatDate(props.project.plannedEndDate)}`
)
</script>

<template>
  <article class="project-card" @click="emit('open')">
    <div class="project-card__head">
      <h3 class="project-card__title" :title="props.project.name">{{ props.project.name }}</h3>
      <StatusBadge :label="status.label" :color="status.color" :bg="status.bg" />
    </div>

    <div class="project-card__meta">
      <span class="num">{{ dateRange }}</span>
      <span v-if="deadline.text" :class="{ 'is-danger': deadline.tone === 'danger' }">
        {{ deadline.text }}
      </span>
    </div>

    <div class="project-card__progress">
      <div class="spread" style="margin-bottom: 6px">
        <span class="text-secondary">集完成度</span>
        <b class="num">{{ props.project.episodeDone }} / {{ props.project.episodeTotal }} 集 · {{ props.project.episodeProgress }}%</b>
      </div>
      <ProgressBar :value="props.project.episodeProgress" />
    </div>

    <div class="project-card__foot">
      <MemberChips :members="props.project.members" :max="5" />
      <span class="text-muted num">整剧工作 {{ props.project.taskDone }}/4</span>
    </div>
  </article>
</template>

<style scoped>
.project-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 15px 16px;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  cursor: pointer;
  transition: border-color 0.12s, box-shadow 0.12s;
}

.project-card:hover {
  border-color: #b9c8ef;
  box-shadow: 0 4px 14px rgba(59, 111, 224, 0.07);
}

.project-card__head {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.project-card__title {
  flex: 1;
  min-width: 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.45;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.project-card__meta {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  color: var(--color-text-muted);
  margin-top: -4px;
}

.project-card__meta .is-danger {
  color: var(--color-danger);
}

.project-card__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 11px;
  border-top: 1px solid #f1f3f6;
  font-size: 12px;
}
</style>
