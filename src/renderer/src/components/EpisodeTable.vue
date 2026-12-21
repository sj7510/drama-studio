<script setup lang="ts">
import type { EpisodeDto, EpisodeStatus, MemberBrief } from '@shared/types'
import { EPISODE_STATUS_META, episodeStatusMeta, formatDateTime } from '@shared/domain'
import MemberAvatar from './MemberAvatar.vue'

const props = defineProps<{ episodes: EpisodeDto[]; members: MemberBrief[] }>()
const emit = defineEmits<{
  statusChange: [episodeNo: number, status: EpisodeStatus]
  ownerChange: [episodeNo: number, ownerId: string | null]
}>()

function statusStyle(status: EpisodeStatus): Record<string, string> {
  const meta = episodeStatusMeta(status)
  return { color: meta.color, borderColor: `${meta.color}55` }
}

function onStatus(event: Event, episodeNo: number): void {
  const value = (event.target as HTMLSelectElement).value as EpisodeStatus
  emit('statusChange', episodeNo, value)
}

function onOwner(event: Event, episodeNo: number): void {
  const value = (event.target as HTMLSelectElement).value
  emit('ownerChange', episodeNo, value === '' ? null : value)
}

function ownerOf(episode: EpisodeDto): MemberBrief | undefined {
  return props.members.find((member) => member.id === episode.ownerId)
}
</script>

<template>
  <table class="table">
    <thead>
      <tr>
        <th style="width: 120px">集数</th>
        <th style="width: 168px">状态</th>
        <th style="width: 240px">负责人</th>
        <th>最后更新</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="episode in props.episodes" :key="episode.id">
        <td>
          <b class="num">第 {{ episode.episodeNo }} 集</b>
        </td>
        <td>
          <select
            class="select select--sm"
            :value="episode.status"
            :style="statusStyle(episode.status)"
            @change="onStatus($event, episode.episodeNo)"
          >
            <option v-for="meta in EPISODE_STATUS_META" :key="meta.value" :value="meta.value">
              {{ meta.label }}
            </option>
          </select>
        </td>
        <td>
          <div class="row" style="gap: 8px">
            <MemberAvatar
              :name="ownerOf(episode)?.name"
              :color="ownerOf(episode)?.color"
              :size="20"
            />
            <select class="select select--sm" :value="episode.ownerId ?? ''" style="flex: 1" @change="onOwner($event, episode.episodeNo)">
              <option value="">未分配</option>
              <option v-for="member in props.members" :key="member.id" :value="member.id">
                {{ member.name }}
              </option>
            </select>
          </div>
        </td>
        <td class="text-muted num">{{ formatDateTime(episode.updatedAt) }}</td>
      </tr>
      <tr v-if="props.episodes.length === 0">
        <td colspan="4" class="table__empty">该状态下暂无剧集</td>
      </tr>
    </tbody>
  </table>
</template>
