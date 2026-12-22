<template>
  <Dialog
    :visible="visible"
    :header="$t(`${prefix}.generator.title`)"
    modal
    :style="{ width: 'min(40rem, 95vw)' }"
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
      <MonthlySchedule
        v-model:first-month="form.firstMonth"
        v-model:count="form.installments"
        v-model:day="form.day"
        :kind="kind"
        :count-label="$t(`${prefix}.generator.fields.installments`)"
        :errors="submitted ? errors : undefined"
      />

      <div class="border-t border-line" />

      <div class="flex flex-col gap-1">
        <label for="genDescription" class="text-sm font-medium">{{ $t('common.fields.description') }}</label>
        <InputText
          id="genDescription"
          v-model="form.description"
          maxlength="100"
          autocomplete="off"
          :invalid="submitted && !!errors.description"
        />
        <small v-if="submitted && errors.description" class="text-negative">{{ errors.description }}</small>
      </div>

      <div class="flex items-center gap-2">
        <Checkbox v-model="form.descriptionInstallmentNumber" inputId="genDescInstallment" binary />
        <label for="genDescInstallment" class="text-sm">
          {{ $t(`${prefix}.generator.installmentInDescription`) }}
        </label>
      </div>

      <div v-if="!hasLines" class="grid grid-cols-12 gap-3">
        <div class="col-span-12 sm:col-span-6 flex flex-col gap-1">
          <label for="genAccount" class="text-sm font-medium">{{ $t('common.fields.account') }}</label>
          <AccountSelect
            id="genAccount"
            v-model="form.account_id"
            :accounts="accounts"
            :invalid="submitted && !!errors.account_id"
            :placeholder="$t('common.placeholders.select')"
          />
          <small v-if="submitted && errors.account_id" class="text-negative">{{ errors.account_id }}</small>
        </div>
        <div class="col-span-12 sm:col-span-6 flex flex-col gap-1">
          <label for="genCategory" class="text-sm font-medium">{{ $t('common.fields.category') }}</label>
          <Select
            id="genCategory"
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
          <label for="genAmount" class="text-sm font-medium">{{ $t('common.fields.amount') }}</label>
          <div class="flex gap-2">
            <Select
              v-if="!hasLines"
              v-model="form.currency_id"
              :options="currencies"
              option-label="currencyCode"
              option-value="_id"
              :invalid="submitted && !!errors.currency_id"
              :placeholder="$t('common.fields.currency')"
              :aria-label="$t('common.fields.currency')"
              class="w-28 shrink-0"
            />
            <InputNumber
              :model-value="hasLines ? linesTotal(form.detail) : form.amount"
              input-id="genAmount"
              fluid
              :min-fraction-digits="2"
              :max-fraction-digits="2"
              :disabled="hasLines"
              :invalid="submitted && !!errors.amount"
              :locale="numberLocale"
              input-class="text-right"
              class="min-w-0 flex-1"
              @update:model-value="(value: number | null) => (form.amount = value)"
            />
          </div>
          <small v-if="submitted && errors.currency_id" class="text-negative">{{ errors.currency_id }}</small>
          <small v-if="submitted && errors.amount" class="text-negative">{{ errors.amount }}</small>
        </div>
        <div class="col-span-12 sm:col-span-6 flex flex-col gap-1">
          <label id="genStatusLabel" class="text-sm font-medium">{{ $t('common.fields.status') }}</label>
          <SelectButton
            v-model="form.status"
            :options="statusOptions"
            option-label="label"
            option-value="value"
            :allow-empty="false"
            class="fc-segmented w-full"
            aria-labelledby="genStatusLabel"
          />
        </div>
      </div>

      <div v-if="kind === 'expense'" class="flex items-center gap-2">
        <Checkbox v-model="form.scheduledPayment" inputId="genScheduledPayment" binary />
        <label for="genScheduledPayment" class="text-sm">{{ $t('expenses.directDebit') }}</label>
      </div>

      <div class="flex flex-col gap-1">
        <label for="genNotes" class="text-sm font-medium">{{ $t('common.fields.notes') }}</label>
        <Textarea id="genNotes" v-model="form.notes" rows="1" autocomplete="off" />
      </div>

      <SplitLinesEditor
        v-model:lines="form.detail"
        :kind="kind"
        :defaults="{ account_id: form.account_id, category_id: form.category_id, currency_id: form.currency_id }"
        @load-error="(status) => emit('load-error', status)"
      />
    </form>

    <template #footer>
      <Button :label="$t('common.actions.cancel')" severity="secondary" text @click="handleClose" />
      <Button
        :label="$t('common.actions.create')"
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
import Textarea from 'primevue/textarea';
import ProgressSpinner from 'primevue/progressspinner';
import { useI18n } from 'vue-i18n';
import AccountSelect from './ui/AccountSelect.vue';
import MonthlySchedule from './MonthlySchedule.vue';
import SplitLinesEditor from './SplitLinesEditor.vue';
import api from '../lib/api';
import {
  useReferenceData,
  type Account,
  type CategoryRef,
  type Currency,
} from '../composables/useReferenceData';
import { defaultMonthlySchedule, toApiDate } from '../lib/dateUtils';
import { linesTotal, lineValues, type SplitLine } from '../lib/splitLines';
import { intlLocale } from '../i18n';

// Monthly expenses or incomes created from scratch, optionally split into lines.

type Kind = 'expense' | 'income';
type GeneratedStatus = 'Em aberto' | 'Pago' | 'Recebido';

const props = defineProps<{
  visible: boolean;
  kind: Kind;
}>();

const emit = defineEmits<{
  (e: 'submit'): void;
  (e: 'close'): void;
  (e: 'load-error', status: number | string): void;
  (e: 'save-error', status: number | string): void;
}>();

const { t } = useI18n();
const { loadCurrencies, loadAccounts, loadCategories, getDefaultCurrencyId } = useReferenceData();

const numberLocale = computed(() => intlLocale());
const prefix = computed(() => (props.kind === 'expense' ? 'expenses' : 'incomes'));

const statusOptions = computed<{ value: GeneratedStatus; label: string }[]>(() => [
  { value: 'Em aberto', label: t('ui.status.open') },
  props.kind === 'expense'
    ? { value: 'Pago', label: t('ui.status.paid') }
    : { value: 'Recebido', label: t('ui.status.received') },
]);

const loading = ref(false);
const submitting = ref(false);
const submitted = ref(false);
const currencies = ref<Currency[]>([]);
const accounts = ref<Account[]>([]);
const categories = ref<CategoryRef[]>([]);

const form = reactive<{
  firstMonth: Date | null;
  installments: number | null;
  day: number | null;
  description: string;
  descriptionInstallmentNumber: boolean;
  account_id: string;
  category_id: string;
  currency_id: string;
  amount: number | null;
  status: GeneratedStatus;
  scheduledPayment: boolean;
  notes: string;
  detail: SplitLine[];
}>({
  firstMonth: null,
  installments: null,
  day: null,
  description: '',
  descriptionInstallmentNumber: false,
  account_id: '',
  category_id: '',
  currency_id: '',
  amount: null,
  status: 'Em aberto',
  scheduledPayment: false,
  notes: '',
  detail: [],
});

const hasLines = computed(() => form.detail.length > 0);

const errors = computed<Record<string, string>>(() => {
  const out: Record<string, string> = {};
  if (!form.firstMonth) out.firstMonth = t('common.errors.requiredField', { field: t('ui.schedule.fields.firstMonth') });
  if (!form.installments || form.installments < 1)
    out.count = t('common.errors.requiredField', { field: t(`${prefix.value}.generator.fields.installments`) });
  if (!form.day || form.day < 1 || form.day > 31)
    out.day = t('common.errors.requiredField', { field: t('ui.schedule.fields.day') });
  const desc = form.description?.trim() ?? '';
  if (!desc) out.description = t('common.errors.requiredField', { field: t('common.fields.description') });
  else if (desc.length < 3)
    out.description = t('common.errors.minLength', { field: t('common.fields.description'), min: 3 });
  else if (desc.length > 100)
    out.description = t('common.errors.maxLength', { field: t('common.fields.description'), max: 100 });
  if (!hasLines.value) {
    if (!form.account_id) out.account_id = t('common.errors.requiredField', { field: t('common.fields.account') });
    if (!form.category_id) out.category_id = t('common.errors.requiredField', { field: t('common.fields.category') });
    if (!form.currency_id) out.currency_id = t('common.errors.requiredField', { field: t('common.fields.currency') });
    if (!form.amount || form.amount <= 0) out.amount = t('common.errors.requiredField', { field: t('common.fields.amount') });
  }
  return out;
});

watch(
  () => props.visible,
  async (visible) => {
    if (!visible) return;
    submitted.value = false;
    loading.value = true;
    try {
      const [cur, acc, cat] = await Promise.all([
        loadCurrencies(),
        loadAccounts(),
        loadCategories(props.kind === 'expense' ? 'Despesa' : 'Receita'),
      ]);
      currencies.value = cur;
      accounts.value = acc;
      categories.value = cat;

      const schedule = defaultMonthlySchedule(new Date());
      form.firstMonth = schedule.firstMonth;
      form.installments = schedule.count;
      form.day = 1;
      form.description = '';
      form.descriptionInstallmentNumber = false;
      form.account_id = '';
      form.category_id = '';
      form.currency_id = getDefaultCurrencyId(cur);
      form.amount = null;
      form.status = 'Em aberto';
      form.scheduledPayment = false;
      form.notes = '';
      form.detail = [];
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
  if (Object.keys(errors.value).length > 0) {
    submitted.value = true;
    return;
  }
  submitting.value = true;
  try {
    const first = form.firstMonth as Date;
    const payload: Record<string, unknown> = {
      type: props.kind === 'expense' ? 'Despesa' : 'Receita',
      initialDate: toApiDate(new Date(first.getFullYear(), first.getMonth(), 1)),
      installments: form.installments,
      dueDateType: 'DiaEspecifico',
      dueDateTypeDay: form.day,
      amount: hasLines.value ? linesTotal(form.detail) : form.amount,
      description: form.description.trim(),
      descriptionInstallmentNumber: form.descriptionInstallmentNumber,
      status: form.status,
      notes: form.notes ?? '',
    };
    if (hasLines.value) {
      payload.detail = lineValues(form.detail);
    } else {
      payload.currency_id = form.currency_id;
      payload.account_id = form.account_id;
      payload.category_id = form.category_id;
    }
    if (props.kind === 'expense') {
      payload.scheduledPayment = form.scheduledPayment;
    }
    await api.post('/generator', payload);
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
