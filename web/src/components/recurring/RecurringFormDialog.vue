<template>
  <Dialog
    :visible="visible"
    :header="title"
    modal
    :style="{ width: 'min(40rem, 95vw)' }"
    :closable="false"
    @update:visible="handleClose"
  >
    <div v-if="loading" class="flex justify-center py-8">
      <ProgressSpinner style="width: 3rem; height: 3rem" />
    </div>

    <form
      v-else-if="step === 'form'"
      class="flex flex-col gap-4"
      data-form-type="other"
      @submit.prevent="handleSubmit"
    >
      <div class="flex flex-col gap-1">
        <label for="recurringDescription" class="text-sm font-medium">{{ $t('common.fields.description') }}</label>
        <InputText
          id="recurringDescription"
          v-model="form.description"
          maxlength="100"
          autocomplete="off"
          :invalid="submitted && !!errors.description"
        />
        <small v-if="submitted && errors.description" class="text-negative">{{ errors.description }}</small>
      </div>

      <div class="grid grid-cols-12 gap-3">
        <div class="col-span-12 sm:col-span-8 flex flex-col gap-1">
          <label for="recurringAmount" class="text-sm font-medium">{{ $t('common.fields.amount') }}</label>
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
              input-id="recurringAmount"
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
        <div class="col-span-12 sm:col-span-4 flex flex-col gap-1">
          <label for="recurringDay" class="text-sm font-medium">{{ $t('ui.schedule.fields.day') }}</label>
          <InputNumber
            v-model="form.day"
            input-id="recurringDay"
            fluid
            :min="1"
            :max="31"
            :use-grouping="false"
            :invalid="submitted && !!errors.day"
          />
          <small v-if="submitted && errors.day" class="text-negative">{{ errors.day }}</small>
          <small v-else-if="form.day && form.day > 28" class="text-muted-color">{{ $t('ui.schedule.dayHint') }}</small>
        </div>
      </div>

      <div v-if="!hasLines" class="grid grid-cols-12 gap-3">
        <div class="col-span-12 sm:col-span-6 flex flex-col gap-1">
          <label for="recurringAccount" class="text-sm font-medium">{{ $t('common.fields.account') }}</label>
          <AccountSelect
            id="recurringAccount"
            v-model="form.account_id"
            :accounts="accounts"
            :invalid="submitted && !!errors.account_id"
            :placeholder="$t('common.placeholders.select')"
          />
          <small v-if="submitted && errors.account_id" class="text-negative">{{ errors.account_id }}</small>
        </div>
        <div class="col-span-12 sm:col-span-6 flex flex-col gap-1">
          <label for="recurringCategory" class="text-sm font-medium">{{ $t('common.fields.category') }}</label>
          <Select
            id="recurringCategory"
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

      <div v-if="kind === 'expense'" class="flex items-center gap-2">
        <Checkbox v-model="form.scheduledPayment" inputId="recurringScheduledPayment" binary />
        <label for="recurringScheduledPayment" class="text-sm">{{ $t('expenses.directDebit') }}</label>
      </div>

      <div class="flex flex-col gap-1">
        <label for="recurringNotes" class="text-sm font-medium">{{ $t('common.fields.notes') }}</label>
        <Textarea id="recurringNotes" v-model="form.notes" rows="1" autocomplete="off" />
      </div>

      <SplitLinesEditor
        v-model:lines="form.detail"
        :kind="kind"
        :defaults="{ account_id: form.account_id, category_id: form.category_id, currency_id: form.currency_id }"
        @load-error="(status) => emit('load-error', status)"
      />

      <template v-if="mode === 'new'">
        <div class="border-t border-line" />
        <section class="flex flex-col gap-2">
          <h3 class="m-0 text-sm font-semibold">{{ $t('ui.recurring.range.title') }}</h3>
          <RecurringRangePicker
            v-model:preset="range.preset"
            v-model:from="range.from"
            v-model:to="range.to"
            :kind="kind"
            :day="form.day"
          />
        </section>
      </template>

      <template v-else-if="mode === 'fromEntry' && entry">
        <div class="border-t border-line" />
        <section class="flex flex-col gap-2">
          <h3 class="m-0 text-sm font-semibold">{{ $t('ui.recurring.link.title') }}</h3>
          <p class="m-0 text-sm text-muted-color">
            {{ $t('ui.recurring.link.hint', { month: formatMonthYear(fromApiDate(entry.dueDate)) }) }}
          </p>
          <RecurringEntryChecklist
            v-model:selected="linkSelected"
            :entries="candidates"
            :kind="kind"
            :currencies="currencies"
          />
        </section>
        <div class="flex items-center gap-2">
          <Checkbox v-model="range.enabled" inputId="recurringAlsoCreate" binary />
          <label for="recurringAlsoCreate" class="text-sm">{{ $t('ui.recurring.range.alsoCreate') }}</label>
        </div>
        <RecurringRangePicker
          v-if="range.enabled"
          v-model:preset="range.preset"
          v-model:from="range.from"
          v-model:to="range.to"
          :kind="kind"
          :day="form.day"
          :existing-months="linkedMonths"
        />
      </template>
    </form>

    <div v-else class="flex flex-col gap-4">
      <p class="m-0 text-sm">{{ $t('ui.recurring.apply.intro') }}</p>

      <ul class="m-0 flex list-none flex-col gap-1.5 rounded-xl bg-surface-100 px-3 py-2.5 text-sm dark:bg-surface-800">
        <li v-for="change in changes" :key="change.field" class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span class="text-muted-color">{{ change.label }}</span>
          <span class="text-muted-color line-through">{{ change.before }}</span>
          <i class="pi pi-arrow-right text-[10px] text-muted-color" aria-hidden="true" />
          <span class="font-medium">{{ change.after }}</span>
        </li>
      </ul>

      <div class="grid grid-cols-12 items-end gap-3">
        <div class="col-span-12 sm:col-span-6 flex flex-col gap-1">
          <label for="recurringApplyFrom" class="text-sm font-medium">{{ $t('ui.recurring.apply.from') }}</label>
          <DatePicker
            v-model="apply.from"
            input-id="recurringApplyFrom"
            fluid
            view="month"
            date-format="mm/yy"
            show-icon
          />
        </div>
        <div class="col-span-12 sm:col-span-6 flex items-center gap-2 sm:pb-2.5">
          <Checkbox v-model="apply.includeDone" inputId="recurringIncludeDone" binary />
          <label for="recurringIncludeDone" class="text-sm">
            {{ kind === 'expense' ? $t('ui.recurring.apply.includePaid') : $t('ui.recurring.apply.includeReceived') }}
          </label>
        </div>
      </div>

      <RecurringEntryChecklist
        v-if="applyEntries.length > 0"
        v-model:selected="applySelected"
        :entries="applyEntries"
        :kind="kind"
        :currencies="currencies"
        :new-amount="changed.includes('amount') ? fields().amount : null"
        :new-day="changed.includes('day') ? form.day : null"
        :new-currency="changed.includes('currency_id') ? currencyCode(fields().currency_id) : null"
        :edited="editedByHand"
      />
      <p v-else class="m-0 rounded-xl border border-dashed border-line px-3 py-4 text-center text-sm text-muted-color">
        {{ $t('ui.recurring.apply.none') }}
      </p>
    </div>

    <template #footer>
      <template v-if="step === 'apply'">
        <Button :label="$t('ui.recurring.apply.back')" severity="secondary" text @click="step = 'form'" />
        <Button
          :label="$t('ui.recurring.apply.saveAndUpdate', { count: applySelected.length }, applySelected.length)"
          class="fc-footer-wide"
          :disabled="submitting"
          @click="saveEdit(applySelected)"
        />
      </template>
      <template v-else>
        <Button :label="$t('common.actions.cancel')" severity="secondary" text @click="handleClose" />
        <Button :label="$t('ui.actions.save')" :disabled="submitting || loading" @click="handleSubmit" />
      </template>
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
import Textarea from 'primevue/textarea';
import DatePicker from 'primevue/datepicker';
import ProgressSpinner from 'primevue/progressspinner';
import { useI18n } from 'vue-i18n';
import AccountSelect from '../ui/AccountSelect.vue';
import RecurringRangePicker from './RecurringRangePicker.vue';
import RecurringEntryChecklist from './RecurringEntryChecklist.vue';
import SplitLinesEditor from '../SplitLinesEditor.vue';
import {
  useReferenceData,
  type Account,
  type CategoryRef,
  type Currency,
} from '../../composables/useReferenceData';
import {
  useRecurring,
  type Recurring,
  type RecurringEntry,
  type RecurringFields,
  type RecurringKind,
  type RecurringLine,
} from '../../composables/useRecurring';
import { formatCurrency, formatMonthYear, fromApiDate } from '../../lib/dateUtils';
import {
  changedFields,
  defaultPreset,
  differsFrom,
  entryMonths,
  hasDetail,
  isDone,
  monthKey,
  presetMonths,
  rangeError,
  startOfMonth,
  toMonthRange,
  withoutInstallment,
  type RangePreset,
  type SyncedField,
} from '../../lib/recurring';
import { byDescription, linesTotal, lineValues, toSplitLine, type SplitLine } from '../../lib/splitLines';
import { intlLocale } from '../../i18n';

// Creates or edits a recurring expense or income. `fromEntry` starts from an
// existing entry and offers to link the matching ones. Editing one that has
// entries asks which of them get the changes before saving.

type Mode = 'new' | 'edit' | 'fromEntry';

export interface RecurringSaved {
  mode: Mode;
  created?: number;
  linked?: number;
  updated?: number;
}

const props = defineProps<{
  visible: boolean;
  kind: RecurringKind;
  mode: Mode;
  recurringId?: string | null;
  entry?: RecurringEntry | null;
}>();

const emit = defineEmits<{
  (e: 'saved', result: RecurringSaved): void;
  (e: 'close'): void;
  (e: 'load-error', status: number | string): void;
  (e: 'save-error', status: number | string): void;
}>();

const { t } = useI18n();
const { loadCurrencies, loadAccounts, loadCategories, getDefaultCurrencyId } = useReferenceData();
const recurringApi = useRecurring(props.kind);

const numberLocale = computed(() => intlLocale());
const prefix = computed(() => (props.kind === 'expense' ? 'expenses' : 'incomes'));

const loading = ref(false);
const submitting = ref(false);
const submitted = ref(false);
const step = ref<'form' | 'apply'>('form');
const currencies = ref<Currency[]>([]);
const accounts = ref<Account[]>([]);
const categories = ref<CategoryRef[]>([]);

const original = ref<Recurring | null>(null);
const linkedEntries = ref<RecurringEntry[]>([]);
const candidates = ref<RecurringEntry[]>([]);
const linkSelected = ref<string[]>([]);

// Account, category, currency and amount stay in the form while it has
// lines, so they come back if the user removes every line.
const form = reactive<{
  description: string;
  day: number | null;
  amount: number | null;
  currency_id: string;
  account_id: string;
  category_id: string;
  scheduledPayment: boolean;
  notes: string;
  detail: SplitLine[];
}>({
  description: '',
  day: null,
  amount: null,
  currency_id: '',
  account_id: '',
  category_id: '',
  scheduledPayment: false,
  notes: '',
  detail: [],
});

const hasLines = computed(() => form.detail.length > 0);

const range = reactive<{ enabled: boolean; preset: RangePreset; from: Date | null; to: Date | null }>({
  enabled: true,
  preset: 'restOfYear',
  from: null,
  to: null,
});

const apply = reactive<{ from: Date | null; includeDone: boolean; unticked: Set<string> }>({
  from: null,
  includeDone: false,
  unticked: new Set(),
});

const title = computed(() => {
  if (step.value === 'apply') return t('ui.recurring.apply.title');
  return props.mode === 'edit' ? t(`${prefix.value}.recurring.edit`) : t(`${prefix.value}.recurring.new`);
});

const errors = computed<Record<string, string>>(() => {
  const out: Record<string, string> = {};
  const desc = form.description?.trim() ?? '';
  if (!desc) out.description = t('common.errors.requiredField', { field: t('common.fields.description') });
  else if (desc.length < 3)
    out.description = t('common.errors.minLength', { field: t('common.fields.description'), min: 3 });
  else if (desc.length > 100)
    out.description = t('common.errors.maxLength', { field: t('common.fields.description'), max: 100 });
  if (!form.day || form.day < 1 || form.day > 31)
    out.day = t('common.errors.requiredField', { field: t('ui.schedule.fields.day') });
  if (!hasLines.value) {
    if (!form.currency_id) out.currency_id = t('common.errors.requiredField', { field: t('common.fields.currency') });
    if (!form.amount || form.amount <= 0) out.amount = t('common.errors.requiredField', { field: t('common.fields.amount') });
    if (!form.account_id) out.account_id = t('common.errors.requiredField', { field: t('common.fields.account') });
    if (!form.category_id) out.category_id = t('common.errors.requiredField', { field: t('common.fields.category') });
  }
  return out;
});

const linkedMonths = computed(() =>
  entryMonths(candidates.value.filter((c) => linkSelected.value.includes(c._id))),
);

watch(
  () => [props.visible, props.mode, props.recurringId, props.entry] as const,
  async ([visible, mode, id, entry]) => {
    if (!visible) return;
    submitted.value = false;
    step.value = 'form';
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
      original.value = null;
      linkedEntries.value = [];
      candidates.value = [];
      linkSelected.value = [];

      if (mode === 'edit' && id) {
        const [recurring, entries] = await Promise.all([recurringApi.getById(id), recurringApi.entries(id)]);
        original.value = recurring;
        linkedEntries.value = entries;
        fillForm(recurring);
      } else if (mode === 'fromEntry' && entry) {
        candidates.value = await recurringApi.linkCandidates(entry._id);
        linkSelected.value = candidates.value.map((c) => c._id);
        fillForm({
          description: withoutInstallment(entry.description ?? ''),
          day: fromApiDate(entry.dueDate).getDate(),
          amount: entry.amount,
          currency_id: entry.currency_id ?? '',
          account_id: entry.account_id ?? '',
          category_id: entry.category_id ?? '',
          scheduledPayment: !!entry.scheduledPayment,
          notes: entry.notes ?? '',
          detail: lineValues(entry.detail ?? []),
        });
        const last = candidates.value[candidates.value.length - 1];
        resetRange(false, defaultPreset(last?.dueDate));
      } else {
        Object.assign(form, {
          description: '',
          day: 1,
          amount: null,
          currency_id: getDefaultCurrencyId(cur),
          account_id: '',
          category_id: '',
          scheduledPayment: false,
          notes: '',
          detail: [],
        });
        resetRange(true, defaultPreset(null));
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

function fillForm(source: RecurringFields) {
  form.description = source.description ?? '';
  form.day = source.day ?? null;
  form.amount = source.amount ?? null;
  form.currency_id = source.currency_id ?? '';
  form.account_id = source.account_id ?? '';
  form.category_id = source.category_id ?? '';
  form.scheduledPayment = !!source.scheduledPayment;
  form.notes = source.notes ?? '';
  const refs = { accounts: accounts.value, categories: categories.value, currencies: currencies.value };
  form.detail = (source.detail ?? []).map((line) => toSplitLine(line, refs)).sort(byDescription);
  if (form.detail.length > 0 && !form.currency_id) {
    form.currency_id = form.detail[0].currency_id;
  }
}

function resetRange(enabled: boolean, preset: RangePreset) {
  const months = presetMonths(preset === 'custom' ? 'restOfYear' : preset);
  range.enabled = enabled;
  range.preset = preset;
  range.from = months.from;
  range.to = months.to;
}

function fields(): RecurringFields {
  const detail = lineValues(form.detail);
  const out: RecurringFields = {
    description: form.description.trim(),
    day: form.day as number,
    amount: detail.length > 0 ? linesTotal(detail) : (form.amount as number),
    notes: form.notes ?? '',
    detail,
  };
  if (detail.length === 0) {
    out.currency_id = form.currency_id;
    out.account_id = form.account_id;
    out.category_id = form.category_id;
  }
  if (props.kind === 'expense') out.scheduledPayment = form.scheduledPayment;
  return out;
}

// What changed in this edit, and the entries that would actually change with it.
const changed = computed<SyncedField[]>(() =>
  original.value && step.value === 'apply' ? changedFields(props.kind, original.value, fields()) : [],
);

const updatable = computed(() => linkedEntries.value.filter((e) => differsFrom(e, fields(), changed.value)));

const applyEntries = computed(() => {
  const fromKey = apply.from ? monthKey(apply.from) : -Infinity;
  return updatable.value.filter(
    (e) => monthKey(fromApiDate(e.dueDate)) >= fromKey && (apply.includeDone || !isDone(props.kind, e)),
  );
});

const applySelected = computed<string[]>({
  get: () => applyEntries.value.filter((e) => !apply.unticked.has(e._id)).map((e) => e._id),
  set: (ids) => {
    const keep = new Set(ids);
    const unticked = new Set(apply.unticked);
    applyEntries.value.forEach((e) => (keep.has(e._id) ? unticked.delete(e._id) : unticked.add(e._id)));
    apply.unticked = unticked;
  },
});

function editedByHand(entry: RecurringEntry): boolean {
  return !!original.value && differsFrom(entry, original.value, changed.value);
}

function currencyCode(id: string | null | undefined): string | undefined {
  return currencies.value.find((c) => c._id === id)?.currencyCode;
}

function describe(field: SyncedField, source: RecurringFields): string {
  switch (field) {
    case 'amount':
      return formatCurrency(source.amount, currencyCode(source.currency_id ?? source.detail?.[0]?.currency_id));
    case 'day':
      return String(source.day);
    case 'account_id':
      return accounts.value.find((a) => a._id === source.account_id)?.name ?? '—';
    case 'category_id':
      return categories.value.find((c) => c._id === source.category_id)?.name ?? '—';
    case 'currency_id':
      return currencyCode(source.currency_id) ?? '—';
    case 'scheduledPayment':
      return source.scheduledPayment ? t('ui.recurring.apply.yes') : t('ui.recurring.apply.no');
    case 'notes':
      return source.notes || t('ui.recurring.apply.empty');
    case 'detail':
      return describeLines(source.detail, false);
    default:
      return source.description;
  }
}

// "Electricity €60.00, Water €25.00", with each line's account and category
// when those are all that changed.
function describeLines(lines: RecurringLine[] | undefined, withRefs: boolean): string {
  if (!lines?.length) return t('ui.recurring.apply.noLines');
  return lines
    .map((l) => {
      const text = `${l.description} ${formatCurrency(l.amount, currencyCode(l.currency_id))}`;
      if (!withRefs) return text;
      const account = accounts.value.find((a) => a._id === l.account_id)?.name ?? '—';
      const category = categories.value.find((c) => c._id === l.category_id)?.name ?? '—';
      return `${text} (${account} · ${category})`;
    })
    .join(', ');
}

const fieldLabels: Record<SyncedField, string> = {
  description: 'common.fields.description',
  amount: 'common.fields.amount',
  day: 'ui.schedule.fields.day',
  account_id: 'common.fields.account',
  category_id: 'common.fields.category',
  currency_id: 'common.fields.currency',
  scheduledPayment: 'expenses.directDebit',
  notes: 'common.fields.notes',
  detail: 'ui.dialog.lines',
};

const changes = computed(() => {
  const before = original.value;
  if (!before) return [];
  const after = fields();
  // Account, category and currency are part of the lines when either version is split.
  const partOfLines = changed.value.includes('detail') && (hasDetail(before) || hasDetail(after));
  return changed.value
    .filter((field) => !(partOfLines && (field === 'account_id' || field === 'category_id' || field === 'currency_id')))
    .map((field) => {
      let beforeText = describe(field, before);
      let afterText = describe(field, after);
      if (field === 'detail' && beforeText === afterText) {
        beforeText = describeLines(before.detail, true);
        afterText = describeLines(after.detail, true);
      }
      return { field, label: t(fieldLabels[field]), before: beforeText, after: afterText };
    });
});

async function handleSubmit() {
  if (Object.keys(errors.value).length > 0) {
    submitted.value = true;
    return;
  }
  const withRange = props.mode === 'new' || (props.mode === 'fromEntry' && range.enabled);
  if (withRange && rangeError(range.from, range.to)) return;

  if (props.mode === 'edit') {
    if (!original.value) return;
    const willChange = changedFields(props.kind, original.value, fields());
    const anyToUpdate = linkedEntries.value.some((e) => differsFrom(e, fields(), willChange));
    if (willChange.length === 0 || !anyToUpdate) {
      await saveEdit([]);
      return;
    }
    apply.from = startOfMonth(new Date());
    apply.includeDone = false;
    apply.unticked = new Set();
    step.value = 'apply';
    return;
  }

  submitting.value = true;
  try {
    const result = await recurringApi.create(fields(), {
      link: props.mode === 'fromEntry' ? linkSelected.value : undefined,
      range: withRange ? toMonthRange(range.from as Date, range.to as Date) : undefined,
    });
    emit('saved', { mode: props.mode, created: result.created, linked: result.linked });
  } catch (err) {
    emit('save-error', extractStatus(err));
  } finally {
    submitting.value = false;
  }
}

async function saveEdit(applyTo: string[]) {
  if (!props.recurringId) return;
  submitting.value = true;
  try {
    const result = await recurringApi.update(props.recurringId, fields(), applyTo);
    emit('saved', { mode: 'edit', updated: result.updated });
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
