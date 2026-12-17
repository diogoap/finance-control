<template>
  <div>
    <PageHeader :title="$t('loans.title')" :primary-label="$t('ui.new.loan')" @primary="openLoan('new', null)">
      <template #summary>
        <span>{{ $t('ui.list.balance') }} · {{ currentMonthLabel }}</span>
        <MoneyAmount :value="balance" tone="auto" class="font-semibold" />
        <AccountBalancesButton :begin="currentMonth.begin" :end="currentMonth.end" class="-ml-2" />
      </template>
    </PageHeader>

    <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <label class="flex h-10 cursor-pointer items-center gap-2.5 text-sm font-medium">
        <ToggleSwitch v-model="listPaid" input-id="loansShowSettled" />
        {{ $t('ui.list.showSettled') }}
      </label>
      <div class="w-full sm:w-64 lg:w-72">
        <ToolbarSearch v-model="searchTerm" :placeholder="$t('loans.searchPlaceholder')" />
      </div>
    </div>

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
        @row-dblclick="(e) => openLoan('edit', e.data._id)"
      >
        <Column field="description" :header="$t('loans.headers.description')" sortable>
          <template #body="{ data }">
            <span class="font-medium">{{ data.description }}</span>
          </template>
          <template #footer>
            <span class="font-medium text-muted-color">{{ $t('ui.list.entries', { count: filteredRows.length }) }}</span>
          </template>
        </Column>
        <Column field="type" :header="$t('loans.headers.type')" sortable style="width: 9rem">
          <template #body="{ data }">
            <span class="flex items-center gap-1.5 text-muted-color">
              <i :class="[typeIcon(data), 'text-xs']" aria-hidden="true" />
              {{ $t('enums.loanType.' + data.type) }}
            </span>
          </template>
        </Column>
        <Column
          field="transactionDate"
          :header="$t('loans.headers.date')"
          sortable
          style="width: 7rem"
          class="hidden xl:table-cell"
          header-class="hidden xl:table-cell"
          footer-class="hidden xl:table-cell"
        >
          <template #body="{ data }">
            <span class="tabular-nums text-muted-color">{{ formatShortDate(data.transactionDate) }}</span>
          </template>
        </Column>
        <Column field="dueDate" :header="$t('loans.headers.dueDate')" sortable style="width: 7rem">
          <template #body="{ data }">
            <span class="tabular-nums text-muted-color">{{ formatShortDate(data.dueDate) }}</span>
          </template>
        </Column>
        <Column field="_account.name" :header="$t('loans.headers.account')" sortable style="width: 7rem">
          <template #body="{ data }">
            <AccountIcon v-if="data._account" :account="data._account" />
          </template>
        </Column>
        <Column field="status" :header="$t('common.fields.status')" sortable style="width: 8rem">
          <template #body="{ data }">
            <StatusTag v-bind="loanStatus(t, data)" />
          </template>
        </Column>
        <Column field="amount" :header="$t('loans.headers.amount')" sortable header-class="header-end" style="width: 9rem">
          <template #body="{ data }">
            <MoneyAmount :value="data.amount" :currency="data._currency?.currencyCode" class="block text-right font-semibold" />
          </template>
          <template #footer>
            <MoneyAmount :value="amountTotal" class="block text-right" />
          </template>
        </Column>
        <Column style="width: 7.5rem">
          <template #body="{ data }">
            <RowActions :actions="quickActions(data)" @more="(e) => openRowMenu(e, data)" />
          </template>
        </Column>
        <template #empty>
          <EmptyState :title="emptyTitle" icon="pi pi-money-bill" />
        </template>
      </DataTable>
    </div>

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
          <div v-for="n in 3" :key="n" class="flex items-center gap-3 px-4 py-3">
            <Skeleton shape="square" size="2.75rem" border-radius="12px" />
            <div class="flex-1"><Skeleton width="60%" class="mb-2" /><Skeleton width="40%" /></div>
          </div>
        </template>
        <ListCard
          v-for="row in filteredRows"
          v-else
          :key="row._id"
          :title="row.description"
          @open="openLoan('edit', row._id)"
          @more="(e) => openRowMenu(e, row)"
        >
          <template #leading><DateBadge :date="row.dueDate" /></template>
          <template #meta>
            <AccountIcon v-if="row._account" :account="row._account" size="xs" />
            <span class="truncate">{{ $t('enums.loanType.' + row.type) }}</span>
          </template>
          <template #amount><MoneyAmount :value="row.amount" :currency="row._currency?.currencyCode" /></template>
          <template #status><StatusTag v-bind="loanStatus(t, row)" /></template>
        </ListCard>
        <EmptyState v-if="!loading && filteredRows.length === 0" :title="emptyTitle" icon="pi pi-money-bill" />
      </div>
    </template>

    <Menu ref="rowMenu" :model="rowMenuItems" :popup="true" append-to="body" />
    <ContextMenu ref="ctxMenu" :model="rowMenuItems" append-to="body" />

    <LoanFormDialog
      :visible="dialog.visible"
      :mode="dialog.mode"
      :loan-id="dialog.loanId"
      @submit="onDialogSubmit"
      @close="closeDialog"
      @load-error="onLoadError"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';
import ToggleSwitch from 'primevue/toggleswitch';
import Menu from 'primevue/menu';
import ContextMenu from 'primevue/contextmenu';
import Skeleton from 'primevue/skeleton';
import type { MenuItem } from 'primevue/menuitem';
import { useToast } from 'primevue/usetoast';
import { useConfirm } from 'primevue/useconfirm';
import { useI18n } from 'vue-i18n';
import ToolbarSearch from '../components/ToolbarSearch.vue';
import AccountBalancesButton from '../components/ui/AccountBalancesButton.vue';
import AccountIcon from '../components/ui/AccountIcon.vue';
import PageHeader from '../components/ui/PageHeader.vue';
import MoneyAmount from '../components/ui/MoneyAmount.vue';
import StatusTag from '../components/ui/StatusTag.vue';
import RowActions, { type RowAction } from '../components/ui/RowActions.vue';
import ListCard from '../components/ui/ListCard.vue';
import DateBadge from '../components/ui/DateBadge.vue';
import EmptyState from '../components/ui/EmptyState.vue';
import { useLoans, type Loan, type LoanFormPayload } from '../composables/useLoans';
import { useIsMobile } from '../composables/useIsMobile';
import { pageSize } from '../composables/usePagination';
import { useSearchFilter } from '../composables/useSearchFilter';
import { formatShortDate, getActualMonth } from '../lib/dateUtils';
import { formatLocale } from '../lib/userLocale';
import { loanStatus } from '../lib/statusTags';
import LoanFormDialog from './loans/LoanFormDialog.vue';

const toast = useToast();
const confirm = useConfirm();
const { t } = useI18n();
const { isMobile } = useIsMobile();

const { rows, loading, listPaid, balance, fetchAll, create, update, remove, pay, unpay } = useLoans();

const { searchTerm, filteredRows } = useSearchFilter(rows);

const dialog = reactive<{ visible: boolean; mode: 'new' | 'edit' | 'clone'; loanId: string | null }>({
  visible: false,
  mode: 'new',
  loanId: null,
});

const rowMenu = ref();
const ctxMenu = ref();
const rowMenuTarget = ref<Loan | null>(null);
const rowMenuItems = computed<MenuItem[]>(() => {
  const row = rowMenuTarget.value;
  if (!row) return [];
  return [
    { label: t('loans.menu.edit'), icon: 'pi pi-pencil', command: () => openLoan('edit', row._id) },
    {
      label: t('loans.menu.settle'),
      icon: 'pi pi-check-circle',
      visible: row.status === 'Em aberto',
      command: () => confirmSettleFor(row._id),
    },
    {
      label: t('loans.menu.unsettle'),
      icon: 'pi pi-undo',
      visible: row.status === 'Quitado',
      command: () => confirmUnsettleFor(row._id),
    },
    { label: t('loans.menu.clone'), icon: 'pi pi-clone', command: () => openLoan('clone', row._id) },
    { separator: true },
    {
      label: t('loans.menu.delete'),
      icon: 'pi pi-trash',
      class: 'fc-menu-danger',
      command: () => confirmDeleteFor(row._id),
    },
  ];
});

const amountTotal = computed(() => filteredRows.value.reduce((acc, r) => acc + (r.amount ?? 0), 0));
const emptyTitle = computed(() => (searchTerm.value ? t('ui.list.noResults') : t('loans.table.empty')));

// The balance in the header always covers the current month (see buildCurrentMonthFilter in useLoans).
const currentMonthLabel = computed(() =>
  new Intl.DateTimeFormat(formatLocale.value, { month: 'long', year: 'numeric' }).format(new Date()),
);
const currentMonth = getActualMonth();

onMounted(load);
watch(listPaid, load);

function load() {
  fetchAll().catch((err) => onLoadError(extractStatus(err)));
}

function typeIcon(row: Loan): string {
  return row.type === 'Tomado' ? 'pi pi-arrow-down-left' : 'pi pi-arrow-up-right';
}

function quickActions(row: Loan): RowAction[] {
  return [
    {
      icon: 'pi pi-check-circle',
      label: t('loans.menu.settle'),
      visible: row.status === 'Em aberto',
      run: () => confirmSettleFor(row._id),
    },
    {
      icon: 'pi pi-undo',
      label: t('loans.menu.unsettle'),
      visible: row.status === 'Quitado',
      run: () => confirmUnsettleFor(row._id),
    },
    { icon: 'pi pi-pencil', label: t('loans.menu.edit'), run: () => openLoan('edit', row._id) },
  ];
}

function openLoan(mode: 'new' | 'edit' | 'clone', id: string | null) {
  if ((mode === 'edit' || mode === 'clone') && !id) return;
  dialog.mode = mode;
  dialog.loanId = id;
  dialog.visible = true;
}

function openRowMenu(e: MouseEvent, row: Loan) {
  rowMenuTarget.value = row;
  rowMenu.value?.toggle(e);
}

function onRowContext(e: { originalEvent: Event; data: Loan }) {
  rowMenuTarget.value = e.data;
  ctxMenu.value?.show(e.originalEvent);
}

function closeDialog() {
  dialog.visible = false;
}

async function onDialogSubmit(payload: LoanFormPayload, mode: 'new' | 'edit' | 'clone') {
  closeDialog();
  try {
    if (mode === 'edit') {
      await update(payload);
      toast.add({ severity: 'success', summary: t('loans.success.edited'), life: 4000 });
    } else {
      await create(payload);
      toast.add({ severity: 'success', summary: t('loans.success.added'), life: 4000 });
    }
    await fetchAll();
  } catch (err) {
    onSaveError(extractStatus(err));
  }
}

function confirmDeleteFor(id: string) {
  confirm.require({
    message: t('loans.confirm.deleteMessage'),
    header: t('loans.confirm.deleteHeader'),
    icon: 'pi pi-trash',
    rejectProps: { label: t('common.actions.cancel'), severity: 'secondary', text: true },
    acceptProps: { label: t('common.actions.delete'), severity: 'danger' },
    accept: async () => {
      try {
        await remove(id);
        toast.add({ severity: 'success', summary: t('loans.success.deleted'), life: 4000 });
        await fetchAll();
      } catch (err) {
        onSaveError(extractStatus(err));
      }
    },
  });
}

function confirmSettleFor(id: string) {
  confirm.require({
    message: t('loans.confirm.settleMessage'),
    header: t('loans.confirm.settleHeader'),
    icon: 'pi pi-check-circle',
    rejectProps: { label: t('common.actions.cancel'), severity: 'secondary', text: true },
    acceptProps: { label: t('common.actions.settle') },
    accept: async () => {
      try {
        await pay(id);
        toast.add({ severity: 'success', summary: t('loans.success.settled'), life: 4000 });
        await fetchAll();
      } catch (err) {
        onSaveError(extractStatus(err));
      }
    },
  });
}

function confirmUnsettleFor(id: string) {
  confirm.require({
    message: t('loans.confirm.unsettleMessage'),
    header: t('loans.confirm.unsettleHeader'),
    icon: 'pi pi-undo',
    rejectProps: { label: t('common.actions.cancel'), severity: 'secondary', text: true },
    acceptProps: { label: t('common.actions.undoSettlement') },
    accept: async () => {
      try {
        await unpay(id);
        toast.add({ severity: 'success', summary: t('loans.success.unsettled'), life: 4000 });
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
