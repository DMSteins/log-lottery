<script setup lang='ts'>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import DaiysuiTable from '@/components/DaiysuiTable/index.vue'
import CustomDialog from '@/components/Dialog/index.vue'
import PageHeader from '@/components/PageHeader/index.vue'
import { useViewModel } from './useViewModel'

const { t } = useI18n()
const resetWinnerDialogRef = ref()

const { alreadyPersonList, alreadyPersonDetail, isDetail, tableColumnsList, tableColumnsDetail, exportData, resetWinner } = useViewModel()
</script>

<template>
  <div class="overflow-y-auto">
    <CustomDialog
      ref="resetWinnerDialogRef"
      :title="t('dialog.titleTip')"
      :desc="t('dialog.dialogResetWinner')"
      :submit-func="resetWinner"
    />
    <PageHeader :title="t('viewTitle.winnerManagement')">
      <template #buttons>
        <div class="flex items-center justify-start gap-10">
          <div class="flex items-center gap-2">
            <button class="btn btn-accent btn-sm" @click="exportData">
              {{ t('button.exportExcel') }}
            </button>
            <button class="btn btn-error btn-sm" @click="resetWinnerDialogRef.showDialog()">
              {{ t('button.resetWinner') }}
            </button>
          </div>
          <div>
            <span>{{ t('table.luckyPeopleNumber') }}：</span>
            <span>{{ alreadyPersonList.length }}</span>
          </div>

          <div class="flex flex-col">
            <div class="form-control">
              <label class="label flex items-center gap-2">
                <p class="label-text">{{ t('table.detail') }}:</p>
                <div class="flex items-center">
                  <!-- <Switch v-model="isDetail" class="cursor-pointer" /> -->
                  <input v-model="isDetail" type="checkbox" :checked="isDetail" class="toggle toggle-primary">
                </div>
              </label>
            </div>
          </div>
        </div>
      </template>
    </PageHeader>

    <DaiysuiTable v-if="!isDetail" :table-columns="tableColumnsList" :data="alreadyPersonList" />

    <DaiysuiTable v-if="isDetail" :table-columns="tableColumnsDetail" :data="alreadyPersonDetail" />
  </div>
</template>

<style lang='scss' scoped></style>
