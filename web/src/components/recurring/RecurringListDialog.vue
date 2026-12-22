<template>
  <Dialog
    :visible="visible"
    :header="$t(`${prefix}.recurring.title`)"
    modal
    :style="{ width: 'min(40rem, 95vw)' }"
    :closable="false"
    @update:visible="emit('close')"
  >
    <div v-if="loading && items.length === 0" class="flex justify-center py-8">
      <ProgressSpinner style="width: 3rem; height: 3rem" />
    </div>

    <EmptyState
      v-else-if="items.length === 0"
      :title="$t(`${prefix}.recurring.empty`)"
      :description="$t(`${prefix}.recurring.emptyHint`)"
      icon="pi pi-calendar-clock"
    >
      <Button :label="$t(`${prefix}.recurring.new`)" icon="pi pi-plus" @click="emit('new')" />
    </EmptyState>

    <div v-else class="overflow-hidden rounded-xl border border-line">
      <div class="divide-y divide-line-subtle">
        <ListCard
          v-for="item in items"
          :key="item._id"
          :title="item.description"
          @open="emit('edit', item)"
          @more="(e) => openMenu(e, item)"
        >
          <template #leading>
            <div
              class="fc-leading flex shrink-0 flex-col items-center justify-center rounded-xl bg-surface-100 leading-none dark:bg-surface-800"
              aria-hidden="true"
            >
              <span class="text-[10px] font-semibold uppercase tracking-wide text-muted-color">
                {{ $t('ui.recurring.dayShort') }}
              </span>
              <span class="mt-0.5 text-[15px] font-semibold tabular-nums">{{ item.day }}</span>
            </div>
          </template>
          <template #meta>
            <AccountIcons :accounts="accountsOf(item)" size="xs" />
            <span class="truncate">{{ item._categoryNames }}</span>
          </template>
          <template #amount>
            <MoneyAmount
              :value="item.amount"
              :currency="(item._currency ?? item.detail?.[0]?._currency)?.currencyCode"
            />
          </template>
          <template #status>
            <span class="flex items-center gap-1.5">
              <StatusTag
                v-if="kind === 'expense' && item.scheduledPayment"
                tone="neutral"
                icon="pi pi-sync"
                :label="$t('expenses.directDebit')"
                icon-only
              />
              <StatusTag v-bind="coverage(item)" />
            </span>
          </template>
        </ListCard>
      </div>

      <!-- Totals, with the amount lined up with the ones above (past the rows' menu button) -->
      <div class="flex items-center gap-3 border-t border-line py-2.5 pl-4 pr-1.5 text-[13px] text-muted-color">
        <div class="flex min-w-0 flex-1 items-center justify-between gap-3">
          <span class="font-medium">{{ $t('common.records', { count: items.length }) }}</span>
          <span class="flex items-center gap-1.5">
            {{ $t('ui.list.total') }}
            <MoneyAmount :value="total" class="font-semibold text-color" />
          </span>
        </div>
        <span class="w-8 shrink-0" aria-hidden="true" />
      </div>
    </div>

    <Menu ref="menu" :model="menuItems" :popup="true" append-to="body" />

    <template #footer>
      <Button
        v-if="items.length > 0"
        :label="$t('ui.recurring.createAll.button')"
        icon="pi pi-calendar-plus"
        severity="secondary"
        outlined
        class="fc-footer-row sm:mr-auto"
        @click="emit('create-all', items)"
      />
      <Button :label="$t('common.actions.close')" severity="secondary" text @click="emit('close')" />
      <Button
        v-if="items.length > 0"
        :label="$t('ui.recurring.add')"
        icon="pi pi-plus"
        :aria-label="$t(`${prefix}.recurring.new`)"
        @click="emit('new')"
      />
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import Dialog from 'primevue/dialog';
import Button from 'primevue/button';
import Menu from 'primevue/menu';
import ProgressSpinner from 'primevue/progressspinner';
import type { MenuItem } from 'primevue/menuitem';
import { useI18n } from 'vue-i18n';
import AccountIcons from '../ui/AccountIcons.vue';
import EmptyState from '../ui/EmptyState.vue';
import ListCard from '../ui/ListCard.vue';
import MoneyAmount from '../ui/MoneyAmount.vue';
import StatusTag from '../ui/StatusTag.vue';
import { useRecurring, type Recurring, type RecurringKind } from '../../composables/useRecurring';
import { accountsOf } from '../../lib/accountIcons';
import { formatMonthYear, fromApiDate } from '../../lib/dateUtils';
import { monthKey } from '../../lib/recurring';
import type { StatusInfo } from '../../lib/statusTags';

// The user's recurring expenses or incomes, with how far their entries go.

const props = defineProps<{
  visible: boolean;
  kind: RecurringKind;
  /** Bumped by the parent after a change, to load the list again. */
  reloadKey: number;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'new'): void;
  (e: 'edit', item: Recurring): void;
  (e: 'create-entries', item: Recurring): void;
  (e: 'create-all', items: Recurring[]): void;
  (e: 'delete', item: Recurring): void;
  (e: 'load-error', status: number | string): void;
}>();

const { t } = useI18n();
const recurringApi = useRecurring(props.kind);

const prefix = computed(() => (props.kind === 'expense' ? 'expenses' : 'incomes'));
const loading = ref(false);
const items = ref<Recurring[]>([]);
const total = computed(() => items.value.reduce((acc, item) => acc + (item.amount ?? 0), 0));

const menu = ref();
const menuTarget = ref<Recurring | null>(null);
const menuItems = computed<MenuItem[]>(() => {
  const item = menuTarget.value;
  if (!item) return [];
  return [
    { label: t('common.actions.edit'), icon: 'pi pi-pencil', command: () => emit('edit', item) },
    { label: t('ui.recurring.menu.createEntries'), icon: 'pi pi-calendar-plus', command: () => emit('create-entries', item) },
    { separator: true },
    { label: t('common.actions.delete'), icon: 'pi pi-trash', class: 'fc-menu-danger', command: () => emit('delete', item) },
  ];
});

watch(
  () => [props.visible, props.reloadKey] as const,
  async ([visible]) => {
    if (!visible) return;
    loading.value = true;
    try {
      items.value = await recurringApi.list();
    } catch (err) {
      emit('load-error', extractStatus(err));
      emit('close');
    } finally {
      loading.value = false;
    }
  },
  { immediate: true },
);

// Warns when entries stop before the current month, so it's time to create more.
function coverage(item: Recurring): StatusInfo {
  if (!item.lastDueDate) return { tone: 'warning', label: t('ui.recurring.noEntries') };
  const last = fromApiDate(item.lastDueDate);
  const label = t('ui.recurring.until', { month: formatMonthYear(last, 'short') });
  return { tone: monthKey(last) < monthKey(new Date()) ? 'warning' : 'neutral', label };
}

function openMenu(e: MouseEvent, item: Recurring) {
  menuTarget.value = item;
  menu.value?.toggle(e);
}

function extractStatus(err: unknown): number | string {
  if (err && typeof err === 'object' && 'response' in err) {
    const r = (err as { response?: { status?: number } }).response;
    return r?.status ?? 'erro';
  }
  return 'erro';
}
</script>
