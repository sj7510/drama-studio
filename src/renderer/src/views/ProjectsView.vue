<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import type { ProjectSummary } from '@shared/types'
import PageHeader from '../components/PageHeader.vue'
import ProjectCard from '../components/ProjectCard.vue'
import ProjectTable from '../components/ProjectTable.vue'
import ProjectFormDialog from '../components/ProjectFormDialog.vue'
import EmptyState from '../components/EmptyState.vue'
import Icon from '../components/Icon.vue'
import { call } from '../composables/useApi'

const router = useRouter()
const projects = ref<ProjectSummary[]>([])
const keyword = ref('')
const viewMode = ref<'card' | 'list'>(
  localStorage.getItem('drama-studio.projects.view') === 'list' ? 'list' : 'card'
)
const loading = ref(true)
const showCreate = ref(false)
let debounceTimer = 0

async function load(): Promise<void> {
  loading.value = true
  const data = await call(window.api.projects.list(keyword.value))
  if (data) projects.value = data
  loading.value = false
}

function setViewMode(mode: 'card' | 'list'): void {
  viewMode.value = mode
  localStorage.setItem('drama-studio.projects.view', mode)
}

function onCreated(): void {
  showCreate.value = false
  void load()
}

watch(keyword, () => {
  window.clearTimeout(debounceTimer)
  debounceTimer = window.setTimeout(() => void load(), 300)
})

onMounted(load)
</script>

<template>
  <div class="page">
    <PageHeader title="项目">
      <div class="search-box">
        <Icon name="search" :size="14" />
        <input v-model="keyword" class="input input--search" placeholder="搜索项目名称" />
      </div>
      <button class="btn btn--primary" type="button" @click="showCreate = true">
        <Icon name="plus" :size="14" />
        新建项目
      </button>
    </PageHeader>

    <div class="toolbar">
      <div class="segmented">
        <button
          class="segmented__item"
          :class="{ 'is-active': viewMode === 'card' }"
          type="button"
          @click="setViewMode('card')"
        >
          卡片
        </button>
        <button
          class="segmented__item"
          :class="{ 'is-active': viewMode === 'list' }"
          type="button"
          @click="setViewMode('list')"
        >
          列表
        </button>
      </div>
      <span class="text-muted num">共 {{ projects.length }} 个项目</span>
    </div>

    <div v-if="loading && projects.length === 0" class="card card--pad text-muted">正在加载…</div>

    <EmptyState
      v-else-if="projects.length === 0"
      :title="keyword ? `没有匹配「${keyword}」的项目` : '还没有项目'"
      :desc="keyword ? '换个关键词试试' : '创建第一个短剧项目，系统会自动生成剧集记录'"
    >
      <button class="btn btn--primary" type="button" @click="showCreate = true">新建项目</button>
    </EmptyState>

    <div v-else-if="viewMode === 'card'" class="project-grid">
      <ProjectCard
        v-for="project in projects"
        :key="project.id"
        :project="project"
        @open="router.push(`/project/${project.id}`)"
      />
    </div>

    <ProjectTable v-else :projects="projects" @open="router.push(`/project/${$event}`)" />

    <ProjectFormDialog v-if="showCreate" @close="showCreate = false" @saved="onCreated" />
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.project-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 12px;
}
</style>
