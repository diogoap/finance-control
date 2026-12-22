<template>
  <div>
    <PageHeader
      :title="$t('incomes.title')"
      :primary-label="$t('ui.new.income')"
      @primary="openIncome('new', null)"
    >
      <template #summary>
        <span>{{ $t('ui.list.balance') }}</span>
        <MoneyAmount :value="balance" tone="auto" class="font-semibold" />
        <AccountBalancesButton :begin="begin" :end="end" class="-ml-2" />
      </template>
      <template #actions>
        <Button
          icon="pi pi-calendar-clock"
          :label="isMobile ? undefined : $t('ui.recurring.button')"
          severity="secondary"
          outlined
          :aria-label="$t('incomes.recurring.title')"
          @click="recurring?.openList()"
        />
        <Button
          icon="pi pi-calendar-plus"
          :label="isMobile ? undefined : $t('incomes.generator.title')"
          severity="secondary"
          outlined
          :aria-label="$t('incomes.generator.title')"
          @click="generatorVisible = true"
        />
      </template>
    </PageHeader>

    <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <PeriodSwitcher />
      <div class="w-full sm:w-64 lg:w-72">
        <ToolbarSearch v-model="searchTerm" :placeholder="$t('incomes.searchPlaceholder')" />
      </div>
    </div>

    <!-- Tablet / desktop: table -->
    <div v-if="!isMobile" class="fc-card overflow-hidden">
      <DataTable
        v-model:context-menu-selection="rowMenuTarget"
        :value="filteredRows"
        :loading="loading"
        data-key="_id"
        context-menu
        removable-sort
        :paginator="filteredRows.length > pageSize"
        :rows="pageSize"
        @row-contextmenu="onRowContext"
        @row-dblclick="(e) => openIncome('edit', e.data._id)"
      >
        <Column field="dueDate" :header="$t('incomes.headers.dueDate')" sortable style="width: 7rem">
          <template #body="{ data }">
            <span class="tabular-nums text-muted-color">{{ formatShortDate(data.dueDate) }}</span>
          </template>
        </Column>
        <Column field="description" :header="$t('incomes.headers.description')" sortable>
          <template #body="{ data }">
            <span class="flex min-w-0 items-center gap-2">
              <span class="truncate font-medium">{{ data.description }}</span>
              <i
                v-if="data.recurring_id"
                class="pi pi-calendar-clock shrink-0 text-[11px] text-muted-color"
                :aria-label="$t('ui.recurring.linked')"
                v-tooltip.top="$t('ui.recurring.linked')"
              />
            </span>
          </template>
          <template #footer>
            <span class="font-medium text-muted-color">{{ $t('ui.list.entries', { count: filteredRows.length }) }}</span>
          </template>
        </Column>
        <Column
          field="_categoryNames"
          :header="$t('incomes.headers.category')"
          sortable
          class="hidden text-muted-color lg:table-cell"
          header-class="hidden lg:table-cell"
          footer-class="hidden lg:table-cell"
        />
        <Column field="_accountNames" :header="$t('incomes.headers.account')" sortable style="width: 7rem">
          <template #body="{ data }">
            <AccountIcons :accounts="accountsOf(data)" />
          </template>
        </Column>
        <Column field="status" :header="$t('common.fields.status')" sortable style="width: 8rem">
          <template #body="{ data }">
            <StatusTag v-bind="statusOf(data)" />
          </template>
        </Column>
        <Column
          field="amount"
          :header="$t('incomes.headers.amount')"
          sortable
          header-class="header-end"
          style="width: 9rem"
        >
          <template #body="{ data }">
            <MoneyAmount :value="data.amount" :currency="data._currencyCodes" class="block text-right font-semibold" />
          </template>
          <template #footer>
            <MoneyAmount :value="amountTotal" class="block text-right" />
          </template>
        </Column>
        <Column
          field="amountReceived"
          :header="$t('incomes.headers.receivedAmount')"
          sortable
          style="width: 9rem"
          class="hidden xl:table-cell"
          header-class="header-end hidden xl:table-cell"
          footer-class="hidden xl:table-cell"
        >
          <template #body="{ data }">
            <MoneyAmount :value="data.amountReceived" :currency="data._currencyCodes" tone="muted" class="block text-right" />
          </template>
          <template #footer>
            <MoneyAmount :value="amountReceivedTotal" class="block text-right" />
          </template>
        </Column>
        <Column style="width: 7.5rem">
          <template #body="{ data }">
            <RowActions :actions="quickActions(data)" @more="(e) => openRowMenu(e, data)" />
          </template>
        </Column>
        <template #empty>
          <EmptyState :title="emptyTitle" icon="pi pi-wallet" />
        </template>
      </DataTable>
    </div>

    <!-- Phone: cards -->
    <template v-else>
      <div class="mb-2 flex items-center justify-between px-1 text-[13px] text-muted-color">
        <span>{{ $t('ui.list.entries', { count: filteredRows.length }) }}</span>
        <span class="flex items-center gap-1.5">
          {{ $t('ui.list.total') }}
          <MoneyAmount :value="amountTotal" class="font-semibold text-color" />
        </span>
      </div>
      <div class="fc-card divide-y divide-line-subtle overflow-hidden">
        <template v-if="loading && rows.length === 0">
          <div v-for="n in 5" :key="n" class="flex items-center gap-3 px-4 py-3">
            <Skeleton shape="square" size="2.75rem" border-radius="12px" />
            <div class="flex-1"><Skeleton width="60%" class="mb-2" /><Skeleton width="40%" /></div>
          </div>
        </template>
        <ListCard
          v-for="row in filteredRows"
          v-else
          :key="row._id"
          :title="row.description"
          @open="openIncome('edit', row._id)"
          @more="(e) => openRowMenu(e, row)"
        >
          <template #leading><DateBadge :date="row.dueDate" /></template>
          <template #meta>
            <AccountIcons :accounts="accountsOf(row)" size="xs" />
            <span class="truncate">{{ row._categoryNames }}</span>
          </template>
          <template #amount><MoneyAmount :value="row.amount" :currency="row._currencyCodes" /></template>
          <template #status>
            <span class="flex items-center gap-1.5">
              <StatusTag
                v-if="row.recurring_id"
                tone="neutral"
                icon="pi pi-calendar-clock"
                :label="$t('ui.recurring.linked')"
                icon-only
              />
              <StatusTag v-bind="statusOf(row)" />
            </span>
          </template>
        </ListCard>
        <EmptyState v-if="!loading && filteredRows.length === 0" :title="emptyTitle" icon="pi pi-wallet" />
      </div>
    </template>

    <Menu ref="rowMenu" :model="rowMenuItems" :popup="true" append-to="body" />
    <ContextMenu ref="ctxMenu" :model="rowMenuItems" append-to="body" />

    <IncomeFormDialog
      :visible="incomeDialog.visible"
      :mode="incomeDialog.mode"
      :income-id="incomeDialog.incomeId"
      @submit="onIncomeSubmit"
      @close="closeIncomeDialog"
      @load-error="onLoadError"
    />

    <GeneratorDialog
      :visible="generatorVisible"
      kind="income"
      @submit="onGeneratorSubmit"
      @close="generatorVisible = false"
      @load-error="onLoadError"
      @save-error="onSaveError"
    />

    <RepeatEntryDialog
      :visible="repeatDialog.visible"
      kind="income"
      :source="repeatDialog.source"
      @submit="onRepeatSubmit"
      @close="repeatDialog.visible = false"
      @load-error="onLoadError"
      @save-error="onSaveError"
    />

    <RecurringManager ref="recurring" kind="income" @changed="fetchAll" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';
import Button from 'primevue/button';
import Menu from 'primevue/menu';
import ContextMenu from 'primevue/contextmenu';
import Skeleton from 'primevue/skeleton';
import type { MenuItem } from 'primevue/menuitem';
import { useToast } from 'primevue/usetoast';
import { useConfirm } from 'primevue/useconfirm';
import { useI18n } from 'vue-i18n';
import ToolbarSearch from '../components/ToolbarSearch.vue';
import AccountBalancesButton from '../components/ui/AccountBalancesButton.vue';
import AccountIcons from '../components/ui/AccountIcons.vue';
import PageHeader from '../components/ui/PageHeader.vue';
import PeriodSwitcher from '../components/ui/PeriodSwitcher.vue';
import MoneyAmount from '../components/ui/MoneyAmount.vue';
import StatusTag from '../components/ui/StatusTag.vue';
import RowActions, { type RowAction } from '../components/ui/RowActions.vue';
import ListCard from '../components/ui/ListCard.vue';
import DateBadge from '../components/ui/DateBadge.vue';
import EmptyState from '../components/ui/EmptyState.vue';
import { useIncomes, type Income, type IncomeFormPayload } from '../composables/useIncomes';
import { useIsMobile } from '../composables/useIsMobile';
import { usePeriod } from '../composables/usePeriod';
import { pageSize } from '../composables/usePagination';
import { useSearchFilter } from '../composables/useSearchFilter';
import { accountsOf } from '../lib/accountIcons';
import { formatShortDate } from '../lib/dateUtils';
import { entryStatus } from '../lib/statusTags';
import GeneratorDialog from '../components/GeneratorDialog.vue';
import RepeatEntryDialog from '../components/RepeatEntryDialog.vue';
import RecurringManager from '../components/recurring/RecurringManager.vue';
import IncomeFormDialog from './incomes/IncomeFormDialog.vue';

const toast = useToast();
const confirm = useConfirm();
const { t } = useI18n();
const { isMobile } = useIsMobile();
const { begin, end } = usePeriod();

const { rows, loading, balance, fetchAll: fetchIncomes, create, update, remove, receive, unreceive } = useIncomes();

const { searchTerm, filteredRows } = useSearchFilter(rows);

const generatorVisible = ref(false);
const recurring = ref<InstanceType<typeof RecurringManager> | null>(null);

const repeatDialog = reactive<{ visible: boolean; source: Income | null }>({
  visible: false,
  source: null,
});

const incomeDialog = reactive<{ visible: boolean; mode: 'new' | 'edit' | 'clone'; incomeId: string | null }>({
  visible: false,
  mode: 'new',
  incomeId: null,
});

const rowMenu = ref();
const ctxMenu = ref();
const rowMenuTarget = ref<Income | null>(null);
const rowMenuItems = computed<MenuItem[]>(() => {
  const row = rowMenuTarget.value;
  if (!row) return [];
  return [
    { label: t('incomes.menu.edit'), icon: 'pi pi-pencil', command: () => openIncome('edit', row._id) },
    {
      label: t('incomes.menu.receive'),
      icon: 'pi pi-check-circle',
      visible: row.status === 'Em aberto',
      command: () => confirmReceiveFor(row._id),
    },
    {
      label: t('incomes.menu.unreceive'),
      icon: 'pi pi-undo',
      visible: row.status === 'Recebido',
      command: () => confirmUnreceiveFor(row._id),
    },
    { label: t('incomes.menu.clone'), icon: 'pi pi-clone', command: () => openIncome('clone', row._id) },
    { label: t('incomes.menu.repeat'), icon: 'pi pi-calendar-plus', command: () => openRepeat(row) },
    row.recurring_id
      ? { label: t('ui.recurring.menu.edit'), icon: 'pi pi-calendar-clock', command: () => recurring.value?.openEdit(row.recurring_id!) }
      : {
          label: t('ui.recurring.menu.make'),
          icon: 'pi pi-calendar-clock',
          visible: row.detail.length === 0,
          command: () => recurring.value?.makeRecurring(row),
        },
    { separator: true },
    {
      label: t('incomes.menu.delete'),
      icon: 'pi pi-trash',
      class: 'fc-menu-danger',
      command: () => confirmDeleteFor(row._id),
    },
  ];
});

const amountTotal = computed(() => filteredRows.value.reduce((acc, r) => acc + (r.amount ?? 0), 0));
const amountReceivedTotal = computed(() => filteredRows.value.reduce((acc, r) => acc + (r.amountReceived ?? 0), 0));

const emptyTitle = computed(() => (searchTerm.value ? t('ui.list.noResults') : t('incomes.table.empty')));

onMounted(fetchAll);
watch([begin, end], fetchAll);

async function fetchAll() {
  try {
    await fetchIncomes(begin.value, end.value);
  } catch (err) {
    onLoadError(extractStatus(err));
  }
}

function statusOf(row: Income) {
  return entryStatus(t, 'income', row);
}

function quickActions(row: Income): RowAction[] {
  return [
    {
      icon: 'pi pi-check-circle',
      label: t('incomes.menu.receive'),
      visible: row.status === 'Em aberto',
      run: () => confirmReceiveFor(row._id),
    },
    {
      icon: 'pi pi-undo',
      label: t('incomes.menu.unreceive'),
      visible: row.status === 'Recebido',
      run: () => confirmUnreceiveFor(row._id),
    },
    { icon: 'pi pi-pencil', label: t('incomes.menu.edit'), run: () => openIncome('edit', row._id) },
  ];
}

function openIncome(mode: 'new' | 'edit' | 'clone', id: string | null) {
  if ((mode === 'edit' || mode === 'clone') && !id) return;
  incomeDialog.mode = mode;
  incomeDialog.incomeId = id;
  incomeDialog.visible = true;
}

function openRowMenu(e: MouseEvent, row: Income) {
  rowMenuTarget.value = row;
  rowMenu.value?.toggle(e);
}

function onRowContext(e: { originalEvent: Event; data: Income }) {
  rowMenuTarget.value = e.data;
  ctxMenu.value?.show(e.originalEvent);
}

function closeIncomeDialog() {
  incomeDialog.visible = false;
}

async function onIncomeSubmit(payload: IncomeFormPayload, mode: 'new' | 'edit' | 'clone') {
  closeIncomeDialog();
  try {
    if (mode === 'edit') {
      await update(payload);
      toast.add({ severity: 'success', summary: t('incomes.success.edited'), life: 4000 });
    } else {
      await create(payload);
      toast.add({ severity: 'success', summary: t('incomes.success.added'), life: 4000 });
    }
    await fetchAll();
  } catch (err) {
    onSaveError(extractStatus(err));
  }
}

function onGeneratorSubmit() {
  generatorVisible.value = false;
  toast.add({ severity: 'success', summary: t('incomes.success.generated'), life: 4000 });
  fetchAll();
}

function openRepeat(row: Income) {
  repeatDialog.source = row;
  repeatDialog.visible = true;
}

function onRepeatSubmit() {
  repeatDialog.visible = false;
  toast.add({ severity: 'success', summary: t('incomes.success.generated'), life: 4000 });
  fetchAll();
}

function confirmDeleteFor(id: string) {
  confirm.require({
    message: t('incomes.confirm.deleteMessage'),
    header: t('incomes.confirm.deleteHeader'),
    icon: 'pi pi-trash',
    rejectProps: { label: t('common.actions.cancel'), severity: 'secondary', text: true },
    acceptProps: { label: t('common.actions.delete'), severity: 'danger' },
    accept: async () => {
      try {
        await remove(id);
        toast.add({ severity: 'success', summary: t('incomes.success.deleted'), life: 4000 });
        await fetchAll();
      } catch (err) {
        onSaveError(extractStatus(err));
      }
    },
  });
}

function confirmReceiveFor(id: string) {
  confirm.require({
    message: t('incomes.confirm.receiveMessage'),
    header: t('incomes.confirm.receiveHeader'),
    icon: 'pi pi-check-circle',
    rejectProps: { label: t('common.actions.cancel'), severity: 'secondary', text: true },
    acceptProps: { label: t('common.actions.receive') },
    accept: async () => {
      try {
        await receive(id);
        toast.add({ severity: 'success', summary: t('incomes.success.received'), life: 4000 });
        await fetchAll();
      } catch (err) {
        onSaveError(extractStatus(err));
      }
    },
  });
}

function confirmUnreceiveFor(id: string) {
  confirm.require({
    message: t('incomes.confirm.unreceiveMessage'),
    header: t('incomes.confirm.unreceiveHeader'),
    icon: 'pi pi-undo',
    rejectProps: { label: t('common.actions.cancel'), severity: 'secondary', text: true },
    acceptProps: { label: t('common.actions.undoReceipt') },
    accept: async () => {
      try {
        await unreceive(id);
        toast.add({ severity: 'success', summary: t('incomes.success.unreceived'), life: 4000 });
        await fetchAll();
      } catch (err) {
        onSaveError(extractStatus(err));
      }
    },
  });
}

function onLoadError(status: number | string) {
  toast.add({ severity: 'error', summary: t('common.errors.loadingFailed', { status }), life: 6000 });
}

function onSaveError(status: number | string) {
  toast.add({ severity: 'error', summary: t('common.errors.savingFailed', { status }), life: 6000 });
}

function extractStatus(err: unknown): number | string {
  if (err && typeof err === 'object' && 'response' in err) {
    const r = (err as { response?: { status?: number } }).response;
    return r?.status ?? 'erro';
  }
  return 'erro';
}
</script>
