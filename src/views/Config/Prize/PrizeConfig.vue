<script setup lang='ts'>
import type { IPrizeConfig } from '@/types/storeType'
import {
    Check,
    GripVertical,
    Info,
    Layers3,
    Pencil,
    Plus,
    RotateCcw,
    SlidersHorizontal,
    Trash2,
    TriangleAlert,
    Trophy,
    Undo2,
} from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { ColorPicker } from 'vue3-colorpicker'
import { VueDraggable } from 'vue-draggable-plus'
import { useI18n } from 'vue-i18n'
import { HoverTip } from '@/components/index'
import EditSeparateDialog from '@/components/NumberSeparate/EditSeparateDialog.vue'
import { getPrizeNameColor } from '@/utils/color'
import { usePrizeConfig } from './usePrizeConfig'
import 'vue3-colorpicker/style.css'

const {
    addPrize,
    resetDefault,
    delAll,
    delItem,
    prizeList,
    currentPrize,
    selectedPrize,
    submitData,
    changePrizePerson,
    changePrizeStatus,
    openSeparate,
    localImageList,
} = usePrizeConfig()
const { t } = useI18n()

const EMPTY_PICTURE = { id: '', name: '', url: '' }
/** 手风琴编辑：同一时间只展开一个奖项 */
const expandedId = ref<IPrizeConfig['id'] | null>(null)

function toggleEdit(item: IPrizeConfig) {
    expandedId.value = expandedId.value === item.id ? null : item.id
}
function onAddPrize() {
    const created = addPrize()
    expandedId.value = created.id
}

/** ---------- 确认机制：所有会清空数据的操作都必须二次确认 ---------- */
const confirmRef = ref<HTMLDialogElement | null>(null)
const confirmDesc = ref('')
const confirmTone = ref<'default' | 'danger'>('default')
let pendingAction: (() => void) | null = null

function requestConfirm(desc: string, action: () => void, tone: 'default' | 'danger' = 'default') {
    confirmDesc.value = desc
    confirmTone.value = tone
    pendingAction = action
    confirmRef.value?.showModal()
}
function runConfirm() {
    const action = pendingAction
    pendingAction = null
    confirmRef.value?.close()
    action?.()
}
function cancelConfirm() {
    pendingAction = null
    confirmRef.value?.close()
}
function onBackdropClick(event: MouseEvent) {
    if (event.target === confirmRef.value)
        cancelConfirm()
}
// 键盘兜底：部分环境（含嵌套 dialog）不会派发原生 cancel 事件
function onGlobalKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && confirmRef.value?.open) {
        event.preventDefault()
        cancelConfirm()
    }
}
onMounted(() => document.addEventListener('keydown', onGlobalKeydown))
onUnmounted(() => document.removeEventListener('keydown', onGlobalKeydown))

/** ---------- 展示数据的派生逻辑 ---------- */
const summary = computed(() => ({
    total: prizeList.value.length,
    done: prizeList.value.filter(item => item.isUsed).length,
    winners: prizeList.value.reduce((sum, item) => sum + toNumber(item.count), 0),
}))

function toNumber(value: unknown) {
    const num = Number(value)
    return Number.isFinite(num) && num > 0 ? num : 0
}
function percent(item: IPrizeConfig) {
    const total = toNumber(item.count)
    if (!total)
        return 0
    return Math.min(100, Math.round(toNumber(item.isUsedCount) * 100 / total))
}
function percentOfBatch(used: unknown, count: unknown) {
    const total = toNumber(count)
    if (!total)
        return 0
    return Math.min(100, Math.round(toNumber(used) * 100 / total))
}
function statusOf(item: IPrizeConfig) {
    if (item.isUsed)
        return 'done'
    if (toNumber(item.isUsedCount) > 0)
        return 'drawing'
    return 'pending'
}
function statusLabel(item: IPrizeConfig) {
    const key = { done: 'statusDone', drawing: 'statusDrawing', pending: 'statusPending' }[statusOf(item)]
    return t(`prize.${key}`)
}
function batchesOf(item: IPrizeConfig) {
    return item.separateCount?.countList ?? []
}
function fieldId(item: IPrizeConfig, name: string) {
    return `prize-${name}-${item.id}`
}
function isMissingPicture(item: IPrizeConfig) {
    return Boolean(item.picture?.id) && !localImageList.value.some(pic => pic.id === item.picture.id)
}
function displayName(item: IPrizeConfig) {
    return item.name || t('table.prizeName')
}

/** ---------- 事件处理：点击区域只落在按钮本身 ---------- */
function onToggleStatus(item: IPrizeConfig) {
    requestConfirm(
        item.isUsed
            ? t('prize.confirmUnmarkDone', { name: displayName(item) })
            : t('prize.confirmMarkDone', { name: displayName(item) }),
        () => changePrizeStatus(item),
    )
}
function onDeletePrize(item: IPrizeConfig) {
    requestConfirm(t('prize.confirmDeletePrize', { name: displayName(item) }), () => {
        delItem(item)
        if (expandedId.value === item.id)
            expandedId.value = null
    }, 'danger')
}
function onDeleteAll() {
    if (!prizeList.value.length)
        return
    requestConfirm(t('prize.confirmDeleteAll'), () => {
        delAll()
        expandedId.value = null
    }, 'danger')
}
function onResetDefault() {
    requestConfirm(t('prize.confirmResetDefault'), () => {
        resetDefault()
        expandedId.value = null
    })
}
function onOpenSeparate(item: IPrizeConfig) {
    requestConfirm(t('prize.confirmSeparate', { name: displayName(item) }), () => openSeparate(item))
}
</script>

<template>
  <div class="prize-config">
    <!-- ============ 页头：主操作与破坏性操作在视觉上明确分离 ============ -->
    <header class="pc-header">
      <div class="pc-header__text">
        <h1 class="pc-title">
          {{ t('viewTitle.prizeManagement') }}
        </h1>
        <p class="pc-subtitle">
          {{ t('prize.subtitle') }}
        </p>
      </div>
      <div class="pc-actions">
        <button type="button" class="pc-btn pc-btn--ghost pc-btn--danger" @click="onDeleteAll">
          <Trash2 :size="14" />
          <span>{{ t('button.allDelete') }}</span>
        </button>
        <button type="button" class="pc-btn pc-btn--outline" @click="onResetDefault">
          <RotateCcw :size="14" />
          <span>{{ t('button.resetDefault') }}</span>
        </button>
        <button type="button" class="pc-btn pc-btn--primary" @click="onAddPrize">
          <Plus :size="14" />
          <span>{{ t('button.add') }}</span>
        </button>
      </div>
    </header>

    <!-- ============ 提示条：说明后果而不是笼统警告 ============ -->
    <div class="pc-notice" role="note">
      <Info :size="15" class="pc-notice__icon" />
      <span>{{ t('prize.notice') }}</span>
    </div>

    <div class="pc-summary">
      <span class="pc-summary__text">{{ t('prize.summary', summary) }}</span>
      <span class="pc-summary__hint">
        <GripVertical :size="12" />
        {{ t('prize.dragHandle') }}
      </span>
    </div>

    <!-- ============ 奖项卡片列表 ============ -->
    <VueDraggable
      v-model="prizeList"
      :animation="150"
      handle=".handle"
      class="pc-list"
    >
      <article
        v-for="(item, index) in prizeList"
        :key="item.id"
        class="pc-card"
        :class="{
          'pc-card--current': currentPrize.id === item.id,
          'pc-card--expanded': expandedId === item.id,
        }"
      >
        <header class="pc-card__head">
          <button
            type="button"
            class="handle pc-drag"
            :aria-label="t('prize.dragHandle')"
            :title="t('prize.dragHandle')"
          >
            <GripVertical :size="16" />
          </button>

          <div class="pc-card__identity">
            <span class="pc-index">{{ t('prize.awardIndex', { index: index + 1 }) }}</span>
            <span class="pc-card__name" :style="{ color: getPrizeNameColor(item.color) }">{{ displayName(item) }}</span>
            <span v-if="item.prizeName" class="pc-card__goods">{{ item.prizeName }}</span>
          </div>

          <div class="pc-badges">
            <span v-if="currentPrize.id === item.id" class="pc-badge pc-badge--current">
              <span class="pc-dot" />{{ t('prize.statusCurrent') }}
            </span>
            <span class="pc-badge" :class="`pc-badge--${statusOf(item)}`">
              <span class="pc-dot" />{{ statusLabel(item) }}
            </span>
          </div>

          <span class="pc-card__count" :title="t('prize.progress', { used: item.isUsedCount, total: item.count })">
            ×{{ item.count }}
          </span>

          <button
            type="button"
            class="pc-btn pc-btn--outline pc-btn--sm"
            :aria-expanded="expandedId === item.id"
            @click="toggleEdit(item)"
          >
            <Pencil v-if="expandedId !== item.id" :size="14" />
            <Check v-else :size="14" />
            <span>{{ expandedId === item.id ? t('prize.collapsePrize') : t('prize.editPrize') }}</span>
          </button>

          <button
            type="button"
            class="pc-btn pc-btn--ghost pc-btn--danger pc-btn--sm pc-card__delete"
            :aria-label="t('prize.deletePrize')"
            @click="onDeletePrize(item)"
          >
            <Trash2 :size="14" />
            <span>{{ t('prize.deletePrize') }}</span>
          </button>
        </header>

        <div v-if="expandedId === item.id" class="pc-card__body">
          <!-- ---- 分组 1：基础信息 ---- -->
          <section class="pc-group">
            <h2 class="pc-group__title">
              {{ t('prize.groupBasic') }}
            </h2>
            <div class="pc-grid">
              <div class="pc-field">
                <label class="pc-label" :for="fieldId(item, 'name')">{{ t('table.prizeName') }}</label>
                <input
                  :id="fieldId(item, 'name')"
                  v-model="item.name"
                  type="text"
                  :placeholder="t('placeHolder.awardName')"
                  class="pc-input"
                  :style="{ color: getPrizeNameColor(item.color) }"
                >
              </div>

              <div class="pc-field">
                <label class="pc-label" :for="fieldId(item, 'goods')">{{ t('table.goodsName') }}</label>
                <input
                  :id="fieldId(item, 'goods')"
                  v-model="item.prizeName"
                  type="text"
                  :placeholder="t('placeHolder.goodsName')"
                  class="pc-input"
                >
              </div>

              <div class="pc-field">
                <span :id="fieldId(item, 'color-label')" class="pc-label">{{ t('table.awardColor') }}</span>
                <div class="pc-color">
                  <ColorPicker v-model="item.color" v-model:pure-color="item.color" disable-alpha />
                  <span class="pc-color__value">{{ item.color }}</span>
                </div>
              </div>

              <div class="pc-field">
                <label class="pc-label" :for="fieldId(item, 'picture')">{{ t('table.image') }}</label>
                <select :id="fieldId(item, 'picture')" v-model="item.picture" class="pc-select">
                  <option :value="EMPTY_PICTURE">
                    {{ t('prize.noImage') }}
                  </option>
                  <option
                    v-if="isMissingPicture(item)"
                    :value="item.picture"
                  >
                    {{ item.picture.name || '—' }}
                  </option>
                  <option v-for="pic in localImageList" :key="pic.id" :value="pic">
                    {{ pic.name }}
                  </option>
                </select>
              </div>
            </div>
          </section>

          <!-- ---- 分组 2：抽奖设置 ---- -->
          <section class="pc-group">
            <h2 class="pc-group__title">
              {{ t('prize.groupDraw') }}
            </h2>
            <div class="pc-grid">
              <div class="pc-field">
                <label class="pc-label" :for="fieldId(item, 'count')">{{ t('table.numberParticipants') }}</label>
                <input
                  :id="fieldId(item, 'count')"
                  v-model="item.count"
                  type="number"
                  min="1"
                  :placeholder="t('placeHolder.winnerCount')"
                  class="pc-input"
                  @change="changePrizePerson(item)"
                >
              </div>

              <div class="pc-field">
                <span class="pc-label">{{ t('prize.repeatable') }}</span>
                <label class="pc-switch" :for="fieldId(item, 'all')">
                  <input
                    :id="fieldId(item, 'all')"
                    type="checkbox"
                    :checked="item.isAll"
                    class="pc-switch__input"
                    @change="item.isAll = !item.isAll"
                  >
                  <span class="pc-switch__track" aria-hidden="true"><span class="pc-switch__thumb" /></span>
                  <span class="pc-switch__text">{{ item.isAll ? t('prize.repeatOn') : t('prize.repeatOff') }}</span>
                </label>
                <p class="pc-hint">
                  {{ t('prize.repeatableHint') }}
                </p>
              </div>
            </div>
          </section>

          <!-- ---- 分组 3：分批设置 ---- -->
          <section class="pc-group">
            <h2 class="pc-group__title pc-group__title--with-tip">
              {{ t('prize.groupBatch') }}
              <HoverTip :tip="t('tooltip.onceNumberMax')" type="info" direction="top" size="xs" />
            </h2>
            <div class="pc-batch">
              <div class="pc-batch__list">
                <template v-if="batchesOf(item).length">
                  <span
                    v-for="(se, batchIndex) in batchesOf(item)"
                    :key="se.id"
                    class="pc-chip"
                    :title="`${t('tooltip.doneCount')} ${se.isUsedCount}/${se.count}`"
                  >
                    <span class="pc-chip__fill" :style="{ width: `${percentOfBatch(se.isUsedCount, se.count)}%` }" />
                    <span class="pc-chip__label">{{ t('prize.batchItem', { index: batchIndex + 1 }) }} · {{ se.count }}</span>
                  </span>
                  <span class="pc-batch__count">{{ t('prize.batchCount', { count: batchesOf(item).length }) }}</span>
                </template>
                <span v-else class="pc-batch__empty">
                  <Layers3 :size="14" />{{ t('prize.batchEmpty') }}
                </span>
              </div>
              <button type="button" class="pc-btn pc-btn--outline pc-btn--sm" @click="onOpenSeparate(item)">
                <SlidersHorizontal :size="14" />
                <span>{{ t('prize.batchSetting') }}</span>
              </button>
            </div>
            <p class="pc-hint">
              {{ t('prize.batchHint') }}
            </p>
          </section>

          <!-- ---- 分组 4：进度与状态（原「已抽取」复选框的位置） ---- -->
          <section class="pc-group pc-group--status">
            <h2 class="pc-group__title">
              {{ t('prize.groupProgress') }}
            </h2>
            <div class="pc-status">
              <div class="pc-status__progress">
                <div class="pc-status__meta">
                  <span>{{ t('prize.progress', { used: item.isUsedCount, total: item.count }) }}</span>
                  <span class="pc-status__percent">{{ percent(item) }}%</span>
                </div>
                <div
                  class="pc-track"
                  role="progressbar"
                  :aria-valuenow="toNumber(item.isUsedCount)"
                  :aria-valuemin="0"
                  :aria-valuemax="toNumber(item.count)"
                  :aria-label="t('prize.progress', { used: item.isUsedCount, total: item.count })"
                >
                  <span class="pc-track__fill" :style="{ width: `${percent(item)}%` }" />
                </div>
              </div>
              <div class="pc-status__action">
                <button type="button" class="pc-btn pc-btn--outline pc-btn--sm" @click="onToggleStatus(item)">
                  <Undo2 v-if="item.isUsed" :size="14" />
                  <Check v-else :size="14" />
                  <span>{{ item.isUsed ? t('prize.unmarkDone') : t('prize.markDone') }}</span>
                </button>
                <p class="pc-hint">
                  {{ t('prize.statusHint') }}
                </p>
              </div>
            </div>
          </section>
        </div>
      </article>
    </VueDraggable>

    <!-- ============ 空状态 ============ -->
    <div v-if="!prizeList.length" class="pc-empty">
      <div class="pc-empty__icon">
        <Trophy :size="22" />
      </div>
      <h2 class="pc-empty__title">
        {{ t('prize.emptyTitle') }}
      </h2>
      <p class="pc-empty__desc">
        {{ t('prize.emptyDesc') }}
      </p>
      <button type="button" class="pc-btn pc-btn--primary" @click="onAddPrize">
        <Plus :size="14" />{{ t('prize.emptyAction') }}
      </button>
    </div>

    <!-- ============ 危险操作确认弹窗 ============ -->
    <dialog
      ref="confirmRef"
      class="pc-confirm"
      @cancel.prevent="cancelConfirm"
      @click="onBackdropClick"
    >
      <div class="pc-confirm__box">
        <div class="pc-confirm__icon" :class="{ 'pc-confirm__icon--danger': confirmTone === 'danger' }">
          <TriangleAlert :size="18" />
        </div>
        <div class="pc-confirm__content">
          <h2 class="pc-confirm__title">
            {{ t('prize.confirmTitle') }}
          </h2>
          <p class="pc-confirm__desc">
            {{ confirmDesc }}
          </p>
        </div>
        <div class="pc-confirm__actions">
          <button type="button" class="pc-btn pc-btn--ghost" @click="cancelConfirm">
            {{ t('button.cancel') }}
          </button>
          <button
            type="button"
            class="pc-btn"
            :class="confirmTone === 'danger' ? 'pc-btn--danger-solid' : 'pc-btn--primary'"
            @click="runConfirm"
          >
            {{ t('button.confirm') }}
          </button>
        </div>
      </div>
    </dialog>

    <EditSeparateDialog
      :total-number="selectedPrize?.count"
      :separated-number="selectedPrize?.separateCount.countList"
      @submit-data="submitData"
    />
  </div>
</template>

<style scoped>
/* ============================================================
   奖项配置页设计令牌（Design Tokens）
   基于 daisyUI 语义变量，自动适配明 / 暗主题
   ============================================================ */
.prize-config {
    --pc-text: var(--color-base-content, #1f2937);
    --pc-muted: color-mix(in oklab, var(--color-base-content, #1f2937) 58%, transparent);
    --pc-faint: color-mix(in oklab, var(--color-base-content, #1f2937) 38%, transparent);
    --pc-surface: var(--color-base-100, #ffffff);
    --pc-surface-soft: color-mix(in oklab, var(--color-base-200, #f3f4f6) 55%, var(--color-base-100, #ffffff));
    --pc-border: color-mix(in oklab, var(--color-base-content, #1f2937) 14%, transparent);
    --pc-border-strong: color-mix(in oklab, var(--color-base-content, #1f2937) 26%, transparent);
    --pc-primary: var(--color-primary, #570df8);
    --pc-primary-content: var(--color-primary-content, #ffffff);
    --pc-primary-soft: color-mix(in oklab, var(--color-primary, #570df8) 12%, var(--color-base-100, #ffffff));
    --pc-danger: var(--color-error, #ef4444);
    --pc-danger-soft: color-mix(in oklab, var(--color-error, #ef4444) 10%, var(--color-base-100, #ffffff));
    --pc-success: var(--color-success, #16a34a);
    --pc-success-soft: color-mix(in oklab, var(--color-success, #16a34a) 12%, var(--color-base-100, #ffffff));
    --pc-warning: var(--color-warning, #f59e0b);

    --pc-space-1: 2px;
    --pc-space-2: 6px;
    --pc-space-3: 8px;
    --pc-space-4: 12px;
    --pc-space-5: 14px;
    --pc-space-6: 16px;
    --pc-space-8: 20px;
    --pc-radius-sm: 5px;
    --pc-radius-md: 8px;
    --pc-radius-lg: 10px;
    --pc-shadow-sm: 0 1px 2px rgb(0 0 0 / 0.05);
    --pc-shadow-md: 0 6px 18px rgb(0 0 0 / 0.09);
    --pc-transition: 160ms ease;

    box-sizing: border-box;
    max-width: 1280px;
    margin: 0 auto;
    padding: var(--pc-space-4) var(--pc-space-5) 32px;
    color: var(--pc-text);
    font-size: 13px;
}

.prize-config *,
.prize-config *::before,
.prize-config *::after {
    box-sizing: border-box;
}

/* ---------------- 通用按钮 ---------------- */
.pc-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--pc-space-2);
    min-height: 32px;
    padding: 0 var(--pc-space-3);
    border: 1px solid transparent;
    border-radius: var(--pc-radius-sm);
    background: transparent;
    color: var(--pc-text);
    font: inherit;
    font-weight: 500;
    line-height: 1.2;
    white-space: nowrap;
    cursor: pointer;
    user-select: none;
    transition: background-color var(--pc-transition), border-color var(--pc-transition),
        box-shadow var(--pc-transition), transform var(--pc-transition);
}

.pc-btn:focus-visible,
.pc-drag:focus-visible,
.pc-input:focus-visible,
.pc-select:focus-visible,
.pc-switch__input:focus-visible + .pc-switch__track {
    outline: 2px solid var(--pc-primary);
    outline-offset: 2px;
}

.pc-btn:active {
    transform: translateY(1px);
}

.pc-btn--sm {
    min-height: 28px;
    padding: 0 var(--pc-space-2);
    font-size: 12px;
}

.pc-btn--primary {
    background: var(--pc-primary);
    color: var(--pc-primary-content);
    box-shadow: var(--pc-shadow-sm);
}

.pc-btn--primary:hover {
    filter: brightness(1.08);
    box-shadow: var(--pc-shadow-md);
}

.pc-btn--outline {
    border-color: var(--pc-border-strong);
    background: var(--pc-surface);
}

.pc-btn--outline:hover {
    border-color: var(--pc-primary);
    background: var(--pc-primary-soft);
    color: var(--pc-primary);
}

.pc-btn--ghost:hover {
    background: var(--pc-surface-soft);
}

.pc-btn--danger {
    color: var(--pc-danger);
}

.pc-btn--danger:hover {
    background: var(--pc-danger-soft);
}

.pc-btn--danger-solid {
    background: var(--pc-danger);
    color: #fff;
}

.pc-btn--danger-solid:hover {
    filter: brightness(1.08);
}

/* ---------------- 页头 ---------------- */
.pc-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--pc-space-4);
    flex-wrap: wrap;
}

.pc-title {
    margin: 0;
    font-size: 18px;
    font-weight: 650;
    letter-spacing: -0.01em;
    line-height: 1.3;
}

.pc-subtitle {
    margin: var(--pc-space-1) 0 0;
    max-width: 620px;
    color: var(--pc-muted);
    font-size: 12px;
    line-height: 1.5;
}

.pc-actions {
    display: flex;
    align-items: center;
    gap: var(--pc-space-2);
    flex-wrap: wrap;
}

/* ---------------- 提示条 ---------------- */
.pc-notice {
    display: flex;
    align-items: flex-start;
    gap: var(--pc-space-2);
    margin-top: var(--pc-space-3);
    padding: var(--pc-space-2) var(--pc-space-3);
    border: 1px solid color-mix(in oklab, var(--pc-warning) 30%, transparent);
    border-radius: var(--pc-radius-md);
    background: color-mix(in oklab, var(--pc-warning) 9%, var(--pc-surface));
    color: var(--pc-text);
    font-size: 12px;
    line-height: 1.5;
}

.pc-notice__icon {
    flex: 0 0 auto;
    margin-top: 1px;
    color: var(--pc-warning);
}

.pc-summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--pc-space-4);
    margin: var(--pc-space-3) 0 var(--pc-space-2);
    padding-bottom: var(--pc-space-2);
    border-bottom: 1px solid var(--pc-border);
    font-size: 12px;
}

.pc-summary__text {
    font-weight: 600;
}

.pc-summary__hint {
    display: inline-flex;
    align-items: center;
    gap: var(--pc-space-1);
    color: var(--pc-faint);
    font-size: 11px;
}

/* ---------------- 卡片列表 ---------------- */
.pc-list {
    display: flex;
    flex-direction: column;
    gap: var(--pc-space-2);
    margin: 0;
    padding: 0;
    list-style: none;
}

.pc-card {
    position: relative;
    overflow: hidden;
    border: 1px solid var(--pc-border);
    border-radius: var(--pc-radius-md);
    background: var(--pc-surface);
    transition: box-shadow var(--pc-transition), border-color var(--pc-transition);
}

.pc-card:hover {
    border-color: var(--pc-border-strong);
}

.pc-card--expanded {
    border-radius: var(--pc-radius-lg);
    box-shadow: var(--pc-shadow-md);
}

.pc-card--current {
    border-color: color-mix(in oklab, var(--pc-primary) 55%, transparent);
}

.pc-card--current::before {
    content: '';
    position: absolute;
    inset: 0 auto 0 0;
    width: 3px;
    background: var(--pc-primary);
}

.pc-card__head {
    display: flex;
    align-items: center;
    gap: var(--pc-space-2);
    min-height: 44px;
    padding: var(--pc-space-1) var(--pc-space-3);
}

.pc-card--expanded .pc-card__head {
    border-bottom: 1px solid var(--pc-border);
    background: var(--pc-surface-soft);
}

.pc-drag {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    width: 28px;
    height: 28px;
    padding: 0;
    border: 1px solid var(--pc-border);
    border-radius: var(--pc-radius-sm);
    background: var(--pc-surface);
    color: var(--pc-muted);
    cursor: grab;
    transition: color var(--pc-transition), border-color var(--pc-transition), background-color var(--pc-transition);
}

.pc-drag:hover {
    border-color: var(--pc-primary);
    color: var(--pc-primary);
}

.pc-drag:active {
    cursor: grabbing;
}

.pc-card__identity {
    display: flex;
    align-items: baseline;
    gap: var(--pc-space-2);
    min-width: 0;
    flex: 1 1 auto;
}

.pc-index {
    flex: 0 0 auto;
    color: var(--pc-faint);
    font-size: 11px;
    font-variant-numeric: tabular-nums;
}

.pc-card__name {
    overflow: hidden;
    flex: 0 1 auto;
    font-size: 14px;
    font-weight: 650;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-shadow: 0 1px 0 color-mix(in oklab, var(--pc-text) 12%, transparent);
}

.pc-card__goods {
    overflow: hidden;
    flex: 0 1 auto;
    color: var(--pc-muted);
    font-size: 12px;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.pc-card__count {
    flex: 0 0 auto;
    padding: 0 var(--pc-space-1);
    color: var(--pc-muted);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
}

.pc-badges {
    display: flex;
    align-items: center;
    gap: var(--pc-space-1);
    flex: 0 0 auto;
}

.pc-badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 20px;
    padding: 0 8px;
    border: 1px solid var(--pc-border);
    border-radius: 999px;
    background: var(--pc-surface);
    color: var(--pc-muted);
    font-size: 11px;
    font-weight: 500;
    white-space: nowrap;
}

.pc-dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: currentColor;
}

.pc-badge--current {
    border-color: color-mix(in oklab, var(--pc-primary) 35%, transparent);
    background: var(--pc-primary-soft);
    color: var(--pc-primary);
}

.pc-badge--done {
    border-color: color-mix(in oklab, var(--pc-success) 35%, transparent);
    background: var(--pc-success-soft);
    color: var(--pc-success);
}

.pc-badge--drawing {
    border-color: color-mix(in oklab, var(--pc-warning) 40%, transparent);
    background: color-mix(in oklab, var(--pc-warning) 10%, var(--pc-surface));
    color: var(--pc-warning);
}

.pc-card__delete {
    flex: 0 0 auto;
}

/* ---------------- 分组与表单网格 ---------------- */
.pc-card__body {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--pc-space-3) var(--pc-space-5);
    padding: var(--pc-space-3) var(--pc-space-4) var(--pc-space-3);
}

.pc-group {
    min-width: 0;
}

.pc-group--status {
    min-width: 0;
}

.pc-group__title {
    display: flex;
    align-items: center;
    gap: var(--pc-space-2);
    margin: 0 0 var(--pc-space-2);
    color: var(--pc-muted);
    font-size: 11px;
    font-weight: 650;
    letter-spacing: 0.04em;
    text-transform: uppercase;
}

.pc-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
    gap: var(--pc-space-2);
}

.pc-field {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
    min-width: 0;
}

.pc-label {
    color: var(--pc-muted);
    font-size: 11px;
    font-weight: 500;
    line-height: 1.4;
}

.pc-input,
.pc-select {
    width: 100%;
    min-height: 32px;
    padding: 0 var(--pc-space-2);
    border: 1px solid var(--pc-border-strong);
    border-radius: var(--pc-radius-sm);
    background: var(--pc-surface);
    color: var(--pc-text);
    font: inherit;
    font-size: 12px;
    transition: border-color var(--pc-transition), box-shadow var(--pc-transition);
}

.pc-input::placeholder {
    color: var(--pc-faint);
}

.pc-input:hover,
.pc-select:hover {
    border-color: var(--pc-muted);
}

.pc-input:focus,
.pc-select:focus {
    border-color: var(--pc-primary);
    outline: none;
    box-shadow: 0 0 0 3px color-mix(in oklab, var(--pc-primary) 18%, transparent);
}

.pc-select {
    cursor: pointer;
    text-overflow: ellipsis;
}

.pc-hint {
    margin: 0;
    color: var(--pc-faint);
    font-size: 11px;
    line-height: 1.4;
}

/* 颜色选择器：点击区域 = 色块本身 */
.pc-color {
    display: flex;
    align-items: center;
    gap: var(--pc-space-2);
    width: 100%;
    min-height: 32px;
}

.pc-color__value {
    overflow: hidden;
    color: var(--pc-muted);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.pc-color :deep(.vc-color-wrap) {
    width: 32px !important;
    height: 32px !important;
    margin: 0 !important;
    border: 1px solid var(--pc-border-strong);
    border-radius: var(--pc-radius-sm);
    box-shadow: none;
    cursor: pointer;
    transition: border-color var(--pc-transition);
}

.pc-color :deep(.vc-color-wrap:hover) {
    border-color: var(--pc-primary);
}

/* 开关：点击区域 = 轨道 + 文案，不再铺满整行 */
.pc-switch {
    display: inline-flex;
    align-items: center;
    gap: var(--pc-space-2);
    min-height: 32px;
    padding: 0 var(--pc-space-1);
    cursor: pointer;
    user-select: none;
}

.pc-switch__input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
}

.pc-switch__track {
    position: relative;
    display: inline-block;
    flex: 0 0 auto;
    width: 34px;
    height: 20px;
    border-radius: 999px;
    background: color-mix(in oklab, var(--pc-text) 22%, transparent);
    transition: background-color var(--pc-transition);
}

.pc-switch__thumb {
    position: absolute;
    top: 3px;
    left: 3px;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 1px 3px rgb(0 0 0 / 0.25);
    transition: transform var(--pc-transition);
}

.pc-switch__input:checked + .pc-switch__track {
    background: var(--pc-primary);
}

.pc-switch__input:checked + .pc-switch__track .pc-switch__thumb {
    transform: translateX(14px);
}

.pc-switch__text {
    color: var(--pc-muted);
    font-size: 12px;
}

/* ---------------- 分批设置 ---------------- */
.pc-batch {
    display: flex;
    align-items: center;
    gap: var(--pc-space-2);
    flex-wrap: wrap;
}

.pc-batch__list {
    display: flex;
    align-items: center;
    gap: var(--pc-space-2);
    flex: 1 1 auto;
    flex-wrap: wrap;
    min-height: 28px;
}

.pc-chip {
    position: relative;
    display: inline-flex;
    align-items: center;
    overflow: hidden;
    height: 24px;
    padding: 0 8px;
    border: 1px solid var(--pc-border);
    border-radius: var(--pc-radius-sm);
    background: var(--pc-surface-soft);
    font-size: 11px;
    white-space: nowrap;
}

.pc-chip__fill {
    position: absolute;
    inset: 0 auto 0 0;
    background: var(--pc-primary-soft);
}

.pc-chip__label {
    position: relative;
    z-index: 1;
}

.pc-batch__count,
.pc-batch__empty {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: var(--pc-faint);
    font-size: 11px;
}

.pc-batch > .pc-btn {
    flex: 0 0 auto;
}

/* ---------------- 抽取进度与状态 ---------------- */
.pc-status {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: var(--pc-space-2);
}

.pc-status__progress {
    min-width: 0;
}

.pc-status__meta {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--pc-space-3);
    margin-bottom: var(--pc-space-1);
    font-size: 12px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
}

.pc-status__percent {
    color: var(--pc-muted);
    font-size: 11px;
}

.pc-track {
    overflow: hidden;
    height: 6px;
    border-radius: 999px;
    background: var(--pc-surface-soft);
    box-shadow: inset 0 0 0 1px var(--pc-border);
}

.pc-track__fill {
    display: block;
    height: 100%;
    border-radius: 999px;
    background: var(--pc-primary);
    transition: width var(--pc-transition);
}

.pc-status__action {
    display: flex;
    align-items: center;
    gap: var(--pc-space-2);
    flex-wrap: wrap;
}

/* ---------------- 空状态 ---------------- */
.pc-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--pc-space-2);
    padding: 32px var(--pc-space-5);
    border: 1px dashed var(--pc-border-strong);
    border-radius: var(--pc-radius-lg);
    background: var(--pc-surface-soft);
    text-align: center;
}

.pc-empty__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: var(--pc-primary-soft);
    color: var(--pc-primary);
}

.pc-empty__title {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
}

.pc-empty__desc {
    margin: 0 0 var(--pc-space-1);
    color: var(--pc-muted);
    font-size: 12px;
}

/* ---------------- 确认弹窗 ---------------- */
.pc-confirm {
    position: fixed;
    inset: 0;
    width: min(400px, calc(100vw - 32px));
    height: fit-content;
    margin: auto;
    padding: 0;
    border: 1px solid var(--pc-border);
    border-radius: var(--pc-radius-lg);
    background: var(--pc-surface);
    color: var(--pc-text);
    box-shadow: var(--pc-shadow-md);
}

.pc-confirm::backdrop {
    background: rgb(0 0 0 / 0.45);
    backdrop-filter: blur(2px);
}

.pc-confirm__box {
    padding: var(--pc-space-4);
}

.pc-confirm__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    margin-bottom: var(--pc-space-3);
    border-radius: var(--pc-radius-md);
    background: var(--pc-primary-soft);
    color: var(--pc-primary);
}

.pc-confirm__icon--danger {
    background: var(--pc-danger-soft);
    color: var(--pc-danger);
}

.pc-confirm__title {
    margin: 0 0 var(--pc-space-1);
    font-size: 15px;
    font-weight: 650;
}

.pc-confirm__desc {
    margin: 0;
    color: var(--pc-muted);
    font-size: 12px;
    line-height: 1.5;
}

.pc-confirm__actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--pc-space-2);
    margin-top: var(--pc-space-4);
}

/* ---------------- 响应式 ---------------- */
@media (max-width: 900px) {
    .prize-config {
        padding: var(--pc-space-3) var(--pc-space-3) 32px;
    }

    .pc-card__body {
        grid-template-columns: minmax(0, 1fr);
        gap: var(--pc-space-3);
    }

    .pc-status {
        gap: var(--pc-space-3);
    }

    .pc-card__head {
        flex-wrap: wrap;
    }
}

@media (max-width: 560px) {
    .pc-actions {
        width: 100%;
    }

    .pc-actions .pc-btn {
        flex: 1 1 auto;
    }

    .pc-index,
    .pc-card__goods,
    .pc-card__delete span {
        display: none;
    }
}

@media (prefers-reduced-motion: reduce) {
    .prize-config *,
    .prize-config *::before,
    .prize-config *::after {
        transition-duration: 0.01ms !important;
        animation-duration: 0.01ms !important;
    }
}
</style>
