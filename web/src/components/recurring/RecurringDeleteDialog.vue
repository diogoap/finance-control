<template>
  <Dialog
    :visible="visible"
    :header="$t(`${prefix}.recurring.deleteHeader`)"
    modal
    :style="{ width: 'min(30rem, 95vw)' }"
    :closable="false"
    @update:visible="emit('close')"
  >
    <div v-if="loading" class="flex justify-center py-6">
      <ProgressSpinner style="width: 2.5rem; height: 2.5rem" />
    </div>

    <div v-else class="flex flex-col gap-4">
      <p class="m-0 text-sm">{{ $t('ui.recurring.delete.message') }}</p>
      <div v-if="openCount > 0" class="flex items-start gap-2">
        <Checkbox v-model="alsoDeleteOpen" inputId="recurringDeleteOpen" binary class="mt-0.5" />
        <label for="recurringDeleteOpen" class="text-sm">
          {{ $t('ui.recurring.delete.alsoOpen', { count: openCount, month: formatMonthYear(fromMonth) }, openCount) }}
        </label>
      </div>
    </div>

    <template #footer>
      <Button :label="$t('common.actions.cancel')" severity="secondary" text @click="emit('close')" />
      <Button
        :label="$t('common.actions.delete')"
        severity="danger"
        :disabled="loading || submitting"
        @click="handleSubmit"
      />
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import Dialog from 'primevue/dialog';
import Button from 'primevue/button';
import Checkbox from 'primevue/checkbox';
import ProgressSpinner from 'primevue/progressspinner';
import { useRecurring, type Recurring, type RecurringKind } from '../../composables/useRecurring';
import { formatMonthYear, fromApiDate, toApiDate } from '../../lib/dateUtils';
import { hasDoneLine, monthKey, startOfMonth } from '../../lib/recurring';

// Deletes a recurring item. Its entries stay, unlinked, unless the user also
// deletes the open ones from this month on, leaving out any with a line
// already paid or received (the same ones the API deletes).

const props = defineProps<{
  visible: boolean;
  kind: RecurringKind;
  recurring: Recurring | null;
}>();

const emit = defineEmits<{
  (e: 'done', result: { deleted: number }): void;
  (e: 'close'): void;
  (e: 'load-error', status: number | string): void;
  (e: 'save-error', status: number | string): void;
}>();

const recurringApi = useRecurring(props.kind);
const prefix = computed(() => (props.kind === 'expense' ? 'expenses' : 'incomes'));

const loading = ref(false);
const submitting = ref(false);
const openCount = ref(0);
const alsoDeleteOpen = ref(false);
const fromMonth = ref(startOfMonth(new Date()));

watch(
  () => [props.visible, props.recurring] as const,
  async ([visible, recurring]) => {
    if (!visible || !recurring) return;
    loading.value = true;
    alsoDeleteOpen.value = false;
    fromMonth.value = startOfMonth(new Date());
    try {
      const entries = await recurringApi.entries(recurring._id);
      openCount.value = entries.filter(
        (e) =>
          e.status === 'Em aberto' &&
          !hasDoneLine(props.kind, e) &&
          monthKey(fromApiDate(e.dueDate)) >= monthKey(fromMonth.value),
      ).length;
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
  if (!props.recurring) return;
  submitting.value = true;
  try {
    const deleteOpenFrom = alsoDeleteOpen.value && openCount.value > 0 ? toApiDate(fromMonth.value) : undefined;
    emit('done', await recurringApi.remove(props.recurring._id, deleteOpenFrom));
  } catch (err) {
    emit('save-error', extractStatus(err));
  } finally {
    submitting.value = false;
  }
}

function extractStatus(err: unknown): number | string {
  if (err && typeof err === 'object' && 'response' in err) {
    const r = (err as { response?: { status?: number } }).response;
    return r?.status ?? 'erro';
  }
  return 'erro';
}
</script>
