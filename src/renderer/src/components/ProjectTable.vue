<script setup lang="ts">
import type { ProjectSummary } from '@shared/types'
import { formatDate, projectStatusMeta } from '@shared/domain'
import ProgressBar from './ProgressBar.vue'
import StatusBadge from './StatusBadge.vue'
import MemberChips from './MemberChips.vue'

defineProps<{ projects: ProjectSummary[] }>()
const emit = defineEmits<{ open: [id: string] }>()
</script>

<template>
  <table class="table">
    <thead>
      <tr>
        <th style="width: 30%">项目名称</th>
        <th style="width: 88px">状态</th>
        <th style="width: 210px">集完成度</th>
        <th style="width: 96px">整剧工作</th>
        <th style="width: 128px">协作成员</th>
        <th>时间</th>
      </tr>
    </thead>
    <tbody>
      <tr
        v-for="project in projects"
        :key="project.id"
        class="is-clickable"
        @click="emit('open', project.id)"
      >
        <td>
          <b>{{ project.name }}</b>
        </td>
        <td>
          <StatusBadge
            :label="projectStatusMeta(project.status).label"
            :color="projectStatusMeta(project.status).color"
            :bg="projectStatusMeta(project.status).bg"
          />
        </td>
        <td>
          <div class="row" style="gap: 9px">
            <ProgressBar :value="project.episodeProgress" style="width: 64px; flex-shrink: 0" />
            <span class="progress-text num">
              {{ project.episodeDone }}/{{ project.episodeTotal }} · {{ project.episodeProgress }}%
            </span>
          </div>
        </td>
        <td class="text-secondary num">{{ project.taskDone }}/4</td>
        <td><MemberChips :members="project.members" :max="3" /></td>
        <td class="text-muted num">
          {{ formatDate(project.startDate) }} ~ {{ formatDate(project.plannedEndDate) }}
        </td>
      </tr>
      <tr v-if="projects.length === 0">
        <td colspan="6" class="table__empty">没有匹配的项目</td>
      </tr>
    </tbody>
  </table>
</template>

<style scoped>
.progress-text {
  color: var(--color-text-secondary);
  font-size: 12.5px;
  white-space: nowrap;
}
</style>
