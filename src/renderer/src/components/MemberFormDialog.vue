<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import type { MemberSummary } from '@shared/types'
import { MEMBER_COLORS } from '@shared/domain'
import AppModal from './AppModal.vue'
import { call } from '../composables/useApi'

const props = defineProps<{ member?: MemberSummary | null }>()
const emit = defineEmits<{ close: []; saved: [] }>()

const isEdit = computed(() => Boolean(props.member))
const saving = ref(false)
const error = ref('')

const form = reactive({
  name: props.member?.name ?? '',
  role: props.member?.role ?? '',
  color: props.member?.color ?? MEMBER_COLORS[0]
})

async function save(): Promise<void> {
  error.value = ''
  const name = form.name.trim()
  if (!name) {
    error.value = '请填写姓名'
    return
  }

  saving.value = true
  try {
    if (isEdit.value && props.member) {
      const ok = await call(
        window.api.members.update(props.member.id, {
          name,
          role: form.role.trim(),
          color: form.color
        }),
        '成员已更新'
      )
      if (ok) emit('saved')
    } else {
      const result = await call(
        window.api.members.create({ name, role: form.role.trim(), color: form.color }),
        '成员已创建'
      )
      if (result) emit('saved')
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <AppModal :title="isEdit ? '编辑成员' : '新建成员'" small @close="emit('close')">
    <div class="field">
      <label class="field__label">姓名</label>
      <input v-model="form.name" class="input" placeholder="例：张伟" maxlength="20" />
    </div>

    <div class="field">
      <label class="field__label">角色 / 职责</label>
      <input v-model="form.role" class="input" placeholder="例：导演 / 总负责" maxlength="30" />
    </div>

    <div class="field">
      <label class="field__label">头像颜色</label>
      <div class="color-picker">
        <button
          v-for="color in MEMBER_COLORS"
          :key="color"
          class="color-dot"
          :class="{ 'is-active': form.color === color }"
          :style="{ background: color }"
          type="button"
          @click="form.color = color"
        />
      </div>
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
.color-picker {
  display: flex;
  gap: 10px;
}

.color-dot {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2px solid transparent;
  transition: border-color 0.12s, transform 0.12s;
}

.color-dot:hover {
  transform: scale(1.06);
}

.color-dot.is-active {
  border-color: var(--color-text);
}
</style>
