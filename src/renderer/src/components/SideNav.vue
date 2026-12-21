<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Icon from './Icon.vue'
import { call } from '../composables/useApi'
import { toast } from '../composables/useToast'

const route = useRoute()
const router = useRouter()

const navItems = [
  { path: '/dashboard', label: '概览', icon: 'dashboard', match: '/dashboard' },
  { path: '/projects', label: '项目', icon: 'projects', match: '/project' },
  { path: '/members', label: '成员', icon: 'members', match: '/members' },
  { path: '/trash', label: '回收站', icon: 'trash', match: '/trash' }
]

const activeMatch = computed(() => route.path)

function isActive(match: string): boolean {
  return activeMatch.value.startsWith(match)
}

async function backup(): Promise<void> {
  const result = await call(window.api.system.backup())
  if (result && !result.canceled && result.path) {
    toast('备份完成')
  }
}

async function openDataDir(): Promise<void> {
  await call(window.api.system.openDataDir())
}
</script>

<template>
  <aside class="side-nav">
    <div class="side-nav__brand">
      <span class="side-nav__logo">短</span>
      <span class="side-nav__name">短剧工坊</span>
    </div>

    <nav class="side-nav__list">
      <button
        v-for="item in navItems"
        :key="item.path"
        class="side-nav__item"
        :class="{ 'is-active': isActive(item.match) }"
        type="button"
        @click="router.push(item.path)"
      >
        <Icon :name="item.icon" :size="16" />
        <span>{{ item.label }}</span>
      </button>
    </nav>

    <div class="side-nav__foot">
      <button class="side-nav__action" type="button" @click="backup">
        <Icon name="backup" :size="14" />
        备份数据
      </button>
      <button class="side-nav__action" type="button" @click="openDataDir">数据目录</button>
      <span class="side-nav__version">v0.1.0</span>
    </div>
  </aside>
</template>

<style scoped>
.side-nav {
  width: var(--sidebar-width);
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  background: var(--color-surface);
  border-right: 1px solid var(--color-border);
  padding: 0 10px 12px;
}

.side-nav__brand {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 54px;
  padding: 0 6px;
}

.side-nav__logo {
  width: 24px;
  height: 24px;
  border-radius: 7px;
  background: var(--color-primary);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.side-nav__name {
  font-size: 13.5px;
  font-weight: 600;
  letter-spacing: 0.3px;
}

.side-nav__list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-top: 6px;
}

.side-nav__item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 9px;
  height: 34px;
  padding: 0 10px;
  border-radius: var(--radius-control);
  color: var(--color-text-secondary);
  font-size: 13px;
  text-align: left;
  transition: background 0.12s, color 0.12s;
}

.side-nav__item:hover {
  background: var(--color-surface-alt);
  color: var(--color-text);
}

.side-nav__item.is-active {
  background: var(--color-primary-soft);
  color: var(--color-primary);
  font-weight: 500;
}

.side-nav__item.is-active::before {
  content: "";
  position: absolute;
  left: -10px;
  top: 8px;
  bottom: 8px;
  width: 2px;
  border-radius: 0 2px 2px 0;
  background: var(--color-primary);
}

.side-nav__foot {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-top: 10px;
  border-top: 1px solid var(--color-border);
}

.side-nav__action {
  display: flex;
  align-items: center;
  gap: 7px;
  height: 30px;
  padding: 0 10px;
  border-radius: var(--radius-control);
  color: var(--color-text-secondary);
  font-size: 12.5px;
  text-align: left;
}

.side-nav__action:hover {
  background: var(--color-surface-alt);
  color: var(--color-text);
}

.side-nav__version {
  padding: 6px 10px 0;
  color: var(--color-text-muted);
  font-size: 11px;
}
</style>
