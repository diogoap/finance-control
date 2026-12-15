<template>
  <Dialog
    :visible="visible"
    :header="title"
    modal
    :style="{ width: 'min(32rem, 92vw)' }"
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
      <div class="flex flex-col gap-1">
        <label for="accountLabelInput" class="text-sm font-medium">{{ $t('common.fields.name') }}</label>
        <div class="flex items-center gap-3">
          <AccountIcon :account="preview" :image-src="previewImageSrc" size="lg" :tooltip="false" aria-hidden="true" />
          <InputText
            id="accountLabelInput"
            v-model="form.name"
            class="min-w-0 flex-1"
            :invalid="submitted && !!errors.name"
            :readonly="nameReadonly"
            autofocus
            autocomplete="off"
            data-form-type="other"
            data-lpignore="true"
            @focus="nameReadonly = false"
          />
        </div>
        <small v-if="submitted && errors.name" class="text-negative">{{ errors.name }}</small>
      </div>

      <div class="flex flex-col gap-1.5">
        <span class="text-sm font-medium">{{ $t('accounts.form.fields.image') }}</span>
        <div class="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            icon="pi pi-upload"
            :label="hasImage ? $t('accounts.form.image.replace') : $t('accounts.form.image.upload')"
            severity="secondary"
            outlined
            size="small"
            @click="fileInput?.click()"
          />
          <Button
            v-if="hasImage"
            type="button"
            icon="pi pi-trash"
            :label="$t('accounts.form.image.remove')"
            severity="danger"
            text
            size="small"
            @click="removeImage"
          />
          <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="onImagePicked" />
        </div>
        <small v-if="image.error" class="text-negative">{{ image.error }}</small>
        <small v-else class="text-muted-color">{{ $t('accounts.form.image.hint') }}</small>
      </div>

      <div class="flex flex-col gap-1.5">
        <span id="accountIconLabel" class="text-sm font-medium">{{ $t('accounts.form.fields.icon') }}</span>
        <div
          role="group"
          aria-labelledby="accountIconLabel"
          class="grid max-w-[22rem] grid-cols-6 gap-1.5 min-[360px]:grid-cols-8 sm:max-w-none sm:grid-cols-12"
        >
          <button
            v-for="option in iconOptions"
            :key="option.key ?? 'initials'"
            v-tooltip.top="option.label"
            type="button"
            :aria-label="option.label"
            :aria-pressed="form.icon === option.key"
            :class="[
              'flex aspect-square w-full cursor-pointer items-center justify-center rounded-lg border transition-colors',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
              form.icon === option.key
                ? 'border-primary bg-highlight text-primary'
                : 'border-line bg-transparent text-muted-color hover:bg-emphasis hover:text-color',
            ]"
            @click="form.icon = option.key"
          >
            <component :is="option.component" v-if="option.component" class="h-[18px] w-[18px]" aria-hidden="true" />
            <span v-else class="text-xs font-semibold" aria-hidden="true">{{ initials }}</span>
          </button>
        </div>
      </div>

      <div class="flex flex-col gap-1.5">
        <span id="accountColorLabel" class="text-sm font-medium">{{ $t('accounts.form.fields.color') }}</span>
        <div
          role="group"
          aria-labelledby="accountColorLabel"
          class="grid max-w-[22rem] grid-cols-7 gap-1.5 sm:max-w-none sm:grid-cols-14"
        >
          <button
            v-for="option in colorOptions"
            :key="option.hex ?? 'auto'"
            v-tooltip.top="option.label"
            type="button"
            :aria-label="option.label"
            :aria-pressed="form.color === option.hex"
            :class="[
              'flex aspect-square w-full max-w-8 cursor-pointer items-center justify-center justify-self-center rounded-full border-0',
              'inset-ring inset-ring-black/10 ring-offset-2 ring-offset-card dark:inset-ring-white/15',
              'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary',
              form.color === option.hex && 'ring-2 ring-primary',
            ]"
            :style="{ background: option.hex ?? AUTO_SWATCH }"
            @click="form.color = option.hex"
          >
            <Check
              v-if="form.color === option.hex"
              class="h-4 w-4"
              :style="{ color: option.hex ? readableTextOn(option.hex) : '#ffffff' }"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      <div class="flex flex-col sm:flex-row gap-3">
        <div class="flex flex-col gap-1 sm:w-32">
          <label for="accountCurrency" class="text-sm font-medium">{{ $t('common.fields.currency') }}</label>
          <Select
            id="accountCurrency"
            v-model="form.currency_id"
            :options="currencies"
            option-label="currencyCode"
            option-value="_id"
            :invalid="submitted && !!errors.currency_id"
            :placeholder="$t('common.placeholders.select')"
          />
          <small v-if="submitted && errors.currency_id" class="text-negative">{{
            errors.currency_id
          }}</small>
        </div>

        <div class="flex flex-col gap-1 flex-1">
          <label for="accountInitialBalance" class="text-sm font-medium">{{ $t('accounts.form.fields.initialBalance') }}</label>
          <InputNumber
            id="accountInitialBalance"
            v-model="form.initialBalance"
            :min-fraction-digits="2"
            :max-fraction-digits="2"
            :locale="numberLocale"
            :invalid="submitted && !!errors.initialBalance"
            input-class="w-full"
          />
          <small v-if="submitted && errors.initialBalance" class="text-negative">{{
            errors.initialBalance
          }}</small>
        </div>
      </div>

      <div class="flex flex-col gap-1 sm:w-32">
        <label for="accountOrder" class="text-sm font-medium">{{ $t('common.fields.order') }}</label>
        <InputNumber
          id="accountOrder"
          v-model="form.order"
          :min="1"
          :max="999"
          :use-grouping="false"
          :invalid="submitted && !!errors.order"
          input-class="w-full"
        />
        <small v-if="submitted && errors.order" class="text-negative">{{ errors.order }}</small>
      </div>

      <div class="flex items-center gap-2">
        <Checkbox v-model="form.enabled" inputId="accountEnabled" binary />
        <label for="accountEnabled" class="text-sm">{{ $t('accounts.form.fields.active') }}</label>
      </div>
    </form>

    <template #footer>
      <Button :label="$t('common.actions.cancel')" severity="secondary" text @click="handleClose" />
      <Button :label="$t('ui.actions.save')" :disabled="loading" @click="handleSubmit" />
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import InputNumber from 'primevue/inputnumber';
import Select from 'primevue/select';
import Checkbox from 'primevue/checkbox';
import Button from 'primevue/button';
import ProgressSpinner from 'primevue/progressspinner';
import { Check } from '@lucide/vue';
import { useI18n } from 'vue-i18n';
import AccountIcon from '../../components/ui/AccountIcon.vue';
import type { Account, NewAccount } from '../../composables/useAccounts';
import { useAccounts } from '../../composables/useAccounts';
import { useReferenceData, type Currency } from '../../composables/useReferenceData';
import { intlLocale } from '../../i18n';
import { ACCOUNT_COLORS, ACCOUNT_ICONS, accountInitials, readableTextOn } from '../../lib/accountIcons';
import { AccountImageError, prepareAccountImage, type AccountImageChange } from '../../lib/accountImages';

type Mode = 'new' | 'edit';

const props = defineProps<{
  visible: boolean;
  mode: Mode;
  accountId: string | null;
}>();

const emit = defineEmits<{
  (e: 'submit', value: Account | NewAccount, mode: Mode, image: AccountImageChange): void;
  (e: 'close'): void;
  (e: 'load-error', status: number | string): void;
}>();

const { t } = useI18n();
const numberLocale = computed(() => intlLocale());

const { getById } = useAccounts();
const { loadCurrencies, getDefaultCurrencyId } = useReferenceData();

const currencies = ref<Currency[]>([]);
const loaded = ref<Account | null>(null);
const loading = ref(false);
const submitted = ref(false);
const nameReadonly = ref(true);

const form = reactive<{
  _id?: string;
  name: string;
  currency_id: string;
  initialBalance: number | null;
  order: number | null;
  enabled: boolean;
  /** null shows the name's initials. */
  icon: string | null;
  /** null picks a colour from the name. */
  color: string | null;
}>({
  _id: undefined,
  name: '',
  currency_id: '',
  initialBalance: 0,
  order: null,
  enabled: true,
  icon: null,
  color: null,
});

const title = computed(() =>
  props.mode === 'new' ? t('accounts.form.addTitle') : t('accounts.form.editTitle'),
);

// Shown on the "Automatic" colour swatch: any of the colours may be picked.
const AUTO_SWATCH = `conic-gradient(${['green', 'sky', 'violet', 'pink', 'orange', 'green']
  .map((label) => ACCOUNT_COLORS.find((c) => c.label === label)?.hex)
  .join(', ')})`;

// Image picked in this dialog but not saved yet, or a request to remove the saved one.
const fileInput = ref<HTMLInputElement | null>(null);
const image = reactive<{ blob: Blob | null; url: string | null; removed: boolean; error: string }>({
  blob: null,
  url: null,
  removed: false,
  error: '',
});
const savedImage = computed(() => !image.removed && !!loaded.value?.imageVersion);
const hasImage = computed(() => !!image.url || savedImage.value);

const preview = computed(() => ({
  _id: form._id,
  name: form.name,
  icon: form.icon,
  color: form.color,
  imageVersion: loaded.value?.imageVersion,
}));
// A new image shows its local copy; a removed one shows none; otherwise the saved image loads.
const previewImageSrc = computed(() => image.url ?? (image.removed ? null : undefined));
const initials = computed(() => accountInitials(form.name) || 'Aa');

const iconOptions = computed(() => [
  { key: null, label: t('accounts.icons.initials'), component: null },
  ...ACCOUNT_ICONS.map((o) => ({ key: o.key, label: t(`accounts.icons.${o.label}`), component: o.component })),
]);

const colorOptions = computed(() => [
  { hex: null, label: t('accounts.colors.auto') },
  ...ACCOUNT_COLORS.map((c) => ({ hex: c.hex, label: t(`accounts.colors.${c.label}`) })),
]);

const errors = computed<Record<string, string>>(() => {
  const out: Record<string, string> = {};
  const name = form.name?.trim() ?? '';
  if (!name) out.name = t('common.errors.requiredField', { field: t('common.fields.name') });
  else if (name.length < 3) out.name = t('common.errors.minLength', { field: t('common.fields.name'), min: 3 });
  else if (name.length > 100) out.name = t('common.errors.maxLength', { field: t('common.fields.name'), max: 100 });
  if (!form.currency_id) out.currency_id = t('common.errors.requiredField', { field: t('common.fields.currency') });
  if (form.initialBalance == null || isNaN(form.initialBalance))
    out.initialBalance = t('common.errors.requiredField', { field: t('accounts.form.fields.initialBalance') });
  if (form.order == null || isNaN(form.order) || form.order < 1 || form.order > 999)
    out.order = t('common.errors.requiredField', { field: t('common.fields.order') });
  return out;
});

onMounted(async () => {
  try {
    currencies.value = await loadCurrencies();
  } catch (err: unknown) {
    emit('load-error', extractStatus(err));
  }
});

watch(
  () => [props.visible, props.mode, props.accountId] as const,
  async ([visible, mode, id]) => {
    if (!visible) return;
    submitted.value = false;
    nameReadonly.value = true;
    resetImage();
    if (mode === 'new') {
      loaded.value = null;
      form._id = undefined;
      form.name = '';
      form.initialBalance = 0;
      form.order = null;
      form.enabled = true;
      form.icon = null;
      form.color = null;
      try {
        if (currencies.value.length === 0) currencies.value = await loadCurrencies();
        form.currency_id = getDefaultCurrencyId(currencies.value);
      } catch (err: unknown) {
        emit('load-error', extractStatus(err));
        emit('close');
      }
      loading.value = false;
      return;
    }
    if (id) {
      loading.value = true;
      try {
        if (currencies.value.length === 0) currencies.value = await loadCurrencies();
        const account = await getById(id);
        loaded.value = account;
        form._id = account._id;
        form.name = account.name;
        form.currency_id = account.currency_id;
        form.initialBalance = account.initialBalance;
        form.order = account.order;
        form.enabled = account.enabled;
        form.icon = account.icon ?? null;
        form.color = account.color ?? null;
      } catch (err: unknown) {
        emit('load-error', extractStatus(err));
        emit('close');
      } finally {
        loading.value = false;
      }
    }
  },
  { immediate: true },
);

function handleSubmit() {
  if (Object.keys(errors.value).length > 0) {
    submitted.value = true;
    return;
  }
  const overrides = {
    name: form.name.trim(),
    currency_id: form.currency_id,
    initialBalance: form.initialBalance as number,
    order: form.order as number,
    enabled: form.enabled,
    // Sent as null (not left out) so clearing an icon or colour also clears it on edit.
    icon: form.icon,
    color: form.color,
  };
  const payload =
    props.mode === 'edit' && loaded.value
      ? { ...loaded.value, ...overrides }
      : (overrides as NewAccount);
  const imageChange: AccountImageChange = image.blob
    ? { kind: 'set', blob: image.blob }
    : image.removed && loaded.value?.imageVersion
      ? { kind: 'remove' }
      : { kind: 'keep' };
  emit('submit', payload, props.mode, imageChange);
}

function handleClose() {
  emit('close');
}

async function onImagePicked(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  image.error = '';
  try {
    const blob = await prepareAccountImage(file);
    if (image.url) URL.revokeObjectURL(image.url);
    image.blob = blob;
    image.url = URL.createObjectURL(blob);
  } catch (err: unknown) {
    const tooLarge = err instanceof AccountImageError && err.reason === 'tooLarge';
    image.error = tooLarge ? t('accounts.form.image.tooLarge') : t('accounts.form.image.unreadable');
  }
}

function removeImage() {
  if (image.url) URL.revokeObjectURL(image.url);
  image.blob = null;
  image.url = null;
  image.removed = true;
  image.error = '';
}

function resetImage() {
  removeImage();
  image.removed = false;
}

onBeforeUnmount(resetImage);

function extractStatus(err: unknown): number | string {
  if (err && typeof err === 'object' && 'response' in err) {
    const r = (err as { response?: { status?: number } }).response;
    return r?.status ?? 'erro';
  }
  return 'erro';
}
</script>
