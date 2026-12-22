<template>
  <div class="overflow-hidden rounded-xl border border-line">
    <label class="flex cursor-pointer items-center gap-3 border-b border-line px-3 py-2">
      <Checkbox
        :model-value="allSelected"
        :indeterminate="someSelected"
        binary
        :aria-label="$t('ui.recurring.checklist.selectAll')"
        @update:model-value="toggleAll"
      />
      <span class="text-sm font-medium">
        {{ $t('ui.recurring.checklist.selected', { selected: selected.length, total: entries.length }) }}
      </span>
    </label>
    <div class="divide-y divide-line-subtle">
      <label
        v-for="entry in entries"
        :key="entry._id"
        class="flex cursor-pointer items-center gap-3 px-3 py-2 transition-colors hover:bg-emphasis"
      >
        <Checkbox
          :model-value="selected.includes(entry._id)"
          binary
          :aria-label="`${entry.description} ${formatShortDate(entry.dueDate)}`"
          @update:model-value="(checked: boolean) => toggle(entry._id, checked)"
        />
        <div class="min-w-0 flex-1">
          <div class="flex items-baseline justify-between gap-3">
            <span class="truncate text-sm font-medium">{{ entry.description }}</span>
            <span class="flex shrink-0 items-baseline gap-1.5 text-sm">
              <template v-if="newAmount != null && newAmount !== entry.amount">
                <MoneyAmount :value="entry.amount" :currency="currencyOf(entry)" tone="muted" class="line-through" />
                <i class="pi pi-arrow-right text-[10px] text-muted-color" aria-hidden="true" />
                <MoneyAmount :value="newAmount" :currency="newCurrency ?? currencyOf(entry)" class="font-semibold" />
              </template>
              <MoneyAmount v-else :value="entry.amount" :currency="newCurrency ?? currencyOf(entry)" class="font-semibold" />
            </span>
          </div>
          <div class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-color">
            <span class="flex items-center gap-1.5 tabular-nums">
              <template v-if="newDay != null && movedDueDate(entry, newDay) !== entry.dueDate">
                <span class="line-through">{{ formatShortDate(entry.dueDate) }}</span>
                <i class="pi pi-arrow-right text-[10px]" aria-hidden="true" />
                <span class="text-color">{{ formatShortDate(movedDueDate(entry, newDay)) }}</span>
              </template>
              <template v-else>{{ formatShortDate(entry.dueDate) }}</template>
            </span>
            <StatusTag v-bind="entryStatus(t, kind, entry)" />
            <StatusTag
              v-if="edited?.(entry)"
              tone="warning"
              icon="pi pi-pencil"
              :label="$t('ui.recurring.apply.editedByHand')"
            />
          </div>
        </div>
      </label>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import Checkbox from 'primevue/checkbox';
import { useI18n } from 'vue-i18n';
import MoneyAmount from '../ui/MoneyAmount.vue';
import StatusTag from '../ui/StatusTag.vue';
import { formatShortDate } from '../../lib/dateUtils';
import { movedDueDate } from '../../lib/recurring';
import { entryStatus } from '../../lib/statusTags';
import type { RecurringEntry, RecurringKind } from '../../composables/useRecurring';
import type { Currency } from '../../composables/useReferenceData';

// Expenses or incomes to tick or untick, optionally showing the new amount
// and due date they would get.

const selected = defineModel<string[]>('selected', { required: true });

const props = defineProps<{
  entries: RecurringEntry[];
  kind: RecurringKind;
  currencies: Currency[];
  newAmount?: number | null;
  newDay?: number | null;
  /** Currency code for the new amount, when the currency changes too. */
  newCurrency?: string | null;
  edited?: (entry: RecurringEntry) => boolean;
}>();

const { t } = useI18n();

const allSelected = computed(() => props.entries.length > 0 && selected.value.length === props.entries.length);
const someSelected = computed(() => selected.value.length > 0 && !allSelected.value);

// Split entries have no currency of their own, so their first line's is used.
function currencyOf(entry: RecurringEntry): string | undefined {
  const id = entry.currency_id ?? entry.detail?.[0]?.currency_id;
  return props.currencies.find((c) => c._id === id)?.currencyCode;
}

function toggle(id: string, checked: boolean) {
  const others = selected.value.filter((s) => s !== id);
  selected.value = checked ? [...others, id] : others;
}

function toggleAll(checked: boolean) {
  selected.value = checked ? props.entries.map((e) => e._id) : [];
}
</script>
