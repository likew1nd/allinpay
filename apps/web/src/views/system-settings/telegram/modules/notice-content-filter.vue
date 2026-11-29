<script setup lang="ts">
import { computed, ref } from 'vue';
import type { TelegramNoticeStatusOption, TelegramNoticeSubject } from '@/service/api/telegram';

const statuses = defineModel<string[]>('statuses', { required: true });
const ids = defineModel<string[] | null>('ids', { required: true });
const props = defineProps<{
  statusOptions: TelegramNoticeStatusOption[];
  options?: TelegramNoticeSubject[];
  loading: boolean;
  subject: '通道' | '环境';
}>();

const search = ref('');
const groups = computed(() => {
  const keyword = search.value.trim().toLocaleLowerCase();
  const grouped = new Map<string | null, { label: string; options: TelegramNoticeSubject[] }>();
  for (const option of props.options ?? []) {
    if (keyword && !`${option.groupLabel} ${option.label}`.toLocaleLowerCase().includes(keyword)) continue;
    const group = grouped.get(option.groupId);
    if (group) group.options.push(option);
    else grouped.set(option.groupId, { label: option.groupLabel, options: [option] });
  }
  return [...grouped.entries()];
});

const unavailable = computed(() => {
  if (!props.options || ids.value === null) return [];
  const available = new Set(props.options.map(option => option.id));
  return ids.value.filter(id => !available.has(id));
});
</script>

<template>
  <div>
    <ElFormItem label="通知状态">
      <ElCheckboxGroup v-model="statuses" aria-label="通知状态" class="flex flex-wrap">
        <ElCheckbox v-for="item in statusOptions" :key="item.value" :value="item.value">{{ item.label }}</ElCheckbox>
      </ElCheckboxGroup>
    </ElFormItem>
    <ElFormItem :label="`${subject}范围`">
      <ElRadioGroup
        :model-value="ids === null ? 'all' : 'selected'"
        :aria-label="`${subject}范围`"
        @change="ids = $event === 'all' ? null : []"
      >
        <ElRadio value="all">全部{{ subject }}</ElRadio>
        <ElRadio value="selected">指定{{ subject }}</ElRadio>
      </ElRadioGroup>
      <div v-if="ids !== null" class="w-full">
        <div class="mb-8px flex flex-wrap items-center gap-8px">
          <ElInput
            v-model="search"
            clearable
            class="min-w-0 flex-1 basis-180px"
            :aria-label="`搜索${subject}`"
            :placeholder="subject === '通道' ? '搜索站点、通道名称或编号' : '搜索采集端、环境名称或编号'"
          />
          <span aria-live="polite" class="text-13px text-muted">已选 {{ ids.length }} 个</span>
        </div>
        <ElCheckboxGroup
          v-model="ids"
          :max="1000"
          :aria-label="`勾选${subject}`"
          class="max-h-240px overflow-y-auto border border-[var(--el-border-color)] rounded-[var(--el-border-radius-base)] px-12px py-6px"
        >
          <div v-if="loading" class="py-8px text-muted">加载中…</div>
          <div v-else-if="!options" class="py-8px text-muted">列表加载失败，请重新打开此页签。</div>
          <div v-else-if="!groups.length" class="py-8px text-muted">{{ search.trim() ? '没有匹配的' : '暂无可选' }}{{ subject }}</div>
          <div v-for="[key, group] in groups" :key="key ?? 'unassigned'" class="py-4px">
            <p class="text-13px font-medium text-muted">{{ group.label }}</p>
            <div v-for="option in group.options" :key="option.id">
              <ElCheckbox :value="option.id" class="notice-subject-option max-w-full min-h-36px">
                {{ option.label }}
              </ElCheckbox>
            </div>
          </div>
          <div v-if="unavailable.length" class="py-4px">
            <p class="text-13px font-medium text-muted">已选但不可用</p>
            <div v-for="id in unavailable" :key="id">
              <ElCheckbox :value="id" class="notice-subject-option max-w-full min-h-36px">{{ id }}</ElCheckbox>
            </div>
          </div>
        </ElCheckboxGroup>
      </div>
      <p v-if="!statuses.length || ids?.length === 0" class="mt-4px w-full text-13px text-muted">
        {{ !statuses.length ? '未选择通知状态' : `未勾选${subject}` }}，本板块不会发送通知。
      </p>
    </ElFormItem>
  </div>
</template>

<style scoped>
.notice-subject-option {
  height: auto;
  margin-right: 0;
}

.notice-subject-option :deep(.el-checkbox__label) {
  min-width: 0;
  white-space: normal;
  overflow-wrap: anywhere;
}
</style>
