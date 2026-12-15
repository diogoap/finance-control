<template>
  <Dialog
    :visible="visible"
    :header="$t('expenses.generator.title')"
    modal
    :style="{ width: 'min(46rem, 95vw)' }"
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
        <div class="col-span-12 sm:col-span-6 flex flex-col gap-1">
          <label for="genInitialDate" class="text-sm font-medium">{{ $t('expenses.generator.fields.startDate') }}</label>
          <DatePicker
            id="genInitialDate"
            v-model="form.initialDate"
            date-format="dd/mm/yy"
            show-icon
            :invalid="submitted && !!errors.initialDate"
          />
          <small v-if="submitted && errors.initialDate" class="text-negative">{{
            errors.initialDate
          }}</small>
        </div>
        <div class="col-span-12 sm:col-span-6 flex flex-col gap-1">
          <label for="genInstallments" class="text-sm font-medium">{{ $t('expenses.generator.fields.installments') }}</label>
          <InputNumber
            id="genInstallments"
            v-model="form.installments"
            :min="1"
            :max="999"
            :invalid="submitted && !!errors.installments"
            :use-grouping="false"
          />
          <small v-if="submitted && errors.installments" class="text-negative">{{
            errors.installments
          }}</small>
        </div>
      </div>

      <div class="grid grid-cols-12 gap-3">
        <div class="col-span-12 sm:col-span-6 flex flex-col gap-1">
          <label for="genDueDateType" class="text-sm font-medium">{{ $t('expenses.generator.fields.dueDateType') }}</label>
          <Select
            id="genDueDateType"
            v-model="form.dueDateType"
            :options="dueDateTypeOptions"
            option-label="label"
            option-value="value"
            :invalid="submitted && !!errors.dueDateType"
            :placeholder="$t('common.placeholders.select')"
          />
          <small v-if="submitted && errors.dueDateType" class="text-negative">{{
            errors.dueDateType
          }}</small>
        </div>
        <div
          v-if="form.dueDateType === 'DiaEspecifico'"
          class="col-span-12 sm:col-span-3 flex flex-col gap-1"
        >
          <label for="genDueDateTypeDay" class="text-sm font-medium">{{ $t('expenses.generator.fields.day') }}</label>
          <InputNumber
            id="genDueDateTypeDay"
            v-model="form.dueDateTypeDay"
            :min="1"
            :max="31"
            :invalid="submitted && !!errors.dueDateTypeDay"
            :use-grouping="false"
          />
          <small v-if="submitted && errors.dueDateTypeDay" class="text-negative">{{
            errors.dueDateTypeDay
          }}</small>
        </div>
      </div>

      <div class="grid grid-cols-12 gap-3">
        <div class="col-span-4 sm:col-span-3 flex flex-col gap-1">
          <label for="genCurrency" class="text-sm font-medium">{{ $t('common.fields.currency') }}</label>
          <Select
            id="genCurrency"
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
        <div class="col-span-8 sm:col-span-3 flex flex-col gap-1">
          <label for="genAmount" class="text-sm font-medium">{{ $t('common.fields.amount') }}</label>
          <InputNumber
            id="genAmount"
            v-model="form.amount"
            :min-fraction-digits="2"
            :max-fraction-digits="2"
            :invalid="submitted && !!errors.amount"
            :locale="numberLocale"
            input-class="text-right"
          />
          <small v-if="submitted && errors.amount" class="text-negative">{{
            errors.amount
          }}</small>
        </div>
      </div>

      <div class="flex flex-col gap-1">
        <label for="genDescription" class="text-sm font-medium">{{ $t('common.fields.description') }}</label>
        <InputText
          id="genDescription"
          v-model="form.description"
          maxlength="100"
          autocomplete="off"
          :invalid="submitted && !!errors.description"
        />
        <small v-if="submitted && errors.description" class="text-negative">{{
          errors.description
        }}</small>
      </div>

      <div class="flex items-center gap-2">
        <Checkbox
          v-model="form.descriptionInstallmentNumber"
          inputId="genDescInstallment"
          binary
        />
        <label for="genDescInstallment" class="text-sm">
          {{ $t('expenses.generator.installmentInDescription') }}
        </label>
      </div>

      <div class="flex items-center gap-2">
        <Checkbox
          v-model="form.scheduledPayment"
          inputId="genScheduledPayment"
          binary
        />
        <label for="genScheduledPayment" class="text-sm">
          {{ $t('expenses.form.scheduledPayment') }}
        </label>
      </div>

      <div class="flex flex-col gap-1">
        <label for="genAccount" class="text-sm font-medium">{{ $t('common.fields.account') }}</label>
        <AccountSelect
          id="genAccount"
          v-model="form.account_id"
          :accounts="accounts"
          :invalid="submitted && !!errors.account_id"
          :placeholder="$t('common.placeholders.select')"
        />
        <small v-if="submitted && errors.account_id" class="text-negative">{{
          errors.account_id
        }}</small>
      </div>

      <div class="flex flex-col gap-1">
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
        <small v-if="submitted && errors.category_id" class="text-negative">{{
          errors.category_id
        }}</small>
      </div>

      <div class="flex flex-col gap-1">
        <label for="genNotes" class="text-sm font-medium">{{ $t('common.fields.notes') }}</label>
        <Textarea id="genNotes" v-model="form.notes" rows="1" autocomplete="off" />
      </div>
    </form>

    <template #footer>
      <Button :label="$t('common.actions.cancel')" severity="secondary" text @click="handleClose" />
      <Button :label="$t('common.actions.generate')" icon="pi pi-calendar-plus" :disabled="submitting || loading" @click="handleSubmit" />
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import InputNumber from 'primevue/inputnumber';
import Select from 'primevue/select';
import Button from 'primevue/button';
import Checkbox from 'primevue/checkbox';
import DatePicker from 'primevue/datepicker';
import Textarea from 'primevue/textarea';
import ProgressSpinner from 'primevue/progressspinner';
import { useI18n } from 'vue-i18n';
import AccountSelect from '../../components/ui/AccountSelect.vue';
import api from '../../lib/api';
import {
  useReferenceData,
  type Account,
  type CategoryRef,
  type Currency,
} from '../../composables/useReferenceData';
import { toApiDate } from '../../lib/dateUtils';
import { intlLocale } from '../../i18n';

type DueDateType = 'PrimeiroDia' | 'UltimoDia' | 'DiaEspecifico';

const props = defineProps<{
  visible: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit'): void;
  (e: 'close'): void;
  (e: 'load-error', status: number | string): void;
  (e: 'save-error', status: number | string): void;
}>();

const { t } = useI18n();

const dueDateTypeOptions = computed<{ value: DueDateType; label: string }[]>(() => [
  { value: 'PrimeiroDia', label: t('expenses.generator.dueDateOptions.firstDay') },
  { value: 'UltimoDia', label: t('expenses.generator.dueDateOptions.lastDay') },
  { value: 'DiaEspecifico', label: t('expenses.generator.dueDateOptions.specificDay') },
]);

const numberLocale = computed(() => intlLocale());

const { loadCurrencies, loadAccounts, loadCategories, getDefaultCurrencyId } = useReferenceData();

const loading = ref(false);
const submitting = ref(false);
const submitted = ref(false);
const currencies = ref<Currency[]>([]);
const accounts = ref<Account[]>([]);
const categories = ref<CategoryRef[]>([]);

const form = reactive<{
  initialDate: Date | null;
  installments: number | null;
  dueDateType: DueDateType;
  dueDateTypeDay: number | null;
  currency_id: string;
  amount: number | null;
  description: string;
  descriptionInstallmentNumber: boolean;
  scheduledPayment: boolean;
  account_id: string;
  category_id: string;
  notes: string;
}>({
  initialDate: new Date(),
  installments: null,
  dueDateType: 'PrimeiroDia',
  dueDateTypeDay: null,
  currency_id: '',
  amount: null,
  description: '',
  descriptionInstallmentNumber: false,
  scheduledPayment: false,
  account_id: '',
  category_id: '',
  notes: '',
});

const errors = computed<Record<string, string>>(() => {
  const out: Record<string, string> = {};
  if (!form.initialDate) out.initialDate = t('common.errors.requiredField', { field: t('expenses.generator.fields.startDate') });
  if (!form.installments || form.installments <= 0)
    out.installments = t('common.errors.requiredField', { field: t('expenses.generator.fields.installments') });
  if (!form.dueDateType) out.dueDateType = t('common.errors.requiredField', { field: t('expenses.generator.fields.dueDateType') });
  if (form.dueDateType === 'DiaEspecifico' && (!form.dueDateTypeDay || form.dueDateTypeDay <= 0))
    out.dueDateTypeDay = t('common.errors.requiredField', { field: t('expenses.generator.fields.day') });
  if (!form.currency_id) out.currency_id = t('common.errors.requiredField', { field: t('common.fields.currency') });
  if (!form.amount || form.amount <= 0) out.amount = t('common.errors.requiredField', { field: t('common.fields.amount') });
  const desc = form.description?.trim() ?? '';
  if (!desc) out.description = t('common.errors.requiredField', { field: t('common.fields.description') });
  else if (desc.length < 3)
    out.description = t('common.errors.minLength', { field: t('common.fields.description'), min: 3 });
  else if (desc.length > 100)
    out.description = t('common.errors.maxLength', { field: t('common.fields.description'), max: 100 });
  if (!form.account_id) out.account_id = t('common.errors.requiredField', { field: t('common.fields.account') });
  if (!form.category_id) out.category_id = t('common.errors.requiredField', { field: t('common.fields.category') });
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
        loadCategories('Despesa'),
      ]);
      currencies.value = cur;
      accounts.value = acc;
      categories.value = cat;

      form.initialDate = new Date();
      form.installments = null;
      form.dueDateType = 'PrimeiroDia';
      form.dueDateTypeDay = null;
      form.currency_id = getDefaultCurrencyId(cur);
      form.amount = null;
      form.description = '';
      form.descriptionInstallmentNumber = false;
      form.scheduledPayment = false;
      form.account_id = '';
      form.category_id = '';
      form.notes = '';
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
    const payload: Record<string, unknown> = {
      type: 'Despesa',
      initialDate: toApiDate(form.initialDate as Date),
      installments: form.installments,
      dueDateType: form.dueDateType,
      currency_id: form.currency_id,
      amount: form.amount,
      description: form.description.trim(),
      descriptionInstallmentNumber: form.descriptionInstallmentNumber,
      scheduledPayment: form.scheduledPayment,
      account_id: form.account_id,
      category_id: form.category_id,
      notes: form.notes ?? '',
    };
    if (form.dueDateType === 'DiaEspecifico') {
      payload.dueDateTypeDay = form.dueDateTypeDay;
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
