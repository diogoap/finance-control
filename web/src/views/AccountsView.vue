<template>
  <div>
    <PageHeader :title="$t('accounts.title')" :primary-label="$t('ui.new.account')" @primary="openNew" />

    <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <label class="flex h-10 cursor-pointer items-center gap-2.5 text-sm font-medium">
        <ToggleSwitch v-model="listDisabled" input-id="accountsShowInactive" />
        {{ $t('ui.list.showInactive') }}
      </label>
      <div class="w-full sm:w-64 lg:w-72">
        <ToolbarSearch v-model="searchTerm" :placeholder="$t('accounts.searchPlaceholder')" />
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
        @row-dblclick="(e) => openEditFor(e.data._id)"
      >
        <Column field="name" :header="$t('accounts.headers.name')" sortable>
          <template #body="{ data }">
            <span class="flex items-center gap-3">
              <AccountIcon :account="data" size="md" :tooltip="false" aria-hidden="true" />
              <span class="font-medium">{{ data.name }}</span>
              <span
                v-if="data._currency?.currencyCode"
                class="rounded-md bg-surface-100 px-1.5 py-0.5 text-[11px] font-semibold text-muted-color dark:bg-surface-800"
              >
                {{ data._currency.currencyCode }}
              </span>
            </span>
          </template>
          <template #footer>
            <span class="font-medium text-muted-color">{{ $t('common.records', { count: filteredRows.length }) }}</span>
          </template>
        </Column>
        <Column field="order" :header="$t('accounts.headers.order')" sortable style="width: 6rem">
          <template #body="{ data }">
            <span class="tabular-nums text-muted-color">{{ data.order }}</span>
          </template>
        </Column>
        <Column field="enabled" :header="$t('common.fields.status')" sortable style="width: 9rem">
          <template #body="{ data }">
            <StatusTag v-bind="activeStatus(t, data.enabled)" />
          </template>
        </Column>
        <Column
          field="initialBalance"
          :header="$t('accounts.headers.initialBalance')"
          sortable
          style="width: 11rem"
          header-class="header-end"
        >
          <template #body="{ data }">
            <MoneyAmount
              :value="data.initialBalance"
              :currency="data._currency?.currencyCode"
              class="block text-right font-semibold"
            />
          </template>
        </Column>
        <Column style="width: 6.5rem">
          <template #body="{ data }">
            <RowActions :actions="quickActions(data)" @more="(e) => openRowMenu(e, data)" />
          </template>
        </Column>
        <template #empty>
          <EmptyState :title="emptyTitle" icon="pi pi-building-columns" />
        </template>
      </DataTable>
    </div>

    <template v-else>
      <div class="mb-2 px-1 text-[13px] text-muted-color">
        {{ $t('common.records', { count: filteredRows.length }) }}
      </div>
      <div class="fc-card divide-y divide-line-subtle overflow-hidden">
        <template v-if="loading && rows.length === 0">
          <div v-for="n in 4" :key="n" class="flex items-center gap-3 px-4 py-3">
            <Skeleton shape="square" size="2.75rem" border-radius="12px" />
            <div class="flex-1"><Skeleton width="50%" class="mb-2" /><Skeleton width="30%" /></div>
          </div>
        </template>
        <ListCard
          v-for="row in filteredRows"
          v-else
          :key="row._id"
          :title="row.name"
          :meta="metaOf(row)"
          @open="openEditFor(row._id)"
          @more="(e) => openRowMenu(e, row)"
        >
          <template #leading>
            <AccountIcon :account="row" size="lg" :tooltip="false" aria-hidden="true" />
          </template>
          <template #amount>
            <MoneyAmount :value="row.initialBalance" :currency="row._currency?.currencyCode" />
          </template>
          <template #status>
            <StatusTag v-if="!row.enabled" v-bind="activeStatus(t, row.enabled)" />
          </template>
        </ListCard>
        <EmptyState v-if="!loading && filteredRows.length === 0" :title="emptyTitle" icon="pi pi-building-columns" />
      </div>
    </template>

    <Menu ref="rowMenu" :model="rowMenuItems" :popup="true" append-to="body" />
    <ContextMenu ref="ctxMenu" :model="rowMenuItems" append-to="body" />

    <AccountFormDialog
      :visible="dialog.visible"
      :mode="dialog.mode"
      :account-id="dialog.accountId"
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
import AccountIcon from '../components/ui/AccountIcon.vue';
import PageHeader from '../components/ui/PageHeader.vue';
import MoneyAmount from '../components/ui/MoneyAmount.vue';
import StatusTag from '../components/ui/StatusTag.vue';
import RowActions, { type RowAction } from '../components/ui/RowActions.vue';
import ListCard from '../components/ui/ListCard.vue';
import EmptyState from '../components/ui/EmptyState.vue';
import { useAccounts, type Account, type NewAccount } from '../composables/useAccounts';
import { useReferenceData } from '../composables/useReferenceData';
import { useIsMobile } from '../composables/useIsMobile';
import { pageSize } from '../composables/usePagination';
import { useSearchFilter } from '../composables/useSearchFilter';
import { removeAccountImage, uploadAccountImage, type AccountImageChange } from '../lib/accountImages';
import { activeStatus } from '../lib/statusTags';
import AccountFormDialog from './accounts/AccountFormDialog.vue';

const toast = useToast();
const confirm = useConfirm();
const { t } = useI18n();
const { isMobile } = useIsMobile();

const { rows, loading, listDisabled, fetchAll, create, update, toggleEnabled } = useAccounts();
const { invalidate } = useReferenceData();

const { searchTerm, filteredRows } = useSearchFilter(rows);

const dialog = reactive<{ visible: boolean; mode: 'new' | 'edit'; accountId: string | null }>({
  visible: false,
  mode: 'new',
  accountId: null,
});

const rowMenu = ref();
const ctxMenu = ref();
const rowMenuTarget = ref<Account | null>(null);
const rowMenuItems = computed<MenuItem[]>(() => {
  const row = rowMenuTarget.value;
  if (!row) return [];
  return [
    { label: t('accounts.menu.edit'), icon: 'pi pi-pencil', command: () => openEditFor(row._id) },
    {
      label: row.enabled ? t('accounts.menu.deactivate') : t('accounts.menu.activate'),
      icon: row.enabled ? 'pi pi-eye-slash' : 'pi pi-eye',
      command: () => confirmToggleFor(row._id, !row.enabled),
    },
  ];
});

const emptyTitle = computed(() => (searchTerm.value ? t('ui.list.noResults') : t('accounts.table.empty')));

onMounted(load);
watch(listDisabled, load);

function load() {
  fetchAll().catch((err) => onLoadError(extractStatus(err)));
}

function metaOf(row: Account): string {
  return [row._currency?.currencyCode, `${t('accounts.headers.order')} ${row.order}`].filter(Boolean).join(' · ');
}

function quickActions(row: Account): RowAction[] {
  return [{ icon: 'pi pi-pencil', label: t('accounts.menu.edit'), run: () => openEditFor(row._id) }];
}

function openNew() {
  dialog.mode = 'new';
  dialog.accountId = null;
  dialog.visible = true;
}

function openEditFor(id: string) {
  dialog.mode = 'edit';
  dialog.accountId = id;
  dialog.visible = true;
}

function openRowMenu(e: MouseEvent, row: Account) {
  rowMenuTarget.value = row;
  rowMenu.value?.toggle(e);
}

function onRowContext(e: { originalEvent: Event; data: Account }) {
  rowMenuTarget.value = e.data;
  ctxMenu.value?.show(e.originalEvent);
}

function closeDialog() {
  dialog.visible = false;
}

async function onDialogSubmit(payload: Account | NewAccount, mode: 'new' | 'edit', image: AccountImageChange) {
  closeDialog();
  try {
    let id: string;
    if (mode === 'new') {
      id = await create(payload as NewAccount);
    } else {
      await update(payload as Account);
      id = (payload as Account)._id;
    }
    // The image needs the account's id, so it goes up once the account is saved.
    if (image.kind === 'set') await uploadAccountImage(id, image.blob);
    else if (image.kind === 'remove') await removeAccountImage(id);
    toast.add({
      severity: 'success',
      summary: mode === 'new' ? t('accounts.success.added') : t('accounts.success.edited'),
      life: 4000,
    });
  } catch (err) {
    onSaveError(extractStatus(err));
  }
  // Refresh even after an error: the account may have saved before its image failed.
  invalidate('accounts');
  load();
}

function confirmToggleFor(id: string, enable: boolean) {
  confirm.require({
    message: enable ? t('accounts.confirm.activateMessage') : t('accounts.confirm.deactivateMessage'),
    header: enable ? t('accounts.confirm.activateHeader') : t('accounts.confirm.deactivateHeader'),
    icon: enable ? 'pi pi-eye' : 'pi pi-eye-slash',
    rejectProps: { label: t('common.actions.cancel'), severity: 'secondary', text: true },
    acceptProps: { label: enable ? t('common.actions.activate') : t('common.actions.deactivate') },
    accept: async () => {
      try {
        await toggleEnabled(id, enable);
        toast.add({
          severity: 'success',
          summary: enable ? t('accounts.success.activated') : t('accounts.success.deactivated'),
          life: 4000,
        });
        invalidate('accounts');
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
