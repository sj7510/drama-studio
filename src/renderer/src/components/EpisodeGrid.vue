<script setup lang="ts">
import type { EpisodeDto, EpisodeStatus, MemberBrief } from '@shared/types'
import { EPISODE_STATUS_META, episodeStatusMeta, formatDateTime } from '@shared/domain'
import MemberAvatar from './MemberAvatar.vue'

const props = defineProps<{ episodes: EpisodeDto[]; members: MemberBrief[] }>()
const emit = defineEmits<{
  statusChange: [episodeNo: number, status: EpisodeStatus]
  ownerChange: [episodeNo: number, ownerId: string | null]
}>()

function onStatus(event: Event, episodeNo: number): void {
  emit('statusChange', episodeNo, (event.target as HTMLSelectElement).value as EpisodeStatus)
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
  <div class="ep-grid">
    <div v-for="episode in props.episodes" :key="episode.id" class="ep-card">
      <div class="ep-card__head">
        <b class="num">第 {{ episode.episodeNo }} 集</b>
        <span
          class="badge"
          :style="{
            color: episodeStatusMeta(episode.status).color,
            background: episodeStatusMeta(episode.status).bg
          }"
        >
          {{ episodeStatusMeta(episode.status).label }}
        </span>
      </div>

      <div class="ep-card__owner">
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

      <div class="ep-card__foot">
        <span class="text-muted num">{{ formatDateTime(episode.updatedAt) }}</span>
        <select
          class="select select--sm"
          :value="episode.status"
          :style="{ color: episodeStatusMeta(episode.status).color }"
          @change="onStatus($event, episode.episodeNo)"
        >
          <option v-for="meta in EPISODE_STATUS_META" :key="meta.value" :value="meta.value">
            {{ meta.label }}
          </option>
        </select>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ep-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(186px, 1fr));
  gap: 10px;
}

.ep-card {
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding: 11px 12px;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 9px;
}

.ep-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 13px;
}

.ep-card__owner {
  display: flex;
  align-items: center;
  gap: 7px;
}

.ep-card__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 11.5px;
}

.ep-card select {
  min-width: 0;
}
</style>
