<template>
  <div>
    <PageHeader
      :title="$t('transfers.title')"
      :primary-label="$t('ui.new.transfer')"
      @primary="openTransfer('new', null)"
    >
      <template #summary>
        <span>{{ $t('ui.list.balance') }}</span>
        <MoneyAmount :value="balance" tone="auto" class="font-semibold" />
        <AccountBalancesButton :begin="begin" :end="end" class="-ml-2" />
      </template>
    </PageHeader>

    <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <PeriodSwitcher />
      <div class="w-full sm:w-64 lg:w-72">
        <ToolbarSearch v-model="searchTerm" :placeholder="$t('transfers.searchPlaceholder')" />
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
        @row-dblclick="(e) => openTransfer('edit', e.data._id)"
      >
        <Column field="date" :header="$t('transfers.headers.date')" sortable style="width: 7rem">
          <template #body="{ data }">
            <span class="tabular-nums text-muted-color">{{ formatShortDate(data.date) }}</span>
          </template>
          <template #footer>
            <span class="font-medium text-muted-color">{{ $t('ui.list.entries', { count: filteredRows.length }) }}</span>
          </template>
        </Column>
        <Column field="_accountOrigin.name" :header="$t('transfers.headers.origin')" sortable>
          <template #body="{ data }">
            <span class="flex min-w-0 items-center gap-2.5">
              <AccountIcon :account="data._accountOrigin" :tooltip="false" aria-hidden="true" />
              <span class="truncate font-medium">{{ data._accountOrigin?.name }}</span>
            </span>
          </template>
        </Column>
        <Column style="width: 2.5rem">
          <template #body>
            <i class="pi pi-arrow-right text-xs text-muted-color" aria-hidden="true" />
          </template>
        </Column>
        <Column field="_accountTarget.name" :header="$t('transfers.headers.target')" sortable>
          <template #body="{ data }">
            <span class="flex min-w-0 items-center gap-2.5">
              <AccountIcon :account="data._accountTarget" :tooltip="false" aria-hidden="true" />
              <span class="truncate font-medium">{{ data._accountTarget?.name }}</span>
            </span>
          </template>
        </Column>
        <Column field="amount" :header="$t('transfers.headers.amount')" sortable header-class="header-end" style="width: 10rem">
          <template #body="{ data }">
            <MoneyAmount :value="data.amount" :currency="data._currency?.currencyCode" class="block text-right font-semibold" />
          </template>
          <template #footer>
            <MoneyAmount :value="amountTotal" class="block text-right" />
          </template>
        </Column>
        <Column style="width: 6rem">
          <template #body="{ data }">
            <RowActions :actions="quickActions(data)" @more="(e) => openRowMenu(e, data)" />
          </template>
        </Column>
        <template #empty>
          <EmptyState :title="emptyTitle" icon="pi pi-arrow-right-arrow-left" />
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
          <div v-for="n in 4" :key="n" class="flex items-center gap-3 px-4 py-3">
            <Skeleton shape="square" size="2.75rem" border-radius="12px" />
            <div class="flex-1"><Skeleton width="60%" class="mb-2" /><Skeleton width="40%" /></div>
          </div>
        </template>
        <ListCard
          v-for="row in filteredRows"
          v-else
          :key="row._id"
          :title="row._accountTarget?.name ?? ''"
          @open="openTransfer('edit', row._id)"
          @more="(e) => openRowMenu(e, row)"
        >
          <template #leading><DateBadge :date="row.date" /></template>
          <template #meta>
            <span class="shrink-0">{{ $t('ui.list.from') }}</span>
            <AccountIcon :account="row._accountOrigin" size="xs" :tooltip="false" aria-hidden="true" />
            <span class="truncate">{{ row._accountOrigin?.name }}</span>
          </template>
          <template #amount><MoneyAmount :value="row.amount" :currency="row._currency?.currencyCode" /></template>
        </ListCard>
        <EmptyState
          v-if="!loading && filteredRows.length === 0"
          :title="emptyTitle"
          icon="pi pi-arrow-right-arrow-left"
        />
      </div>
    </template>

    <Menu ref="rowMenu" :model="rowMenuItems" :popup="true" append-to="body" />
    <ContextMenu ref="ctxMenu" :model="rowMenuItems" append-to="body" />

    <TransferFormDialog
      :visible="dialog.visible"
      :mode="dialog.mode"
      :transfer-id="dialog.transferId"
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
import PeriodSwitcher from '../components/ui/PeriodSwitcher.vue';
import MoneyAmount from '../components/ui/MoneyAmount.vue';
import RowActions, { type RowAction } from '../components/ui/RowActions.vue';
import ListCard from '../components/ui/ListCard.vue';
import DateBadge from '../components/ui/DateBadge.vue';
import EmptyState from '../components/ui/EmptyState.vue';
import { useTransfers, type Transfer, type TransferFormPayload } from '../composables/useTransfers';
import { useIsMobile } from '../composables/useIsMobile';
import { usePeriod } from '../composables/usePeriod';
import { pageSize } from '../composables/usePagination';
import { useSearchFilter } from '../composables/useSearchFilter';
import { formatShortDate } from '../lib/dateUtils';
import TransferFormDialog from './transfers/TransferFormDialog.vue';

const toast = useToast();
const confirm = useConfirm();
const { t } = useI18n();
const { isMobile } = useIsMobile();
const { begin, end } = usePeriod();

const { rows, loading, balance, fetchAll: fetchTransfers, create, update, remove } = useTransfers();

const { searchTerm, filteredRows } = useSearchFilter(rows);

const dialog = reactive<{ visible: boolean; mode: 'new' | 'edit'; transferId: string | null }>({
  visible: false,
  mode: 'new',
  transferId: null,
});

const rowMenu = ref();
const ctxMenu = ref();
const rowMenuTarget = ref<Transfer | null>(null);
const rowMenuItems = computed<MenuItem[]>(() => {
  const row = rowMenuTarget.value;
  if (!row) return [];
  return [
    { label: t('transfers.menu.edit'), icon: 'pi pi-pencil', command: () => openTransfer('edit', row._id) },
    { separator: true },
    {
      label: t('transfers.menu.delete'),
      icon: 'pi pi-trash',
      class: 'fc-menu-danger',
      command: () => confirmDeleteFor(row._id),
    },
  ];
});

const amountTotal = computed(() => filteredRows.value.reduce((acc, r) => acc + (r.amount ?? 0), 0));
const emptyTitle = computed(() => (searchTerm.value ? t('ui.list.noResults') : t('transfers.table.empty')));

onMounted(fetchAll);
watch([begin, end], fetchAll);

async function fetchAll() {
  try {
    await fetchTransfers(begin.value, end.value);
  } catch (err) {
    onLoadError(extractStatus(err));
  }
}

function quickActions(row: Transfer): RowAction[] {
  return [{ icon: 'pi pi-pencil', label: t('transfers.menu.edit'), run: () => openTransfer('edit', row._id) }];
}

function openTransfer(mode: 'new' | 'edit', id: string | null) {
  if (mode === 'edit' && !id) return;
  dialog.mode = mode;
  dialog.transferId = id;
  dialog.visible = true;
}

function openRowMenu(e: MouseEvent, row: Transfer) {
  rowMenuTarget.value = row;
  rowMenu.value?.toggle(e);
}

function onRowContext(e: { originalEvent: Event; data: Transfer }) {
  rowMenuTarget.value = e.data;
  ctxMenu.value?.show(e.originalEvent);
}

function closeDialog() {
  dialog.visible = false;
}

async function onDialogSubmit(payload: TransferFormPayload, mode: 'new' | 'edit') {
  closeDialog();
  try {
    if (mode === 'edit') {
      await update(payload);
      toast.add({ severity: 'success', summary: t('transfers.success.edited'), life: 4000 });
    } else {
      await create(payload);
      toast.add({ severity: 'success', summary: t('transfers.success.added'), life: 4000 });
    }
    await fetchAll();
  } catch (err) {
    onSaveError(extractStatus(err));
  }
}

function confirmDeleteFor(id: string) {
  confirm.require({
    message: t('transfers.confirm.deleteMessage'),
    header: t('transfers.confirm.deleteHeader'),
    icon: 'pi pi-trash',
    rejectProps: { label: t('common.actions.cancel'), severity: 'secondary', text: true },
    acceptProps: { label: t('common.actions.delete'), severity: 'danger' },
    accept: async () => {
      try {
        await remove(id);
        toast.add({ severity: 'success', summary: t('transfers.success.deleted'), life: 4000 });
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
