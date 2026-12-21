<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { DashboardSummary } from '@shared/types'
import PageHeader from '../components/PageHeader.vue'
import ProgressBar from '../components/ProgressBar.vue'
import EmptyState from '../components/EmptyState.vue'
import { call } from '../composables/useApi'

const router = useRouter()
const summary = ref<DashboardSummary | null>(null)
const loading = ref(true)

async function load(): Promise<void> {
  loading.value = true
  const data = await call(window.api.dashboard.summary())
  if (data) summary.value = data
  loading.value = false
}

onMounted(load)
</script>

<template>
  <div class="page">
    <PageHeader title="概览" />

    <template v-if="loading && !summary">
      <div class="card card--pad text-muted">正在加载…</div>
    </template>

    <template v-else-if="summary">
      <div class="stat-grid">
        <div class="stat card">
          <span class="stat__label">进行中项目</span>
          <span class="stat__value num">{{ summary.activeCount }}</span>
        </div>
        <div class="stat card">
          <span class="stat__label">总集数</span>
          <span class="stat__value num">{{ summary.totalEpisodes }}</span>
        </div>
        <div class="stat card">
          <span class="stat__label">已完成集数</span>
          <span class="stat__value num">{{ summary.doneEpisodes }}</span>
        </div>
        <div class="stat card">
          <span class="stat__label">平均完成度</span>
          <span class="stat__value num">{{ summary.avgProgress }}<i>%</i></span>
        </div>
      </div>

      <div class="section-title">项目进度</div>

      <EmptyState
        v-if="summary.projects.length === 0"
        title="还没有项目"
        desc="创建第一个短剧项目后，这里会显示每部剧的完成度"
      >
        <button class="btn btn--primary" type="button" @click="router.push('/projects')">
          去创建项目
        </button>
      </EmptyState>

      <div v-else class="card progress-list">
        <button
          v-for="project in summary.projects"
          :key="project.id"
          class="progress-row"
          type="button"
          @click="router.push(`/project/${project.id}`)"
        >
          <span class="progress-row__name" :title="project.name">{{ project.name }}</span>
          <ProgressBar :value="project.overallProgress" class="progress-row__bar" />
          <span class="progress-row__meta num">
            {{ project.episodeDone }}/{{ project.episodeTotal }} 集 · {{ project.overallProgress }}%
          </span>
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 14px 16px;
}

.stat__label {
  font-size: 12px;
  color: var(--color-text-secondary);
}

.stat__value {
  font-size: 27px;
  font-weight: 600;
  line-height: 1.25;
}

.stat__value i {
  font-size: 14px;
  font-weight: 500;
  font-style: normal;
  color: var(--color-text-secondary);
  margin-left: 2px;
}

.progress-list {
  padding: 2px 16px;
}

.progress-row {
  display: flex;
  align-items: center;
  gap: 16px;
  width: 100%;
  height: 50px;
  padding: 0;
  border-bottom: 1px solid #f1f3f6;
  text-align: left;
  transition: background 0.12s;
}

.progress-row:last-child {
  border-bottom: none;
}

.progress-row:hover {
  background: #fafbff;
}

.progress-row__name {
  width: 220px;
  flex-shrink: 0;
  font-size: 13px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.progress-row__bar {
  flex: 1;
}

.progress-row__meta {
  width: 150px;
  flex-shrink: 0;
  text-align: right;
  font-size: 12.5px;
  color: var(--color-text-secondary);
}
</style>
