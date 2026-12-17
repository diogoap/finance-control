<template>
  <Dialog
    :visible="visible"
    :header="$t(`${prefix}.repeat.title`)"
    modal
    :style="{ width: 'min(36rem, 95vw)' }"
    :closable="false"
    @update:visible="handleClose"
  >
    <div v-if="loading" class="flex justify-center py-8">
      <ProgressSpinner style="width: 3rem; height: 3rem" />
    </div>

    <form
      v-else-if="source"
      class="flex flex-col gap-4"
      data-form-type="other"
      @submit.prevent="handleSubmit"
    >
      <div class="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5">
        <DateBadge :date="source.dueDate" />
        <div class="min-w-0 flex-1">
          <div class="flex items-baseline justify-between gap-3">
            <p class="m-0 truncate text-[15px] font-medium">{{ source.description }}</p>
            <MoneyAmount
              :value="source.amount"
              :currency="source._currencyCodes"
              class="shrink-0 text-[15px] font-semibold"
            />
          </div>
          <div class="mt-1 flex items-center justify-between gap-3">
            <div class="flex min-w-0 items-center gap-1.5 text-[13px] text-muted-color">
              <AccountIcons :accounts="accountsOf(source)" size="xs" />
              <span class="truncate">{{ source._categoryNames }}</span>
            </div>
            <StatusTag v-bind="entryStatus(t, kind, source)" class="shrink-0" />
          </div>
        </div>
      </div>

      <MonthlySchedule
        v-model:first-month="form.firstMonth"
        v-model:count="form.installments"
        v-model:day="form.day"
        :kind="kind"
        :count-label="$t('ui.repeat.fields.copies')"
        :errors="submitted ? errors : undefined"
      />

      <div class="border-t border-line" />

      <div class="flex flex-col gap-1">
        <label for="repeatDescription" class="text-sm font-medium">{{ $t('common.fields.description') }}</label>
        <InputText
          id="repeatDescription"
          v-model="form.description"
          maxlength="100"
          autocomplete="off"
          :invalid="submitted && !!errors.description"
        />
        <small v-if="submitted && errors.description" class="text-negative">{{ errors.description }}</small>
      </div>

      <div class="flex items-center gap-2">
        <Checkbox v-model="form.descriptionInstallmentNumber" inputId="repeatDescInstallment" binary />
        <label for="repeatDescInstallment" class="text-sm">
          {{ $t(`${prefix}.generator.installmentInDescription`) }}
        </label>
      </div>

      <div v-if="!hasDetail" class="grid grid-cols-12 gap-3">
        <div class="col-span-12 sm:col-span-6 flex flex-col gap-1">
          <label for="repeatAccount" class="text-sm font-medium">{{ $t('common.fields.account') }}</label>
          <AccountSelect
            id="repeatAccount"
            v-model="form.account_id"
            :accounts="accounts"
            :invalid="submitted && !!errors.account_id"
            :placeholder="$t('common.placeholders.select')"
          />
          <small v-if="submitted && errors.account_id" class="text-negative">{{ errors.account_id }}</small>
        </div>
        <div class="col-span-12 sm:col-span-6 flex flex-col gap-1">
          <label for="repeatCategory" class="text-sm font-medium">{{ $t('common.fields.category') }}</label>
          <Select
            id="repeatCategory"
            v-model="form.category_id"
            :options="categories"
            option-label="name"
            option-value="_id"
            :invalid="submitted && !!errors.category_id"
            :placeholder="$t('common.placeholders.select')"
          />
          <small v-if="submitted && errors.category_id" class="text-negative">{{ errors.category_id }}</small>
        </div>
      </div>

      <div class="grid grid-cols-12 gap-3">
        <div class="col-span-12 sm:col-span-6 flex flex-col gap-1">
          <label for="repeatAmount" class="text-sm font-medium">{{ $t('common.fields.amount') }}</label>
          <InputNumber
            input-id="repeatAmount"
            fluid
            v-model="form.amount"
            :min-fraction-digits="2"
            :max-fraction-digits="2"
            :disabled="hasDetail"
            :invalid="submitted && !!errors.amount"
            :locale="numberLocale"
            input-class="text-right"
          />
          <small v-if="submitted && errors.amount" class="text-negative">{{ errors.amount }}</small>
          <small v-if="hasDetail" class="text-muted-color">
            {{ $t('ui.repeat.splitHint', { count: source.detail.length }) }}
          </small>
        </div>
        <div class="col-span-12 sm:col-span-6 flex flex-col gap-1">
          <label id="repeatStatusLabel" class="text-sm font-medium">{{ $t('common.fields.status') }}</label>
          <SelectButton
            v-model="form.status"
            :options="statusOptions"
            option-label="label"
            option-value="value"
            :allow-empty="false"
            class="fc-segmented w-full"
            aria-labelledby="repeatStatusLabel"
          />
        </div>
      </div>

      <div v-if="kind === 'expense'" class="flex items-center gap-2">
        <Checkbox v-model="form.scheduledPayment" inputId="repeatScheduledPayment" binary />
        <label for="repeatScheduledPayment" class="text-sm">{{ $t('expenses.directDebit') }}</label>
      </div>
    </form>

    <template #footer>
      <Button :label="$t('common.actions.cancel')" severity="secondary" text @click="handleClose" />
      <Button
        :label="$t('common.actions.generate')"
        icon="pi pi-calendar-plus"
        :disabled="submitting || loading"
        @click="handleSubmit"
      />
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import InputNumber from 'primevue/inputnumber';
import Select from 'primevue/select';
import SelectButton from 'primevue/selectbutton';
import Button from 'primevue/button';
import Checkbox from 'primevue/checkbox';
import ProgressSpinner from 'primevue/progressspinner';
import { useI18n } from 'vue-i18n';
import AccountIcons from './ui/AccountIcons.vue';
import AccountSelect from './ui/AccountSelect.vue';
import DateBadge from './ui/DateBadge.vue';
import MoneyAmount from './ui/MoneyAmount.vue';
import StatusTag from './ui/StatusTag.vue';
import MonthlySchedule from './MonthlySchedule.vue';
import api from '../lib/api';
import { useReferenceData, type Account, type CategoryRef } from '../composables/useReferenceData';
import { accountsOf, type AccountLook } from '../lib/accountIcons';
import { defaultMonthlySchedule, fromApiDate, toApiDate } from '../lib/dateUtils';
import { entryStatus } from '../lib/statusTags';
import { intlLocale } from '../i18n';

// Monthly copies of an existing expense or income, with a few fields changed.
// Entries split into lines keep each line's account, category and amount.

type Kind = 'expense' | 'income';
type RepeatStatus = 'Em aberto' | 'Pago' | 'Recebido';

export interface RepeatSource {
  _id: string;
  description: string;
  dueDate: string;
  amount: number;
  status: string;
  scheduledPayment?: boolean;
  account_id?: string | null;
  category_id?: string | null;
  _account?: AccountLook | null;
  _categoryNames?: string;
  _currencyCodes?: string;
  detail: { _account?: AccountLook | null }[];
}

const props = defineProps<{
  visible: boolean;
  kind: Kind;
  source: RepeatSource | null;
}>();

const emit = defineEmits<{
  (e: 'submit'): void;
  (e: 'close'): void;
  (e: 'load-error', status: number | string): void;
  (e: 'save-error', status: number | string): void;
}>();

const { t } = useI18n();
const { loadAccounts, loadCategories } = useReferenceData();

const numberLocale = computed(() => intlLocale());
const prefix = computed(() => (props.kind === 'expense' ? 'expenses' : 'incomes'));

const statusOptions = computed<{ value: RepeatStatus; label: string }[]>(() => [
  { value: 'Em aberto', label: t('ui.status.open') },
  props.kind === 'expense'
    ? { value: 'Pago', label: t('ui.status.paid') }
    : { value: 'Recebido', label: t('ui.status.received') },
]);

const loading = ref(false);
const submitting = ref(false);
const submitted = ref(false);
const accounts = ref<Account[]>([]);
const categories = ref<CategoryRef[]>([]);

const form = reactive<{
  firstMonth: Date | null;
  installments: number | null;
  day: number | null;
  description: string;
  descriptionInstallmentNumber: boolean;
  amount: number | null;
  account_id: string;
  category_id: string;
  status: RepeatStatus;
  scheduledPayment: boolean;
}>({
  firstMonth: null,
  installments: null,
  day: null,
  description: '',
  descriptionInstallmentNumber: false,
  amount: null,
  account_id: '',
  category_id: '',
  status: 'Em aberto',
  scheduledPayment: false,
});

const hasDetail = computed(() => (props.source?.detail.length ?? 0) > 0);

const errors = computed<Record<string, string>>(() => {
  const out: Record<string, string> = {};
  if (!form.firstMonth) out.firstMonth = t('common.errors.requiredField', { field: t('ui.schedule.fields.firstMonth') });
  if (!form.installments || form.installments < 1)
    out.count = t('common.errors.requiredField', { field: t('ui.repeat.fields.copies') });
  if (!form.day || form.day < 1 || form.day > 31)
    out.day = t('common.errors.requiredField', { field: t('ui.schedule.fields.day') });
  const desc = form.description?.trim() ?? '';
  if (!desc) out.description = t('common.errors.requiredField', { field: t('common.fields.description') });
  else if (desc.length < 3)
    out.description = t('common.errors.minLength', { field: t('common.fields.description'), min: 3 });
  else if (desc.length > 100)
    out.description = t('common.errors.maxLength', { field: t('common.fields.description'), max: 100 });
  if (!hasDetail.value) {
    if (!form.amount || form.amount <= 0) out.amount = t('common.errors.requiredField', { field: t('common.fields.amount') });
    if (!form.account_id) out.account_id = t('common.errors.requiredField', { field: t('common.fields.account') });
    if (!form.category_id) out.category_id = t('common.errors.requiredField', { field: t('common.fields.category') });
  }
  return out;
});

watch(
  () => [props.visible, props.source] as const,
  async ([visible, source]) => {
    if (!visible || !source) return;
    submitted.value = false;
    loading.value = true;
    try {
      const [acc, cat] = await Promise.all([
        loadAccounts(),
        loadCategories(props.kind === 'expense' ? 'Despesa' : 'Receita'),
      ]);
      accounts.value = acc;
      categories.value = cat;

      const due = fromApiDate(source.dueDate);
      const schedule = defaultMonthlySchedule(due);
      form.firstMonth = schedule.firstMonth;
      form.installments = schedule.count;
      form.day = due.getDate();
      form.description = source.description ?? '';
      form.descriptionInstallmentNumber = false;
      form.amount = source.amount;
      form.account_id = source.account_id ?? '';
      form.category_id = source.category_id ?? '';
      form.status = 'Em aberto';
      form.scheduledPayment = !!source.scheduledPayment;
    } catch (err) {
      emit('load-error', extractStatus(err));
      emit('close');
    } finally {
      loading.value = false;
    }
  },
  { immediate: true },
);

async function handleSubmit() {
  if (!props.source) return;
  if (Object.keys(errors.value).length > 0) {
    submitted.value = true;
    return;
  }
  submitting.value = true;
  try {
    const first = form.firstMonth as Date;
    const payload: Record<string, unknown> = {
      initialDate: toApiDate(new Date(first.getFullYear(), first.getMonth(), 1)),
      installments: form.installments,
      dueDateTypeDay: form.day,
      description: form.description.trim(),
      descriptionInstallmentNumber: form.descriptionInstallmentNumber,
      status: form.status,
    };
    if (!hasDetail.value) {
      payload.amount = form.amount;
      payload.account_id = form.account_id;
      payload.category_id = form.category_id;
    }
    if (props.kind === 'expense') {
      payload.scheduledPayment = form.scheduledPayment;
    }
    const resource = props.kind === 'expense' ? 'expenses' : 'incomes';
    await api.post(`/generator/${resource}/${props.source._id}`, payload);
    emit('submit');
  } catch (err) {
    emit('save-error', extractStatus(err));
  } finally {
    submitting.value = false;
  }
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
