<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import type { MemberSummary, ProjectStatus, ProjectSummary } from '@shared/types'
import { PROJECT_STATUS_META, todayISO } from '@shared/domain'
import AppModal from './AppModal.vue'
import MemberAvatar from './MemberAvatar.vue'
import { call } from '../composables/useApi'

const props = defineProps<{ project?: ProjectSummary | null }>()
const emit = defineEmits<{ close: []; saved: [] }>()

const isEdit = computed(() => Boolean(props.project))
const members = ref<MemberSummary[]>([])
const saving = ref(false)
const error = ref('')

const form = reactive({
  name: props.project?.name ?? '',
  episodeCount: props.project?.episodeTotal ?? 60,
  status: (props.project?.status ?? 'plan') as ProjectStatus,
  startDate: props.project?.startDate ?? todayISO(),
  plannedEndDate: props.project?.plannedEndDate ?? '',
  actualEndDate: props.project?.actualEndDate ?? '',
  memberIds: (props.project?.members ?? []).map((member) => member.id)
})

onMounted(async () => {
  const list = await call(window.api.members.list())
  if (list) members.value = list
})

function toggleMember(id: string): void {
  const index = form.memberIds.indexOf(id)
  if (index >= 0) form.memberIds.splice(index, 1)
  else form.memberIds.push(id)
}

async function save(): Promise<void> {
  error.value = ''
  const name = form.name.trim()
  if (!name) {
    error.value = '请填写剧名'
    return
  }

  if (!isEdit.value) {
    const count = Number(form.episodeCount)
    if (!Number.isInteger(count) || count < 1 || count > 500) {
      error.value = '集数需为 1 ~ 500 之间的整数'
      return
    }
  }

  if (form.startDate && form.plannedEndDate && form.plannedEndDate < form.startDate) {
    error.value = '预计完成时间不能早于开始时间'
    return
  }

  saving.value = true
  try {
    if (isEdit.value && props.project) {
      const ok = await call(
        window.api.projects.update(props.project.id, {
          name,
          status: form.status,
          startDate: form.startDate || null,
          plannedEndDate: form.plannedEndDate || null,
          actualEndDate: form.actualEndDate || null,
          memberIds: [...form.memberIds]
        }),
        '项目已更新'
      )
      if (ok) emit('saved')
    } else {
      const result = await call(
        window.api.projects.create({
          name,
          episodeCount: Number(form.episodeCount),
          status: form.status,
          startDate: form.startDate || null,
          plannedEndDate: form.plannedEndDate || null,
          memberIds: [...form.memberIds]
        }),
        '项目已创建'
      )
      if (result) emit('saved')
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <AppModal :title="isEdit ? '编辑项目' : '新建项目'" @close="emit('close')">
    <div class="field">
      <label class="field__label">剧名</label>
      <input v-model="form.name" class="input" placeholder="例：《星际赘婿》第1季" maxlength="80" />
    </div>

    <div class="field__row">
      <div class="field">
        <label class="field__label">集数</label>
        <input
          v-if="!isEdit"
          v-model.number="form.episodeCount"
          class="input num"
          type="number"
          min="1"
          max="500"
        />
        <div v-else class="field__hint" style="height: 32px; display: flex; align-items: center">
          共 {{ props.project?.episodeTotal }} 集（创建后不可减少，可在详情页追加）
        </div>
      </div>

      <div class="field">
        <label class="field__label">项目状态</label>
        <select v-model="form.status" class="select">
          <option v-for="meta in PROJECT_STATUS_META" :key="meta.value" :value="meta.value">
            {{ meta.label }}
          </option>
        </select>
      </div>
    </div>

    <div class="field__row">
      <div class="field">
        <label class="field__label">开始时间</label>
        <input v-model="form.startDate" class="input num" type="date" />
      </div>
      <div class="field">
        <label class="field__label">预计完成时间</label>
        <input v-model="form.plannedEndDate" class="input num" type="date" />
      </div>
    </div>

    <div v-if="isEdit" class="field">
      <label class="field__label">实际完成时间</label>
      <input v-model="form.actualEndDate" class="input num" type="date" />
      <span class="field__hint">状态改为「已完成」时会自动填入当天，可手动修改</span>
    </div>

    <div class="field">
      <label class="field__label">协作成员</label>
      <div v-if="members.length" class="member-picker">
        <button
          v-for="member in members"
          :key="member.id"
          class="chip"
          :class="{ 'is-active': form.memberIds.includes(member.id) }"
          type="button"
          @click="toggleMember(member.id)"
        >
          <MemberAvatar :name="member.name" :color="member.color" :size="18" />
          {{ member.name }}
        </button>
      </div>
      <span v-else class="field__hint">还没有成员，可先到「成员」页新建</span>
    </div>

    <p v-if="error" class="field__error">{{ error }}</p>

    <template #footer>
      <button class="btn" type="button" @click="emit('close')">取消</button>
      <button class="btn btn--primary" type="button" :disabled="saving" @click="save">
        {{ saving ? '保存中…' : '保存' }}
      </button>
    </template>
  </AppModal>
</template>

<style scoped>
.member-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}
</style>
