<script setup lang="ts">
import type { MemberBrief } from '@shared/types'
import MemberAvatar from './MemberAvatar.vue'

defineProps<{ members: MemberBrief[]; max?: number }>()
</script>

<template>
  <span v-if="members.length === 0" class="text-muted" style="font-size: 12px">未分配成员</span>
  <span v-else class="avatar-stack">
    <MemberAvatar
      v-for="member in members.slice(0, max ?? 5)"
      :key="member.id"
      :name="member.name"
      :color="member.color"
      :size="22"
    />
    <span v-if="max && members.length > max" class="text-muted" style="font-size: 12px; margin-left: 8px">
      +{{ members.length - max }}
    </span>
  </span>
</template>
