<template>
  <section class="flex flex-col gap-2">
    <div class="flex items-center justify-between gap-3">
      <h3 class="m-0 text-sm font-semibold">{{ $t('ui.dialog.lines') }}</h3>
      <Button icon="pi pi-plus" :label="$t('ui.dialog.addLine')" size="small" text @click="openLine('new', null)" />
    </div>
    <p v-if="lines.length === 0" class="m-0 text-sm text-muted-color">{{ $t('ui.dialog.linesHint') }}</p>
    <div v-else class="overflow-hidden rounded-xl border border-line">
      <DataTable :value="lines" data-key="_key" class="p-datatable-sm" @row-dblclick="(e) => openLine('edit', e.data)">
        <Column field="description" :header="$t('common.fields.description')">
          <template #body="{ data }"><span class="font-medium">{{ data.description }}</span></template>
          <template #footer>
            <span class="whitespace-nowrap font-medium text-muted-color">{{ $t('common.records', { count: lines.length }) }}</span>
          </template>
        </Column>
        <Column :header="$t('common.fields.account')" style="width: 4.5rem">
          <template #body="{ data }">
            <AccountIcon v-if="data._account" :account="data._account" />
          </template>
        </Column>
        <Column
          :header="$t('common.fields.category')"
          class="text-muted-color max-sm:hidden"
          header-class="max-sm:hidden"
          footer-class="max-sm:hidden"
        >
          <template #body="{ data }">{{ data._category?.name ?? '' }}</template>
        </Column>
        <Column :header="$t('common.fields.amount')" style="width: 7.5rem" header-class="header-end">
          <template #body="{ data }">
            <MoneyAmount :value="data.amount" :currency="data._currency?.currencyCode" class="block text-right font-semibold" />
          </template>
          <template #footer>
            <MoneyAmount :value="linesTotal(lines)" class="block text-right" />
          </template>
        </Column>
        <Column style="width: 6.5rem">
          <template #body="{ data }">
            <RowActions
              :actions="[{ icon: 'pi pi-pencil', label: $t('common.actions.edit'), run: () => openLine('edit', data) }]"
              @more="(e) => openMenu(e, data)"
            />
          </template>
        </Column>
      </DataTable>
    </div>
  </section>

  <Menu ref="menu" :model="menuItems" :popup="true" append-to="body" />

  <ExpenseDetailFormDialog
    v-if="kind === 'expense'"
    :visible="dialog.visible"
    :mode="dialog.mode"
    :detail="dialog.line"
    :defaults="dialog.defaults"
    hide-status
    @submit="onSubmit"
    @close="dialog.visible = false"
    @load-error="(status) => emit('load-error', status)"
  />
  <IncomeDetailFormDialog
    v-else
    :visible="dialog.visible"
    :mode="dialog.mode"
    :detail="dialog.line"
    :defaults="dialog.defaults"
    hide-status
    @submit="onSubmit"
    @close="dialog.visible = false"
    @load-error="(status) => emit('load-error', status)"
  />
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import Button from 'primevue/button';
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';
import Menu from 'primevue/menu';
import type { MenuItem } from 'primevue/menuitem';
import { useI18n } from 'vue-i18n';
import AccountIcon from './ui/AccountIcon.vue';
import MoneyAmount from './ui/MoneyAmount.vue';
import RowActions from './ui/RowActions.vue';
import ExpenseDetailFormDialog from '../views/expenses/ExpenseDetailFormDialog.vue';
import IncomeDetailFormDialog from '../views/incomes/IncomeDetailFormDialog.vue';
import type { Account, CategoryRef, Currency } from '../composables/useReferenceData';
import {
  byDescription,
  lineValues,
  linesTotal,
  newLineKey,
  type LineValues,
  type SplitLine,
} from '../lib/splitLines';

// Lines of an expense or income that doesn't exist yet: a recurring item or a
// set of installments. The lines have no status here; the parent sets it.

type Mode = 'new' | 'edit' | 'clone';
type Defaults = { account_id?: string; category_id?: string; currency_id?: string };
// The line dialogs expect a status, so they get "open".
type LineForDialog = LineValues & { _key: string; status: 'Em aberto' };

const lines = defineModel<SplitLine[]>('lines', { required: true });

const props = defineProps<{
  kind: 'expense' | 'income';
  /** Account, category and currency for the first line, usually the form's own. */
  defaults?: Defaults;
}>();

const emit = defineEmits<{ (e: 'load-error', status: number | string): void }>();

const { t } = useI18n();

const dialog = reactive<{ visible: boolean; mode: Mode; line: LineForDialog | null; defaults: Defaults | null }>({
  visible: false,
  mode: 'new',
  line: null,
  defaults: null,
});

const menu = ref();
const menuTarget = ref<SplitLine | null>(null);
const menuItems = computed<MenuItem[]>(() => {
  const line = menuTarget.value;
  if (!line) return [];
  return [
    { label: t('common.actions.edit'), icon: 'pi pi-pencil', command: () => openLine('edit', line) },
    { label: t('common.actions.clone'), icon: 'pi pi-clone', command: () => openLine('clone', line) },
    { separator: true },
    { label: t('common.actions.delete'), icon: 'pi pi-trash', class: 'fc-menu-danger', command: () => remove(line._key) },
  ];
});

function openLine(mode: Mode, line: SplitLine | null) {
  dialog.mode = mode;
  dialog.line = line ? { ...lineValues([line])[0], _key: line._key, status: 'Em aberto' } : null;
  dialog.defaults = mode === 'new' ? newLineDefaults() : null;
  dialog.visible = true;
}

// New lines start like the first one, or like the form when there are none.
function newLineDefaults(): Defaults {
  const first = lines.value[0];
  if (first) return { account_id: first.account_id, category_id: first.category_id, currency_id: first.currency_id };
  return {
    account_id: props.defaults?.account_id || undefined,
    category_id: props.defaults?.category_id || undefined,
    currency_id: props.defaults?.currency_id || undefined,
  };
}

function openMenu(e: MouseEvent, line: SplitLine) {
  menuTarget.value = line;
  menu.value?.toggle(e);
}

function onSubmit(
  line: LineValues & { _account?: Account; _category?: CategoryRef; _currency?: Currency },
  mode: Mode,
  originalKey: string | null,
) {
  dialog.visible = false;
  const editing = mode === 'edit' && !!originalKey;
  const row: SplitLine = {
    ...lineValues([line])[0],
    _account: line._account ?? null,
    _category: line._category ?? null,
    _currency: line._currency ?? null,
    _key: editing ? (originalKey as string) : newLineKey(),
  };
  const next = editing ? lines.value.map((l) => (l._key === originalKey ? row : l)) : [...lines.value, row];
  lines.value = next.sort(byDescription);
}

function remove(key: string) {
  lines.value = lines.value.filter((l) => l._key !== key);
}
</script>
