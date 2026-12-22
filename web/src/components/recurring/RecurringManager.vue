<template>
  <RecurringListDialog
    :visible="listVisible"
    :kind="kind"
    :reload-key="reloadKey"
    @close="listVisible = false"
    @new="openNew"
    @edit="(item) => openEdit(item._id)"
    @create-entries="(item) => openTarget(entriesDialog, item)"
    @create-all="openCreateAll"
    @delete="(item) => openTarget(deleteDialog, item)"
    @load-error="onLoadError"
  />

  <RecurringFormDialog
    :visible="formDialog.visible"
    :kind="kind"
    :mode="formDialog.mode"
    :recurring-id="formDialog.recurringId"
    :entry="formDialog.entry"
    @saved="onSaved"
    @close="formDialog.visible = false"
    @load-error="onLoadError"
    @save-error="onSaveError"
  />

  <RecurringEntriesDialog
    :visible="entriesDialog.visible"
    :kind="kind"
    :recurring="entriesDialog.item"
    @done="onEntriesCreated"
    @close="entriesDialog.visible = false"
    @load-error="onLoadError"
    @save-error="onSaveError"
  />

  <RecurringCreateAllDialog
    :visible="createAllDialog.visible"
    :kind="kind"
    :items="createAllDialog.items"
    @done="onAllEntriesCreated"
    @close="createAllDialog.visible = false"
    @load-error="onLoadError"
    @save-error="onSaveError"
  />

  <RecurringDeleteDialog
    :visible="deleteDialog.visible"
    :kind="kind"
    :recurring="deleteDialog.item"
    @done="onDeleted"
    @close="deleteDialog.visible = false"
    @load-error="onLoadError"
    @save-error="onSaveError"
  />
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useToast } from 'primevue/usetoast';
import { useI18n } from 'vue-i18n';
import RecurringListDialog from './RecurringListDialog.vue';
import RecurringFormDialog, { type RecurringSaved } from './RecurringFormDialog.vue';
import RecurringEntriesDialog from './RecurringEntriesDialog.vue';
import RecurringCreateAllDialog from './RecurringCreateAllDialog.vue';
import RecurringDeleteDialog from './RecurringDeleteDialog.vue';
import type { Recurring, RecurringEntry, RecurringKind } from '../../composables/useRecurring';

// All the recurring dialogs of the Expenses or Incomes screen. The screen opens
// them through the exposed methods and reloads its list on `changed`.

const props = defineProps<{ kind: RecurringKind }>();
const emit = defineEmits<{ (e: 'changed'): void }>();

const toast = useToast();
const { t } = useI18n();
const prefix = computed(() => (props.kind === 'expense' ? 'expenses' : 'incomes'));

const listVisible = ref(false);
const reloadKey = ref(0);

const formDialog = reactive<{
  visible: boolean;
  mode: 'new' | 'edit' | 'fromEntry';
  recurringId: string | null;
  entry: RecurringEntry | null;
}>({ visible: false, mode: 'new', recurringId: null, entry: null });

type TargetDialog = { visible: boolean; item: Recurring | null };
const entriesDialog = reactive<TargetDialog>({ visible: false, item: null });
const deleteDialog = reactive<TargetDialog>({ visible: false, item: null });
const createAllDialog = reactive<{ visible: boolean; items: Recurring[] }>({ visible: false, items: [] });

function openList() {
  listVisible.value = true;
}

function openNew() {
  Object.assign(formDialog, { visible: true, mode: 'new', recurringId: null, entry: null });
}

function openEdit(id: string) {
  Object.assign(formDialog, { visible: true, mode: 'edit', recurringId: id, entry: null });
}

function makeRecurring(entry: RecurringEntry) {
  Object.assign(formDialog, { visible: true, mode: 'fromEntry', recurringId: null, entry });
}

function openTarget(dialog: TargetDialog, item: Recurring) {
  dialog.item = item;
  dialog.visible = true;
}

function openCreateAll(items: Recurring[]) {
  createAllDialog.items = items;
  createAllDialog.visible = true;
}

function counts(parts: [string, number | undefined][]): string | undefined {
  const text = parts
    .filter(([, n]) => (n ?? 0) > 0)
    .map(([key, n]) => t(key, { count: n }, n as number))
    .join(' · ');
  return text || undefined;
}

function done(summary: string, detail?: string) {
  toast.add({ severity: 'success', summary, detail, life: 5000 });
  reloadKey.value++;
  emit('changed');
}

function onSaved(result: RecurringSaved) {
  formDialog.visible = false;
  done(
    t(`${prefix.value}.recurring.success.saved`),
    counts([
      ['ui.recurring.success.created', result.created],
      ['ui.recurring.success.linked', result.linked],
      ['ui.recurring.success.updated', result.updated],
    ]),
  );
}

function onEntriesCreated(result: { created: number; skipped: number }) {
  entriesDialog.visible = false;
  entriesDone(result);
}

function onAllEntriesCreated(result: { created: number; skipped: number }) {
  createAllDialog.visible = false;
  entriesDone(result);
}

function entriesDone(result: { created: number; skipped: number }) {
  done(
    t('ui.recurring.success.created', { count: result.created }, result.created),
    counts([['ui.recurring.success.skipped', result.skipped]]),
  );
}

function onDeleted(result: { deleted: number }) {
  deleteDialog.visible = false;
  done(t(`${prefix.value}.recurring.success.deleted`), counts([['ui.recurring.success.deleted', result.deleted]]));
}

function onLoadError(status: number | string) {
  toast.add({ severity: 'error', summary: t('common.errors.loadingFailed', { status }), life: 6000 });
}

function onSaveError(status: number | string) {
  toast.add({ severity: 'error', summary: t('common.errors.savingFailed', { status }), life: 6000 });
}

defineExpose({ openList, openEdit, makeRecurring });
</script>
