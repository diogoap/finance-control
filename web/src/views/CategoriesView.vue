<template>
  <div>
    <PageHeader :title="$t('categories.title')" :primary-label="$t('ui.new.category')" @primary="openNew" />

    <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <label class="flex h-10 cursor-pointer items-center gap-2.5 text-sm font-medium">
        <ToggleSwitch v-model="listDisabled" input-id="categoriesShowInactive" />
        {{ $t('ui.list.showInactive') }}
      </label>
      <div class="w-full sm:w-64 lg:w-72">
        <ToolbarSearch v-model="searchTerm" :placeholder="$t('categories.searchPlaceholder')" />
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
        <Column field="name" :header="$t('categories.headers.description')" sortable>
          <template #body="{ data }">
            <span class="flex items-center gap-3">
              <TypeIcon :type="data.type" />
              <span class="font-medium">{{ data.name }}</span>
            </span>
          </template>
          <template #footer>
            <span class="font-medium text-muted-color">{{ $t('common.records', { count: filteredRows.length }) }}</span>
          </template>
        </Column>
        <Column field="type" :header="$t('categories.headers.type')" sortable style="width: 10rem">
          <template #body="{ data }">
            <span class="text-muted-color">{{ $t('enums.categoryType.' + data.type) }}</span>
          </template>
        </Column>
        <Column field="enabled" :header="$t('common.fields.status')" sortable style="width: 9rem">
          <template #body="{ data }">
            <StatusTag v-bind="activeStatus(t, data.enabled)" />
          </template>
        </Column>
        <Column style="width: 7.5rem">
          <template #body="{ data }">
            <RowActions :actions="quickActions(data)" @more="(e) => openRowMenu(e, data)" />
          </template>
        </Column>
        <template #empty>
          <EmptyState :title="emptyTitle" icon="pi pi-tags" />
        </template>
      </DataTable>
    </div>

    <template v-else>
      <div class="mb-2 px-1 text-[13px] text-muted-color">
        {{ $t('common.records', { count: filteredRows.length }) }}
      </div>
      <div class="fc-card divide-y divide-line-subtle overflow-hidden">
        <template v-if="loading && rows.length === 0">
          <div v-for="n in 5" :key="n" class="flex items-center gap-3 px-4 py-3">
            <Skeleton shape="square" size="2.75rem" border-radius="12px" />
            <div class="flex-1"><Skeleton width="50%" class="mb-2" /><Skeleton width="30%" /></div>
          </div>
        </template>
        <ListCard
          v-for="row in filteredRows"
          v-else
          :key="row._id"
          :title="row.name"
          :meta="$t('enums.categoryType.' + row.type)"
          @open="openEditFor(row._id)"
          @more="(e) => openRowMenu(e, row)"
        >
          <template #leading><TypeIcon :type="row.type" size="lg" /></template>
          <template #status>
            <StatusTag v-if="!row.enabled" v-bind="activeStatus(t, row.enabled)" />
          </template>
        </ListCard>
        <EmptyState v-if="!loading && filteredRows.length === 0" :title="emptyTitle" icon="pi pi-tags" />
      </div>
    </template>

    <Menu ref="rowMenu" :model="rowMenuItems" :popup="true" append-to="body" />
    <ContextMenu ref="ctxMenu" :model="rowMenuItems" append-to="body" />

    <CategoryFormDialog
      :visible="dialog.visible"
      :mode="dialog.mode"
      :category-id="dialog.categoryId"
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
import PageHeader from '../components/ui/PageHeader.vue';
import StatusTag from '../components/ui/StatusTag.vue';
import RowActions, { type RowAction } from '../components/ui/RowActions.vue';
import ListCard from '../components/ui/ListCard.vue';
import EmptyState from '../components/ui/EmptyState.vue';
import TypeIcon from '../components/ui/TypeIcon.vue';
import { useCategories, type Category, type NewCategory } from '../composables/useCategories';
import { useIsMobile } from '../composables/useIsMobile';
import { pageSize } from '../composables/usePagination';
import { useSearchFilter } from '../composables/useSearchFilter';
import { activeStatus } from '../lib/statusTags';
import CategoryFormDialog from './categories/CategoryFormDialog.vue';

const toast = useToast();
const confirm = useConfirm();
const { t } = useI18n();
const { isMobile } = useIsMobile();

const { rows, loading, listDisabled, fetchAll, create, update, toggleEnabled } = useCategories();

const { searchTerm, filteredRows } = useSearchFilter(rows);

const dialog = reactive<{ visible: boolean; mode: 'new' | 'edit'; categoryId: string | null }>({
  visible: false,
  mode: 'new',
  categoryId: null,
});

const rowMenu = ref();
const ctxMenu = ref();
const rowMenuTarget = ref<Category | null>(null);
const rowMenuItems = computed<MenuItem[]>(() => {
  const row = rowMenuTarget.value;
  if (!row) return [];
  return [
    { label: t('categories.menu.edit'), icon: 'pi pi-pencil', command: () => openEditFor(row._id) },
    {
      label: row.enabled ? t('categories.menu.deactivate') : t('categories.menu.activate'),
      icon: row.enabled ? 'pi pi-eye-slash' : 'pi pi-eye',
      command: () => confirmToggleFor(row._id, !row.enabled),
    },
  ];
});

const emptyTitle = computed(() => (searchTerm.value ? t('ui.list.noResults') : t('categories.table.empty')));

onMounted(load);
watch(listDisabled, load);

function load() {
  fetchAll().catch((err) => onLoadError(extractStatus(err)));
}

function quickActions(row: Category): RowAction[] {
  return [{ icon: 'pi pi-pencil', label: t('categories.menu.edit'), run: () => openEditFor(row._id) }];
}

function openNew() {
  dialog.mode = 'new';
  dialog.categoryId = null;
  dialog.visible = true;
}

function openEditFor(id: string) {
  dialog.mode = 'edit';
  dialog.categoryId = id;
  dialog.visible = true;
}

function openRowMenu(e: MouseEvent, row: Category) {
  rowMenuTarget.value = row;
  rowMenu.value?.toggle(e);
}

function onRowContext(e: { originalEvent: Event; data: Category }) {
  rowMenuTarget.value = e.data;
  ctxMenu.value?.show(e.originalEvent);
}

function closeDialog() {
  dialog.visible = false;
}

async function onDialogSubmit(payload: Category | NewCategory, mode: 'new' | 'edit') {
  closeDialog();
  try {
    if (mode === 'new') {
      await create(payload as NewCategory);
      toast.add({ severity: 'success', summary: t('categories.success.added'), life: 4000 });
    } else {
      await update(payload as Category);
      toast.add({ severity: 'success', summary: t('categories.success.edited'), life: 4000 });
    }
    await fetchAll();
  } catch (err) {
    onSaveError(extractStatus(err));
  }
}

function confirmToggleFor(id: string, enable: boolean) {
  confirm.require({
    message: enable ? t('categories.confirm.activateMessage') : t('categories.confirm.deactivateMessage'),
    header: enable ? t('categories.confirm.activateHeader') : t('categories.confirm.deactivateHeader'),
    icon: enable ? 'pi pi-eye' : 'pi pi-eye-slash',
    rejectProps: { label: t('common.actions.cancel'), severity: 'secondary', text: true },
    acceptProps: { label: enable ? t('common.actions.activate') : t('common.actions.deactivate') },
    accept: async () => {
      try {
        await toggleEnabled(id, enable);
        toast.add({
          severity: 'success',
          summary: enable ? t('categories.success.activated') : t('categories.success.deactivated'),
          life: 4000,
        });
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
