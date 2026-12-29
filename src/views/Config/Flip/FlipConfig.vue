<script setup lang='ts'>
import type { FlipCard } from '@/store/flipLottery'
import {
    ArrowLeft,
    Coins,
    Plus,
    RotateCcw,
    Shuffle,
    Trash2,
    X,
} from 'lucide-vue-next'
import { storeToRefs } from 'pinia'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import useStore from '@/store'
import { FLIP_MAX_CARDS, FLIP_MIN_CARDS } from '@/store/flipLottery'

const { flipLottery } = useStore()
const { rounds } = storeToRefs(flipLottery)
const { t } = useI18n()
const router = useRouter()

const currentRoundId = ref<string>(rounds.value[0]?.id ?? '')

/** ---------- 二次确认 ---------- */
const confirmRef = ref<HTMLDialogElement | null>(null)
const confirmDesc = ref('')
let pendingAction: (() => void) | null = null

function requestConfirm(desc: string, action: () => void) {
    confirmDesc.value = desc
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
function onGlobalKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && confirmRef.value?.open) {
        event.preventDefault()
        cancelConfirm()
    }
}
onMounted(() => document.addEventListener('keydown', onGlobalKeydown))
onUnmounted(() => document.removeEventListener('keydown', onGlobalKeydown))

/** ---------- 派生状态 ---------- */
const currentRoundIndex = computed(() => Math.max(0, rounds.value.findIndex(round => round.id === currentRoundId.value)))
const currentRound = computed(() => rounds.value[currentRoundIndex.value] ?? rounds.value[0] ?? { id: '', name: '', cards: [] })
const cards = computed<FlipCard[]>(() => currentRound.value.cards)
const currentRoundName = computed(() => currentRound.value.name || t('flip.roundLabel', { index: currentRoundIndex.value + 1 }))

watch(() => rounds.value.map(round => round.id), (ids) => {
    if (!ids.includes(currentRoundId.value))
        currentRoundId.value = ids[0] ?? ''
})

/** ---------- 操作 ---------- */
function onAddRound() {
    flipLottery.addRound()
    currentRoundId.value = rounds.value[rounds.value.length - 1].id
}
function onDeleteRound() {
    const round = currentRound.value
    if (rounds.value.length <= 1)
        return
    requestConfirm(t('flip.confirmDeleteRound', { name: currentRoundName.value }), () => {
        const index = currentRoundIndex.value
        flipLottery.removeRound(round.id)
        const next = rounds.value[Math.min(index, rounds.value.length - 1)]
        if (next)
            currentRoundId.value = next.id
    })
}
function onCardCountChange(event: Event) {
    const value = Number((event.target as HTMLInputElement).value)
    flipLottery.setCardCount(currentRound.value.id, value)
}
function onAmountChange(card: FlipCard, event: Event) {
    const value = Number((event.target as HTMLInputElement).value)
    flipLottery.setCardAmount(currentRound.value.id, card.id, value)
}
function onResetDefault() {
    requestConfirm(t('flip.confirmResetDefault'), () => {
        flipLottery.resetDefault()
        currentRoundId.value = rounds.value[0]?.id ?? ''
    })
}
function backToPlay() {
    router.push('/log-lottery/flip')
}
</script>

<template>
  <div class="flip-config-page">
    <header class="fcp-header">
      <div>
        <h1 class="fcp-title">
          {{ t('sidebar.flipConfig') }}
        </h1>
        <p class="fcp-subtitle">
          {{ t('flip.configHint') }}
        </p>
      </div>
      <button type="button" class="fcp-btn fcp-btn--gold" @click="backToPlay">
        <ArrowLeft :size="14" />
        <span>{{ t('flip.backToPlay') }}</span>
      </button>
    </header>

    <!-- 轮次切换 -->
    <nav class="fcp-rounds" aria-label="rounds">
      <button
        v-for="(round, index) in rounds"
        :key="round.id"
        type="button"
        class="fcp-rounds__item"
        :class="{ 'fcp-rounds__item--active': round.id === currentRound.id }"
        @click="currentRoundId = round.id"
      >
        {{ round.name || t('flip.roundLabel', { index: index + 1 }) }}
      </button>
      <button type="button" class="fcp-rounds__add" @click="onAddRound">
        <Plus :size="14" />
        <span>{{ t('flip.addRound') }}</span>
      </button>
    </nav>

    <section class="fcp-panel">
      <div class="fcp-panel__head">
        <h2 class="fcp-panel__title">
          <Coins :size="16" />
          {{ currentRoundName }}
        </h2>
        <div class="fcp-panel__tools">
          <label class="fcp-field">
            <span>{{ t('flip.roundName') }}</span>
            <input
              v-model="currentRound.name"
              type="text"
              class="fcp-input fcp-input--text"
              :placeholder="t('flip.roundNamePlaceholder')"
            >
          </label>
          <label class="fcp-field">
            <span>{{ t('flip.cardCount') }}</span>
            <input
              type="number"
              class="fcp-input fcp-input--num"
              :min="FLIP_MIN_CARDS"
              :max="FLIP_MAX_CARDS"
              :value="cards.length"
              @change="onCardCountChange"
            >
          </label>
          <button type="button" class="fcp-btn" @click="flipLottery.shuffleRound(currentRound.id)">
            <Shuffle :size="14" />
            <span>{{ t('flip.shuffle') }}</span>
          </button>
          <button type="button" class="fcp-btn fcp-btn--danger" :disabled="rounds.length <= 1" @click="onDeleteRound">
            <Trash2 :size="14" />
            <span>{{ t('flip.deleteRound') }}</span>
          </button>
          <button type="button" class="fcp-btn" @click="onResetDefault">
            <RotateCcw :size="14" />
            <span>{{ t('flip.resetDefault') }}</span>
          </button>
        </div>
      </div>

      <div class="fcp-grid">
        <div v-for="(card, index) in cards" :key="card.id" class="fcp-card">
          <label :for="`flip-amount-${card.id}`">{{ t('flip.cardLabel', { index: index + 1 }) }}</label>
          <div class="fcp-card__row">
            <input
              :id="`flip-amount-${card.id}`"
              type="number"
              min="0"
              step="1"
              class="fcp-input fcp-input--num"
              :value="card.amount"
              @change="onAmountChange(card, $event)"
            >
            <button
              v-if="cards.length > FLIP_MIN_CARDS"
              type="button"
              class="fcp-icon-btn"
              :aria-label="t('flip.deleteCard')"
              @click="flipLottery.removeCard(currentRound.id, card.id)"
            >
              <X :size="13" />
            </button>
          </div>
        </div>
      </div>
    </section>

    <dialog
      ref="confirmRef"
      class="fcp-confirm"
      @cancel.prevent="cancelConfirm"
      @click="onBackdropClick"
    >
      <div class="fcp-confirm__box">
        <p class="fcp-confirm__desc">
          {{ confirmDesc }}
        </p>
        <div class="fcp-confirm__actions">
          <button type="button" class="fcp-btn" @click="cancelConfirm">
            {{ t('button.cancel') }}
          </button>
          <button type="button" class="fcp-btn fcp-btn--danger-solid" @click="runConfirm">
            {{ t('button.confirm') }}
          </button>
        </div>
      </div>
    </dialog>
  </div>
</template>

<style scoped>
.flip-config-page {
    box-sizing: border-box;
    max-width: 1280px;
    margin: 0 auto;
    padding: 16px 24px 40px;
    color: #fff7e6;
    font-size: 14px;
}

.flip-config-page *,
.flip-config-page *::before,
.flip-config-page *::after {
    box-sizing: border-box;
}

.fcp-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
}

.fcp-title {
    margin: 0;
    color: #fde68a;
    font-size: 20px;
    font-weight: 700;
}

.fcp-subtitle {
    margin: 4px 0 0;
    max-width: 680px;
    color: rgb(255 247 230 / 0.72);
    font-size: 12px;
    line-height: 1.5;
}

.fcp-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 32px;
    padding: 0 12px;
    border: 1px solid rgb(253 224 145 / 0.35);
    border-radius: 6px;
    background: rgb(255 255 255 / 0.08);
    color: #fff7e6;
    font: inherit;
    font-size: 12px;
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;
    transition: background-color 160ms ease, border-color 160ms ease;
}

.fcp-btn:hover:not(:disabled) {
    border-color: #fcd34d;
    background: rgb(253 224 145 / 0.18);
}

.fcp-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
}

.fcp-btn--gold {
    border-color: #fcd34d;
    background: linear-gradient(180deg, #fde68a, #f59e0b);
    color: #5c0707;
    font-weight: 650;
}

.fcp-btn--danger {
    border-color: rgb(252 165 165 / 0.5);
    color: #fecaca;
}

.fcp-btn--danger:hover:not(:disabled) {
    background: rgb(239 68 68 / 0.25);
}

.fcp-btn--danger-solid {
    border-color: #dc2626;
    background: #dc2626;
    color: #fff;
}

.fcp-rounds {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 14px;
    flex-wrap: wrap;
}

.fcp-rounds__item,
.fcp-rounds__add {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-height: 30px;
    padding: 0 12px;
    border: 1px solid rgb(253 224 145 / 0.3);
    border-radius: 999px;
    background: rgb(0 0 0 / 0.18);
    color: rgb(255 247 230 / 0.85);
    font: inherit;
    font-size: 12px;
    cursor: pointer;
}

.fcp-rounds__item:hover,
.fcp-rounds__add:hover {
    border-color: #fcd34d;
    color: #fde68a;
}

.fcp-rounds__item--active {
    border-color: #fcd34d;
    background: rgb(253 224 145 / 0.2);
    color: #fde68a;
    font-weight: 650;
}

.fcp-rounds__add {
    border-style: dashed;
}

.fcp-panel {
    margin-top: 14px;
    padding: 16px;
    border: 1px solid rgb(253 224 145 / 0.35);
    border-radius: 12px;
    background:
        radial-gradient(circle at 50% 0%, rgb(220 38 38 / 0.35), transparent 60%),
        linear-gradient(180deg, rgb(110 8 8 / 0.7), rgb(65 4 4 / 0.85));
    box-shadow: inset 0 0 40px rgb(0 0 0 / 0.25);
}

.fcp-panel__head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
}

.fcp-panel__title {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    color: #fde68a;
    font-size: 14px;
    font-weight: 650;
}

.fcp-panel__tools {
    display: flex;
    align-items: flex-end;
    gap: 10px;
    flex-wrap: wrap;
}

.fcp-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    color: rgb(255 247 230 / 0.75);
    font-size: 11px;
}

.fcp-input {
    height: 32px;
    padding: 0 8px;
    border: 1px solid rgb(253 224 145 / 0.35);
    border-radius: 6px;
    background: rgb(0 0 0 / 0.32);
    color: #fff7e6;
    font: inherit;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    outline: none;
}

.fcp-input:focus {
    border-color: #fcd34d;
    box-shadow: 0 0 0 2px rgb(253 224 145 / 0.2);
}

.fcp-input--text {
    width: 150px;
}

.fcp-input--num {
    width: 92px;
}

.fcp-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
    gap: 8px;
    margin-top: 14px;
}

.fcp-card {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 8px;
    border: 1px solid rgb(253 224 145 / 0.18);
    border-radius: 6px;
    background: rgb(0 0 0 / 0.18);
    color: rgb(255 247 230 / 0.75);
    font-size: 11px;
}

.fcp-card__row {
    display: flex;
    align-items: center;
    gap: 4px;
}

.fcp-card__row .fcp-input--num {
    flex: 1 1 auto;
    min-width: 0;
    width: auto;
}

.fcp-icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 1px solid rgb(252 165 165 / 0.35);
    border-radius: 6px;
    background: rgb(239 68 68 / 0.15);
    color: #fecaca;
    cursor: pointer;
}

.fcp-icon-btn:hover {
    background: rgb(239 68 68 / 0.3);
}

.fcp-confirm {
    position: fixed;
    inset: 0;
    width: min(380px, calc(100vw - 32px));
    height: fit-content;
    margin: auto;
    padding: 0;
    border: 1px solid rgb(253 224 145 / 0.4);
    border-radius: 12px;
    background: #6b0707;
    color: #fff7e6;
    box-shadow: 0 18px 48px rgb(0 0 0 / 0.45);
}

.fcp-confirm::backdrop {
    background: rgb(0 0 0 / 0.55);
    backdrop-filter: blur(2px);
}

.fcp-confirm__box {
    padding: 18px;
}

.fcp-confirm__desc {
    margin: 0;
    font-size: 13px;
    line-height: 1.6;
}

.fcp-confirm__actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 18px;
}

@media (max-width: 900px) {
    .flip-config-page {
        padding: 14px 14px 28px;
    }

    .fcp-panel {
        padding: 12px;
    }
}
</style>
