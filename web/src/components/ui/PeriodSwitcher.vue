<template>
  <div class="flex min-w-0 items-center gap-2">
    <div class="flex h-10 min-w-0 flex-1 items-center gap-0.5 rounded-[10px] border border-line bg-card px-1 sm:flex-none">
      <Button
        icon="pi pi-chevron-left"
        text
        rounded
        severity="secondary"
        size="small"
        class="shrink-0"
        :aria-label="$t('ui.period.previous')"
        v-tooltip.bottom="$t('ui.period.previous')"
        @click="previous"
      />
      <button
        type="button"
        class="flex h-8 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-md border-0 bg-transparent px-3 text-sm font-semibold text-color transition-colors hover:bg-emphasis sm:min-w-[11.5rem]"
        aria-haspopup="dialog"
        :aria-label="`${$t('ui.period.choose')}: ${label}`"
        @click="openPopover"
      >
        <i class="pi pi-calendar text-xs text-muted-color" aria-hidden="true" />
        <span class="truncate">{{ label }}</span>
        <i class="pi pi-chevron-down text-[10px] text-muted-color" aria-hidden="true" />
      </button>
      <Button
        icon="pi pi-chevron-right"
        text
        rounded
        severity="secondary"
        size="small"
        class="shrink-0"
        :aria-label="$t('ui.period.next')"
        v-tooltip.bottom="$t('ui.period.next')"
        @click="next"
      />
    </div>
    <Button
      :label="$t('ui.period.today')"
      severity="secondary"
      outlined
      class="h-10 shrink-0"
      :disabled="isCurrentMonth"
      @click="today"
    />

    <Popover ref="popover">
      <div class="flex w-[min(36rem,calc(100vw-3rem))] flex-col gap-4 sm:flex-row">
        <div class="flex flex-col gap-0.5 sm:w-40">
          <p class="m-0 mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-color">
            {{ $t('ui.period.presets') }}
          </p>
          <div class="grid grid-cols-2 gap-0.5 sm:grid-cols-1">
            <button
              v-for="preset in presets"
              :key="preset.key"
              type="button"
              class="cursor-pointer rounded-md border-0 bg-transparent px-2 py-2 text-left text-sm font-medium text-color transition-colors hover:bg-emphasis"
              @click="applyPreset(preset.run)"
            >
              {{ preset.label }}
            </button>
          </div>
        </div>
        <div class="min-w-0 flex-1 border-line sm:border-l sm:pl-4">
          <p class="m-0 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-color">
            {{ $t('ui.period.custom') }}
          </p>
          <DatePicker v-model="draft" selection-mode="range" inline class="fc-range-picker w-full" />
          <div class="mt-3 flex items-center justify-between gap-3">
            <span class="truncate text-xs text-muted-color">{{ draftLabel }}</span>
            <Button :label="$t('ui.period.apply')" size="small" :disabled="!draftValid" @click="applyDraft" />
          </div>
        </div>
      </div>
    </Popover>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import Button from 'primevue/button';
import Popover from 'primevue/popover';
import DatePicker from 'primevue/datepicker';
import { usePeriod } from '../../composables/usePeriod';
import { formatShortDate, toApiDate } from '../../lib/dateUtils';

const { t } = useI18n();
const period = usePeriod();
const { label, isCurrentMonth, previous, next, today } = period;

const popover = ref();
const draft = ref<(Date | null)[] | null>(null);

const presets = computed(() => [
  { key: 'thisMonth', label: t('ui.period.thisMonth'), run: period.today },
  { key: 'lastMonth', label: t('ui.period.lastMonth'), run: period.lastMonth },
  { key: 'january', label: t('ui.period.january'), run: period.january },
  { key: 'december', label: t('ui.period.december'), run: period.december },
  { key: 'wholeYear', label: t('ui.period.wholeYear'), run: period.wholeYear },
]);

const draftValid = computed(() => !!draft.value?.[0] && !!draft.value?.[1]);

const draftLabel = computed(() => {
  const [b, e] = draft.value ?? [];
  if (!b) return '';
  const fmt = (d: Date) => formatShortDate(toApiDate(d));
  return e ? `${fmt(b)} – ${fmt(e)}` : `${fmt(b)} – …`;
});

function openPopover(event: Event) {
  draft.value = [period.begin.value, period.end.value];
  popover.value?.toggle(event);
}

function applyPreset(run: () => void) {
  run();
  popover.value?.hide();
}

function applyDraft() {
  const [b, e] = draft.value ?? [];
  if (!b || !e) return;
  period.setRange(b, e);
  popover.value?.hide();
}
</script>

<style>
.fc-range-picker .p-datepicker-panel {
  border: 0;
  padding: 0;
  background: transparent;
}
</style>
