<template>
  <div>
    <PageHeader
      :title="$t('expenses.title')"
      :primary-label="$t('ui.new.expense')"
      @primary="openExpense('new', null)"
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
          :aria-label="$t('expenses.recurring.title')"
          @click="recurring?.openList()"
        />
        <Button
          icon="pi pi-calendar-plus"
          :label="isMobile ? undefined : $t('expenses.generator.title')"
          severity="secondary"
          outlined
          :aria-label="$t('expenses.generator.title')"
          @click="generatorVisible = true"
        />
      </template>
    </PageHeader>

    <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <PeriodSwitcher />
      <div class="w-full sm:w-64 lg:w-72">
        <ToolbarSearch v-model="searchTerm" :placeholder="$t('expenses.searchPlaceholder')" />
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
        @row-dblclick="(e) => openExpense('edit', e.data._id)"
      >
        <Column field="dueDate" :header="$t('expenses.headers.dueDate')" sortable style="width: 7rem">
          <template #body="{ data }">
            <span class="tabular-nums text-muted-color">{{ formatShortDate(data.dueDate) }}</span>
          </template>
        </Column>
        <Column field="description" :header="$t('expenses.headers.description')" sortable>
          <template #body="{ data }">
            <span class="flex min-w-0 items-center gap-2">
              <span class="truncate font-medium">{{ data.description }}</span>
              <i
                v-if="data.recurring_id"
                class="pi pi-calendar-clock shrink-0 text-[11px] text-muted-color"
                :aria-label="$t('ui.recurring.linked')"
                v-tooltip.top="$t('ui.recurring.linked')"
              />
              <i
                v-if="data.scheduledPayment"
                class="pi pi-sync shrink-0 text-[11px] text-muted-color"
                :aria-label="$t('expenses.directDebit')"
                v-tooltip.top="$t('expenses.directDebit')"
              />
            </span>
          </template>
          <template #footer>
            <span class="font-medium text-muted-color">{{ $t('ui.list.entries', { count: filteredRows.length }) }}</span>
          </template>
        </Column>
        <Column
          field="_categoryNames"
          :header="$t('expenses.headers.category')"
          sortable
          class="hidden text-muted-color lg:table-cell"
          header-class="hidden lg:table-cell"
          footer-class="hidden lg:table-cell"
        />
        <Column field="_accountNames" :header="$t('expenses.headers.account')" sortable style="width: 7rem">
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
          :header="$t('expenses.headers.amount')"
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
          field="amountPaid"
          :header="$t('expenses.headers.paidAmount')"
          sortable
          style="width: 9rem"
          class="hidden xl:table-cell"
          header-class="header-end hidden xl:table-cell"
          footer-class="hidden xl:table-cell"
        >
          <template #body="{ data }">
            <MoneyAmount :value="data.amountPaid" :currency="data._currencyCodes" tone="muted" class="block text-right" />
          </template>
          <template #footer>
            <MoneyAmount :value="amountPaidTotal" class="block text-right" />
          </template>
        </Column>
        <Column style="width: 7.5rem">
          <template #body="{ data }">
            <RowActions :actions="quickActions(data)" @more="(e) => openRowMenu(e, data)" />
          </template>
        </Column>
        <template #empty>
          <EmptyState :title="emptyTitle" icon="pi pi-receipt" />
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
          @open="openExpense('edit', row._id)"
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
              <StatusTag
                v-if="row.scheduledPayment"
                tone="neutral"
                icon="pi pi-sync"
                :label="$t('expenses.directDebit')"
                icon-only
              />
              <StatusTag v-bind="statusOf(row)" />
            </span>
          </template>
        </ListCard>
        <EmptyState v-if="!loading && filteredRows.length === 0" :title="emptyTitle" icon="pi pi-receipt" />
      </div>
    </template>

    <Menu ref="rowMenu" :model="rowMenuItems" :popup="true" append-to="body" />
    <ContextMenu ref="ctxMenu" :model="rowMenuItems" append-to="body" />

    <ExpenseFormDialog
      :visible="expenseDialog.visible"
      :mode="expenseDialog.mode"
      :expense-id="expenseDialog.expenseId"
      @submit="onExpenseSubmit"
      @close="closeExpenseDialog"
      @load-error="onLoadError"
    />

    <GeneratorDialog
      :visible="generatorVisible"
      kind="expense"
      @submit="onGeneratorSubmit"
      @close="generatorVisible = false"
      @load-error="onLoadError"
      @save-error="onSaveError"
    />

    <RepeatEntryDialog
      :visible="repeatDialog.visible"
      kind="expense"
      :source="repeatDialog.source"
      @submit="onRepeatSubmit"
      @close="repeatDialog.visible = false"
      @load-error="onLoadError"
      @save-error="onSaveError"
    />

    <RecurringManager ref="recurring" kind="expense" @changed="fetchAll" />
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
import { useExpenses, type Expense, type ExpenseFormPayload } from '../composables/useExpenses';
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
import ExpenseFormDialog from './expenses/ExpenseFormDialog.vue';

const toast = useToast();
const confirm = useConfirm();
const { t } = useI18n();
const { isMobile } = useIsMobile();
const { begin, end } = usePeriod();

const { rows, loading, balance, fetchAll: fetchExpenses, create, update, remove, pay, unpay } = useExpenses();

const { searchTerm, filteredRows } = useSearchFilter(rows);

const generatorVisible = ref(false);
const recurring = ref<InstanceType<typeof RecurringManager> | null>(null);

const repeatDialog = reactive<{ visible: boolean; source: Expense | null }>({
  visible: false,
  source: null,
});

const expenseDialog = reactive<{ visible: boolean; mode: 'new' | 'edit' | 'clone'; expenseId: string | null }>({
  visible: false,
  mode: 'new',
  expenseId: null,
});

const rowMenu = ref();
const ctxMenu = ref();
const rowMenuTarget = ref<Expense | null>(null);
const rowMenuItems = computed<MenuItem[]>(() => {
  const row = rowMenuTarget.value;
  if (!row) return [];
  return [
    { label: t('expenses.menu.edit'), icon: 'pi pi-pencil', command: () => openExpense('edit', row._id) },
    {
      label: t('expenses.menu.pay'),
      icon: 'pi pi-check-circle',
      visible: row.status === 'Em aberto',
      command: () => confirmPayFor(row._id),
    },
    {
      label: t('expenses.menu.unpay'),
      icon: 'pi pi-undo',
      visible: row.status === 'Pago',
      command: () => confirmUnpayFor(row._id),
    },
    { label: t('expenses.menu.clone'), icon: 'pi pi-clone', command: () => openExpense('clone', row._id) },
    { label: t('expenses.menu.repeat'), icon: 'pi pi-calendar-plus', command: () => openRepeat(row) },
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
      label: t('expenses.menu.delete'),
      icon: 'pi pi-trash',
      class: 'fc-menu-danger',
      command: () => confirmDeleteFor(row._id),
    },
  ];
});

const amountTotal = computed(() => filteredRows.value.reduce((acc, r) => acc + (r.amount ?? 0), 0));
const amountPaidTotal = computed(() => filteredRows.value.reduce((acc, r) => acc + (r.amountPaid ?? 0), 0));

const emptyTitle = computed(() => (searchTerm.value ? t('ui.list.noResults') : t('expenses.table.empty')));

onMounted(fetchAll);
watch([begin, end], fetchAll);

async function fetchAll() {
  try {
    await fetchExpenses(begin.value, end.value);
  } catch (err) {
    onLoadError(extractStatus(err));
  }
}

function statusOf(row: Expense) {
  return entryStatus(t, 'expense', row);
}

function quickActions(row: Expense): RowAction[] {
  return [
    {
      icon: 'pi pi-check-circle',
      label: t('expenses.menu.pay'),
      visible: row.status === 'Em aberto',
      run: () => confirmPayFor(row._id),
    },
    {
      icon: 'pi pi-undo',
      label: t('expenses.menu.unpay'),
      visible: row.status === 'Pago',
      run: () => confirmUnpayFor(row._id),
    },
    { icon: 'pi pi-pencil', label: t('expenses.menu.edit'), run: () => openExpense('edit', row._id) },
  ];
}

function openExpense(mode: 'new' | 'edit' | 'clone', id: string | null) {
  if ((mode === 'edit' || mode === 'clone') && !id) return;
  expenseDialog.mode = mode;
  expenseDialog.expenseId = id;
  expenseDialog.visible = true;
}

function openRowMenu(e: MouseEvent, row: Expense) {
  rowMenuTarget.value = row;
  rowMenu.value?.toggle(e);
}

function onRowContext(e: { originalEvent: Event; data: Expense }) {
  rowMenuTarget.value = e.data;
  ctxMenu.value?.show(e.originalEvent);
}

function closeExpenseDialog() {
  expenseDialog.visible = false;
}

async function onExpenseSubmit(payload: ExpenseFormPayload, mode: 'new' | 'edit' | 'clone') {
  closeExpenseDialog();
  try {
    if (mode === 'edit') {
      await update(payload);
      toast.add({ severity: 'success', summary: t('expenses.success.edited'), life: 4000 });
    } else {
      await create(payload);
      toast.add({ severity: 'success', summary: t('expenses.success.added'), life: 4000 });
    }
    await fetchAll();
  } catch (err) {
    onSaveError(extractStatus(err));
  }
}

function onGeneratorSubmit() {
  generatorVisible.value = false;
  toast.add({ severity: 'success', summary: t('expenses.success.generated'), life: 4000 });
  fetchAll();
}

function openRepeat(row: Expense) {
  repeatDialog.source = row;
  repeatDialog.visible = true;
}

function onRepeatSubmit() {
  repeatDialog.visible = false;
  toast.add({ severity: 'success', summary: t('expenses.success.generated'), life: 4000 });
  fetchAll();
}

function confirmDeleteFor(id: string) {
  confirm.require({
    message: t('expenses.confirm.deleteMessage'),
    header: t('expenses.confirm.deleteHeader'),
    icon: 'pi pi-trash',
    rejectProps: { label: t('common.actions.cancel'), severity: 'secondary', text: true },
    acceptProps: { label: t('common.actions.delete'), severity: 'danger' },
    accept: async () => {
      try {
        await remove(id);
        toast.add({ severity: 'success', summary: t('expenses.success.deleted'), life: 4000 });
        await fetchAll();
      } catch (err) {
        onSaveError(extractStatus(err));
      }
    },
  });
}

function confirmPayFor(id: string) {
  confirm.require({
    message: t('expenses.confirm.payMessage'),
    header: t('expenses.confirm.payHeader'),
    icon: 'pi pi-check-circle',
    rejectProps: { label: t('common.actions.cancel'), severity: 'secondary', text: true },
    acceptProps: { label: t('common.actions.pay') },
    accept: async () => {
      try {
        await pay(id);
        toast.add({ severity: 'success', summary: t('expenses.success.paid'), life: 4000 });
        await fetchAll();
      } catch (err) {
        onSaveError(extractStatus(err));
      }
    },
  });
}

function confirmUnpayFor(id: string) {
  confirm.require({
    message: t('expenses.confirm.unpayMessage'),
    header: t('expenses.confirm.unpayHeader'),
    icon: 'pi pi-undo',
    rejectProps: { label: t('common.actions.cancel'), severity: 'secondary', text: true },
    acceptProps: { label: t('common.actions.undoPayment') },
    accept: async () => {
      try {
        await unpay(id);
        toast.add({ severity: 'success', summary: t('expenses.success.unpaid'), life: 4000 });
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
