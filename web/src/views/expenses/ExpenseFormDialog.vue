<template>
  <Dialog
    :visible="visible"
    :header="title"
    modal
    :style="{ width: 'min(56rem, 95vw)' }"
    :closable="false"
    @update:visible="handleClose"
  >
    <div v-if="loading" class="flex justify-center py-8">
      <ProgressSpinner style="width: 3rem; height: 3rem" />
    </div>

    <form
      v-else
      class="flex flex-col gap-4"
      data-form-type="other"
      @submit.prevent="handleSubmit"
    >
      <div class="grid grid-cols-12 gap-3">
        <div class="col-span-12 sm:col-span-8 flex flex-col gap-1">
          <label for="expenseDescription" class="text-sm font-medium">{{ $t('common.fields.description') }}</label>
          <InputText
            id="expenseDescription"
            v-model="form.description"
            :invalid="submitted && !!errors.description"
            autofocus
            autocomplete="off"
            maxlength="100"
          />
          <small v-if="submitted && errors.description" class="text-negative">{{
            errors.description
          }}</small>
        </div>
        <div class="col-span-12 sm:col-span-4 flex items-end">
          <div class="flex items-center gap-2 mb-1.5">
            <Checkbox
              v-model="form.scheduledPayment"
              inputId="expenseScheduledPayment"
              binary
            />
            <label for="expenseScheduledPayment" class="text-sm">{{ $t('expenses.directDebit') }}</label>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-12 gap-3">
        <div class="col-span-12 sm:col-span-4 flex flex-col gap-1">
          <label for="expenseDueDate" class="text-sm font-medium">{{ $t('common.fields.dueDate') }}</label>
          <DatePicker
            id="expenseDueDate"
            v-model="form.dueDate"
            date-format="dd/mm/yy"
            show-icon
            :invalid="submitted && !!errors.dueDate"
          />
          <small v-if="submitted && errors.dueDate" class="text-negative">{{
            errors.dueDate
          }}</small>
        </div>
        <div v-if="!hasDetail" class="col-span-4 sm:col-span-3 flex flex-col gap-1">
          <label for="expenseCurrency" class="text-sm font-medium">{{ $t('common.fields.currency') }}</label>
          <Select
            id="expenseCurrency"
            v-model="form.currency_id"
            :options="currencies"
            option-label="currencyCode"
            option-value="_id"
            :invalid="submitted && !!errors.currency_id"
            :placeholder="$t('common.fields.currency')"
          />
          <small v-if="submitted && errors.currency_id" class="text-negative">{{
            errors.currency_id
          }}</small>
        </div>
        <div
          :class="[
            hasDetail
              ? 'col-span-12 min-[480px]:col-span-6 sm:col-span-4'
              : 'col-span-8 sm:col-span-5',
            'flex flex-col gap-1',
          ]"
        >
          <label for="expenseAmount" class="text-sm font-medium">{{ $t('common.fields.amount') }}</label>
          <InputNumber
            id="expenseAmount"
            v-model="form.amount"
            :min-fraction-digits="2"
            :max-fraction-digits="2"
            :disabled="hasDetail"
            :invalid="submitted && !!errors.amount"
            :locale="numberLocale"
            input-class="text-right"
          />
          <small v-if="submitted && errors.amount" class="text-negative">{{ errors.amount }}</small>
        </div>
        <div v-if="hasDetail" class="col-span-12 min-[480px]:col-span-6 sm:col-span-4 flex flex-col gap-1">
          <label for="expenseAmountPaid" class="text-sm font-medium">{{ $t('common.fields.paidAmount') }}</label>
          <InputNumber
            id="expenseAmountPaid"
            v-model="form.amountPaid"
            :min-fraction-digits="2"
            :max-fraction-digits="2"
            disabled
            :locale="numberLocale"
            input-class="text-right"
          />
        </div>
      </div>

      <div v-if="!hasDetail" class="grid grid-cols-12 gap-3">
        <div class="col-span-12 sm:col-span-6 flex flex-col gap-1">
          <label for="expenseAccount" class="text-sm font-medium">{{ $t('common.fields.account') }}</label>
          <AccountSelect
            id="expenseAccount"
            v-model="form.account_id"
            :accounts="accounts"
            :invalid="submitted && !!errors.account_id"
            :placeholder="$t('common.placeholders.select')"
          />
          <small v-if="submitted && errors.account_id" class="text-negative">{{
            errors.account_id
          }}</small>
        </div>
        <div class="col-span-12 sm:col-span-6 flex flex-col gap-1">
          <label for="expenseCategory" class="text-sm font-medium">{{ $t('common.fields.category') }}</label>
          <Select
            id="expenseCategory"
            v-model="form.category_id"
            :options="categories"
            option-label="name"
            option-value="_id"
            :invalid="submitted && !!errors.category_id"
            :placeholder="$t('common.placeholders.select')"
          />
          <small v-if="submitted && errors.category_id" class="text-negative">{{
            errors.category_id
          }}</small>
        </div>
      </div>

      <div v-if="!hasDetail" class="grid grid-cols-12 gap-3">
        <div class="col-span-12 sm:col-span-6 flex flex-col gap-1">
          <label for="expenseStatus" class="text-sm font-medium">{{ $t('common.fields.status') }}</label>
          <Select
            id="expenseStatus"
            v-model="form.status"
            :options="expenseStatusOptions"
            option-label="label"
            option-value="value"
            :invalid="submitted && !!errors.status"
            :placeholder="$t('common.placeholders.select')"
            @change="onChangeStatus"
          />
          <small v-if="submitted && errors.status" class="text-negative">{{ errors.status }}</small>
        </div>
        <div class="col-span-12 sm:col-span-6 flex flex-col gap-1">
          <label for="expenseAmountPaid" class="text-sm font-medium">{{ $t('common.fields.paidAmount') }}</label>
          <InputNumber
            id="expenseAmountPaid"
            v-model="form.amountPaid"
            :min-fraction-digits="2"
            :max-fraction-digits="2"
            :disabled="hasDetail"
            :invalid="submitted && !!errors.amountPaid"
            :locale="numberLocale"
            input-class="text-right"
          />
          <small v-if="submitted && errors.amountPaid" class="text-negative">{{
            errors.amountPaid
          }}</small>
        </div>
      </div>

      <div class="flex flex-col gap-1">
        <label for="expenseNotes" class="text-sm font-medium">{{ $t('common.fields.notes') }}</label>
        <Textarea id="expenseNotes" v-model="form.notes" rows="2" autocomplete="off" />
      </div>

      <section class="flex flex-col gap-2">
        <div class="flex items-center justify-between gap-3">
          <h3 class="m-0 text-sm font-semibold">{{ $t('ui.dialog.lines') }}</h3>
          <Button icon="pi pi-plus" :label="$t('ui.dialog.addLine')" size="small" text @click="openDetail('new', null)" />
        </div>
        <div class="overflow-hidden rounded-xl border border-line">
          <DataTable
            v-model:context-menu-selection="rowMenuTarget"
            :value="form.detail"
            data-key="_key"
            context-menu
            class="p-datatable-sm"
            @row-contextmenu="onRowContext"
            @row-dblclick="(e) => openDetail('edit', e.data)"
          >
            <Column field="description" :header="$t('common.fields.description')">
              <template #body="{ data }">
                <span class="block font-medium">{{ data.description }}</span>
                <!-- Phones have no Account or Status column, so they go under the description -->
                <span class="mt-1 flex items-center gap-1.5 sm:hidden">
                  <AccountIcon v-if="data._account" :account="data._account" size="xs" />
                  <StatusTag
                    :tone="data.status === 'Pago' ? 'positive' : 'neutral'"
                    :label="data.status === 'Pago' ? $t('ui.status.paid') : $t('ui.status.open')"
                  />
                </span>
              </template>
              <template #footer>
                <span class="whitespace-nowrap font-medium text-muted-color">{{ $t('common.records', { count: form.detail.length }) }}</span>
              </template>
            </Column>
            <Column
              :header="$t('common.fields.account')"
              style="width: 5rem"
              class="max-sm:hidden"
              header-class="max-sm:hidden"
              footer-class="max-sm:hidden"
            >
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
            <Column
              :header="$t('common.fields.status')"
              style="width: 7rem"
              class="max-sm:hidden"
              header-class="max-sm:hidden"
              footer-class="max-sm:hidden"
            >
              <template #body="{ data }">
                <StatusTag
                  :tone="data.status === 'Pago' ? 'positive' : 'neutral'"
                  :label="data.status === 'Pago' ? $t('ui.status.paid') : $t('ui.status.open')"
                />
              </template>
            </Column>
            <Column :header="$t('common.fields.amount')" style="width: 8rem" header-class="header-end">
              <template #body="{ data }">
                <MoneyAmount :value="data.amount" :currency="data._currency?.currencyCode" class="block text-right font-semibold" />
              </template>
              <template #footer>
                <MoneyAmount :value="detailTotal" class="block text-right" />
              </template>
            </Column>
            <Column style="width: 7.5rem">
              <template #body="{ data }">
                <RowActions :actions="detailActions(data)" @more="(e) => openRowMenu(e, data)" />
              </template>
            </Column>
            <template #empty>
              <div class="py-6 text-center text-sm text-muted-color">{{ $t('expenses.form.detailTable.empty') }}</div>
            </template>
          </DataTable>
        </div>
      </section>
    </form>

    <template #footer>
      <Button :label="$t('common.actions.cancel')" severity="secondary" text @click="handleClose" />
      <Button :label="$t('ui.actions.save')" :disabled="loading" @click="handleSubmit" />
    </template>
  </Dialog>

  <Menu ref="rowMenu" :model="rowMenuItems" :popup="true" append-to="body" />
  <ContextMenu v-if="!isMobile" ref="ctxMenu" :model="rowMenuItems" append-to="body" />

  <ExpenseDetailFormDialog
    :visible="detailDialog.visible"
    :mode="detailDialog.mode"
    :detail="detailDialog.detail"
    :defaults="detailDialog.defaults"
    @submit="onDetailSubmit"
    @close="closeDetailDialog"
    @load-error="onDetailLoadError"
  />
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import InputNumber from 'primevue/inputnumber';
import Select from 'primevue/select';
import Button from 'primevue/button';
import Textarea from 'primevue/textarea';
import Checkbox from 'primevue/checkbox';
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';
import DatePicker from 'primevue/datepicker';
import ProgressSpinner from 'primevue/progressspinner';
import Menu from 'primevue/menu';
import ContextMenu from 'primevue/contextmenu';
import AccountIcon from '../../components/ui/AccountIcon.vue';
import AccountSelect from '../../components/ui/AccountSelect.vue';
import StatusTag from '../../components/ui/StatusTag.vue';
import MoneyAmount from '../../components/ui/MoneyAmount.vue';
import RowActions, { type RowAction } from '../../components/ui/RowActions.vue';
import type { MenuItem } from 'primevue/menuitem';
import { useConfirm } from 'primevue/useconfirm';
import { useI18n } from 'vue-i18n';
import {
  useExpenses,
  compareDetails,
  type Expense,
  type ExpenseDetail,
  type ExpenseFormPayload,
  type ExpenseStatus,
} from '../../composables/useExpenses';
import {
  useReferenceData,
  type Account,
  type CategoryRef,
  type Currency,
} from '../../composables/useReferenceData';
import { useIsMobile } from '../../composables/useIsMobile';
import { formatCurrency, formatNumber, fromApiDate, toApiDate } from '../../lib/dateUtils';
import { intlLocale } from '../../i18n';
import ExpenseDetailFormDialog from './ExpenseDetailFormDialog.vue';

type Mode = 'new' | 'edit' | 'clone';

const props = defineProps<{
  visible: boolean;
  mode: Mode;
  expenseId: string | null;
}>();

const emit = defineEmits<{
  (e: 'submit', value: ExpenseFormPayload, mode: Mode): void;
  (e: 'close'): void;
  (e: 'load-error', status: number | string): void;
}>();

const { t } = useI18n();

const expenseStatusOptions = computed<{ label: string; value: ExpenseStatus }[]>(() => [
  { label: t('enums.expenseStatus.Em aberto'), value: 'Em aberto' },
  { label: t('enums.expenseStatus.Pago'), value: 'Pago' },
]);

const numberLocale = computed(() => intlLocale());

const { getById } = useExpenses();
const { loadCurrencies, loadAccounts, loadCategories, getDefaultCurrencyId } = useReferenceData();
const { isMobile } = useIsMobile();
const confirm = useConfirm();

const loading = ref(false);
const submitted = ref(false);
const currencies = ref<Currency[]>([]);
const accounts = ref<Account[]>([]);
const categories = ref<CategoryRef[]>([]);
const loaded = ref<Expense | null>(null);

const form = reactive<{
  _id?: string;
  description: string;
  dueDate: Date | null;
  scheduledPayment: boolean;
  amount: number | null;
  amountPaid: number | null;
  currency_id: string;
  account_id: string;
  category_id: string;
  status: ExpenseStatus;
  notes: string;
  detail: ExpenseDetail[];
}>({
  _id: undefined,
  description: '',
  dueDate: null,
  scheduledPayment: false,
  amount: null,
  amountPaid: null,
  currency_id: '',
  account_id: '',
  category_id: '',
  status: 'Em aberto',
  notes: '',
  detail: [],
});


type DetailDefaults = { account_id?: string; category_id?: string; currency_id?: string };

const detailDialog = reactive<{
  visible: boolean;
  mode: Mode;
  detail: ExpenseDetail | null;
  defaults: DetailDefaults | null;
}>({
  visible: false,
  mode: 'new',
  detail: null,
  defaults: null,
});

const rowMenu = ref();
const ctxMenu = ref();
const rowMenuTarget = ref<ExpenseDetail | null>(null);
const rowMenuItems = computed<MenuItem[]>(() => {
  const row = rowMenuTarget.value;
  if (!row) return [];
  return [
    { label: t('common.actions.edit'), icon: 'pi pi-pencil', command: () => openDetail('edit', row) },
    {
      label: t('common.actions.pay'),
      icon: 'pi pi-check-circle',
      visible: row.status === 'Em aberto',
      command: () => payDetailFor(row._key ?? null),
    },
    {
      label: t('common.actions.undoPayment'),
      icon: 'pi pi-undo',
      visible: row.status === 'Pago',
      command: () => unpayDetailFor(row._key ?? null),
    },
    { label: t('common.actions.clone'), icon: 'pi pi-clone', command: () => openDetail('clone', row) },
    { separator: true },
    {
      label: t('common.actions.delete'),
      icon: 'pi pi-trash',
      class: 'fc-menu-danger',
      command: () => confirmDeleteDetailFor(row._key ?? null),
    },
  ];
});

function detailActions(row: ExpenseDetail): RowAction[] {
  return [
    {
      icon: 'pi pi-check-circle',
      label: t('common.actions.pay'),
      visible: row.status === 'Em aberto',
      run: () => payDetailFor(row._key ?? null),
    },
    {
      icon: 'pi pi-undo',
      label: t('common.actions.undoPayment'),
      visible: row.status === 'Pago',
      run: () => unpayDetailFor(row._key ?? null),
    },
    { icon: 'pi pi-pencil', label: t('common.actions.edit'), run: () => openDetail('edit', row) },
  ];
}

const hasDetail = computed(() => form.detail.length > 0);

const detailTotal = computed(() =>
  form.detail.reduce((acc, d) => acc + (d.amount ?? 0), 0),
);

const title = computed(() => {
  if (props.mode === 'new') return t('expenses.form.addTitle');
  if (props.mode === 'clone') return t('expenses.form.cloneTitle');
  return t('expenses.form.editTitle');
});

const errors = computed<Record<string, string>>(() => {
  const out: Record<string, string> = {};
  const desc = form.description?.trim() ?? '';
  if (!desc) out.description = t('common.errors.requiredField', { field: t('common.fields.description') });
  else if (desc.length < 3)
    out.description = t('common.errors.minLength', { field: t('common.fields.description'), min: 3 });
  else if (desc.length > 100)
    out.description = t('common.errors.maxLength', { field: t('common.fields.description'), max: 100 });
  if (!form.dueDate) out.dueDate = t('common.errors.requiredField', { field: t('common.fields.dueDate') });
  if (!form.status) out.status = t('common.errors.requiredField', { field: t('common.fields.status') });
  if (!hasDetail.value) {
    if (!form.currency_id) out.currency_id = t('common.errors.requiredField', { field: t('common.fields.currency') });
    if (!form.amount || form.amount <= 0) out.amount = t('common.errors.requiredField', { field: t('common.fields.amount') });
    if (!form.account_id) out.account_id = t('common.errors.requiredField', { field: t('common.fields.account') });
    if (!form.category_id) out.category_id = t('common.errors.requiredField', { field: t('common.fields.category') });
    if (form.status === 'Pago' && (!form.amountPaid || form.amountPaid <= 0)) {
      out.amountPaid = t('common.errors.requiredField', { field: t('common.fields.paidAmount') });
    }
  }
  return out;
});

watch(
  () => [props.visible, props.mode, props.expenseId] as const,
  async ([visible, mode, id]) => {
    if (!visible) return;
    submitted.value = false;
    loading.value = true;
    try {
      const [cur, acc, cat] = await Promise.all([
        loadCurrencies(),
        loadAccounts(),
        loadCategories('Despesa'),
      ]);
      currencies.value = cur;
      accounts.value = acc;
      categories.value = cat;

      if (mode === 'new') {
        loaded.value = null;
        form._id = undefined;
        form.description = '';
        form.dueDate = new Date();
        form.scheduledPayment = false;
        form.amount = null;
        form.amountPaid = 0;
        form.currency_id = getDefaultCurrencyId(cur);
        form.account_id = '';
        form.category_id = '';
        form.status = 'Em aberto';
        form.notes = '';
        form.detail = [];
      } else if (id) {
        const expense = await getById(id);
        loaded.value = expense;
        form._id = mode === 'clone' ? undefined : expense._id;
        form.description = expense.description ?? '';
        const due = fromApiDate(expense.dueDate);
        if (mode === 'clone') {
          form._id = undefined;
          due.setMonth(due.getMonth() + 1);
        }
        form.dueDate = due;
        form.scheduledPayment = !!expense.scheduledPayment;
        form.amount = expense.amount;
        form.amountPaid = expense.amountPaid ?? 0;
        form.currency_id = expense.currency_id ?? '';
        form.account_id = expense.account_id ?? '';
        form.category_id = expense.category_id ?? '';
        form.status = expense.status;
        form.notes = expense.notes ?? '';
        form.detail = (expense.detail ?? []).map((d, idx) => ({
          ...d,
          _currency: d._currency ?? cur.find((c) => c._id === d.currency_id),
          _key: `loaded-${idx}-${d._id ?? Math.random().toString(36).slice(2)}`,
        }));
        recomputeTotals();
      }
    } catch (err) {
      emit('load-error', extractStatus(err));
      emit('close');
    } finally {
      loading.value = false;
    }
  },
  { immediate: true },
);

function onChangeStatus() {
  if (form.status === 'Pago' && (!form.amountPaid || form.amountPaid === 0)) {
    form.amountPaid = form.amount ?? 0;
  }
}

function recomputeTotals() {
  if (form.detail.length === 0) return;
  form.account_id = '';
  form.category_id = '';
  form.currency_id = '';
  let amount = 0;
  let paid = 0;
  form.detail.forEach((d) => {
    amount += d.amount ?? 0;
    if (d.status === 'Pago') paid += d.amount ?? 0;
  });
  form.amount = amount;
  form.amountPaid = paid;
  form.status = amount === paid ? 'Pago' : 'Em aberto';
}

function openDetail(mode: Mode, detail: ExpenseDetail | null) {
  detailDialog.mode = mode;
  detailDialog.detail = detail;
  detailDialog.defaults = mode === 'new' ? computeDetailDefaults() : null;
  detailDialog.visible = true;
}

function computeDetailDefaults(): DetailDefaults {
  const first = form.detail[0];
  if (first) {
    return {
      account_id: first.account_id,
      category_id: first.category_id,
      currency_id: first.currency_id,
    };
  }
  return {
    account_id: form.account_id || undefined,
    category_id: form.category_id || undefined,
    currency_id: form.currency_id || undefined,
  };
}

function openRowMenu(e: MouseEvent, row: ExpenseDetail) {
  rowMenuTarget.value = row;
  rowMenu.value?.toggle(e);
}

function onRowContext(e: { originalEvent: Event; data: ExpenseDetail }) {
  rowMenuTarget.value = e.data;
  ctxMenu.value?.show(e.originalEvent);
}

function closeDetailDialog() {
  detailDialog.visible = false;
}

function onDetailSubmit(detail: ExpenseDetail, mode: Mode, originalKey: string | null) {
  closeDetailDialog();
  const newKey = `det-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const withKey: ExpenseDetail = { ...detail, _key: newKey };
  if (mode === 'new' || mode === 'clone') {
    form.detail.push(withKey);
  } else if (originalKey) {
    const idx = form.detail.findIndex((d) => d._key === originalKey);
    if (idx >= 0) {
      form.detail[idx] = { ...withKey, _key: originalKey };
    }
  }
  form.detail.sort(compareDetails);
  recomputeTotals();
}

function onDetailLoadError(status: number | string) {
  emit('load-error', status);
}

function confirmDeleteDetailFor(key: string | null) {
  if (!key) return;
  confirm.require({
    message: t('expenses.form.detailConfirm.deleteMessage'),
    header: t('expenses.form.detailConfirm.deleteHeader'),
    rejectProps: { label: t('common.actions.cancel'), severity: 'secondary', text: true },
    icon: 'pi pi-trash',
    acceptProps: { label: t('common.actions.delete'), severity: 'danger' },
    accept: () => {
      const idx = form.detail.findIndex((d) => d._key === key);
      if (idx >= 0) form.detail.splice(idx, 1);
      recomputeTotals();
    },
  });
}

function payDetailFor(key: string | null) {
  setDetailStatus(key, 'Pago');
}

function unpayDetailFor(key: string | null) {
  setDetailStatus(key, 'Em aberto');
}

function setDetailStatus(key: string | null, status: ExpenseStatus) {
  if (!key) return;
  const idx = form.detail.findIndex((d) => d._key === key);
  if (idx >= 0) {
    form.detail[idx] = { ...form.detail[idx], status };
  }
  recomputeTotals();
}

function handleSubmit() {
  if (Object.keys(errors.value).length > 0) {
    submitted.value = true;
    return;
  }
  recomputeTotals();
  const due = form.dueDate as Date;
  const dueIso = toApiDate(due);

  const detailPayload = form.detail.map((d) => ({
    _id: d._id,
    description: d.description,
    amount: d.amount,
    account_id: d.account_id,
    category_id: d.category_id,
    currency_id: d.currency_id,
    status: d.status,
  }));

  let payload: ExpenseFormPayload;
  if (props.mode === 'edit' && loaded.value) {
    payload = {
      ...loaded.value,
      _id: loaded.value._id,
      description: form.description.trim(),
      dueDate: dueIso,
      scheduledPayment: form.scheduledPayment,
      amount: form.amount as number,
      amountPaid: form.amountPaid ?? 0,
      currency_id: form.currency_id || undefined,
      account_id: form.account_id || undefined,
      category_id: form.category_id || undefined,
      status: form.status,
      notes: form.notes ?? '',
      detail: detailPayload,
    };
  } else {
    payload = {
      description: form.description.trim(),
      dueDate: dueIso,
      scheduledPayment: form.scheduledPayment,
      amount: form.amount as number,
      amountPaid: form.amountPaid ?? 0,
      currency_id: form.currency_id || undefined,
      account_id: form.account_id || undefined,
      category_id: form.category_id || undefined,
      status: form.status,
      notes: form.notes ?? '',
      detail: detailPayload,
    };
  }

  // omit empty optional ids so the server schema's anyOf can match the detail branch
  if (form.detail.length > 0) {
    payload.account_id = undefined;
    payload.category_id = undefined;
    payload.currency_id = undefined;
  }

  emit('submit', payload, props.mode);
}

function handleClose() {
  emit('close');
}

function extractStatus(err: unknown): number | string {
  if (err && typeof err === 'object' && 'response' in err) {
    const r = (err as { response?: { status?: number } }).response;
    return r?.status ?? 'erro';
  }
  return 'erro';
}
</script>
