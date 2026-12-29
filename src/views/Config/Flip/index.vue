<script setup lang='ts'>
import type { FlipCard } from '@/store/flipLottery'
import {
    ArrowLeft,
    ArrowRight,
    RotateCcw,
    Settings2,
    Shuffle,
    Trophy,
} from 'lucide-vue-next'
import { storeToRefs } from 'pinia'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import back1 from '@/assets/images/flip-cards/back-1.png'
import back2 from '@/assets/images/flip-cards/back-2.png'
import back3 from '@/assets/images/flip-cards/back-3.png'
import back4 from '@/assets/images/flip-cards/back-4.png'
import back5 from '@/assets/images/flip-cards/back-5.png'
import back6 from '@/assets/images/flip-cards/back-6.png'
import back7 from '@/assets/images/flip-cards/back-7.png'
import back8 from '@/assets/images/flip-cards/back-8.png'
import cardFront from '@/assets/images/flip-cards/front.png'
import useStore from '@/store'

const CARD_BACKS = [back1, back2, back3, back4, back5, back6, back7, back8]

const { flipLottery } = useStore()
const { rounds } = storeToRefs(flipLottery)
const { t } = useI18n()
const router = useRouter()

const currentRoundId = ref<string>(rounds.value[0]?.id ?? '')
const flippedIds = ref<string[]>([])
const justFlippedId = ref<string | null>(null)
const isShuffling = ref(false)
const gridRef = ref<HTMLElement | null>(null)
let popTimer: ReturnType<typeof setTimeout> | null = null
let shuffleTimer: ReturnType<typeof setTimeout> | null = null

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
onUnmounted(() => {
    document.removeEventListener('keydown', onGlobalKeydown)
    if (popTimer)
        clearTimeout(popTimer)
    if (shuffleTimer)
        clearTimeout(shuffleTimer)
})

/** ---------- 派生状态 ---------- */
const currentRoundIndex = computed(() => Math.max(0, rounds.value.findIndex(round => round.id === currentRoundId.value)))
const currentRound = computed(() => rounds.value[currentRoundIndex.value] ?? rounds.value[0] ?? { id: '', name: '', cards: [] })
const cards = computed<FlipCard[]>(() => currentRound.value?.cards ?? [])
const flippedCount = computed(() => cards.value.filter(card => flippedIds.value.includes(card.id)).length)
const allRevealed = computed(() => cards.value.length > 0 && flippedCount.value === cards.value.length)
const currentRoundName = computed(() => currentRound.value?.name || t('flip.roundLabel', { index: currentRoundIndex.value + 1 }))

function displayAmount(value: number) {
    return Number(value || 0).toLocaleString('zh-CN', { maximumFractionDigits: 2 })
}
function backImage(index: number) {
    return CARD_BACKS[index % CARD_BACKS.length]
}
function isFlipped(cardId: string) {
    return flippedIds.value.includes(cardId)
}

/** 轮次 / 卡牌数量变化时，重置当前翻牌状态 */
watch(() => rounds.value.map(round => round.id), (ids) => {
    if (!ids.includes(currentRoundId.value))
        currentRoundId.value = ids[0] ?? ''
})
watch(() => `${currentRound.value?.id ?? ''}:${cards.value.length}`, () => {
    flippedIds.value = []
    justFlippedId.value = null
})

/** ---------- 操作 ---------- */
function flipCard(card: FlipCard) {
    if (isShuffling.value || isFlipped(card.id))
        return
    flippedIds.value = [...flippedIds.value, card.id]
    justFlippedId.value = card.id
    if (popTimer)
        clearTimeout(popTimer)
    popTimer = setTimeout(() => {
        justFlippedId.value = null
    }, 1000)
}
function selectRound(roundId: string) {
    currentRoundId.value = roundId
}
function switchRound(index: number) {
    const target = rounds.value[index]
    if (target)
        currentRoundId.value = target.id
}
function onShuffle() {
    if (isShuffling.value || !currentRound.value)
        return

    const grid = gridRef.value
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    const beforeRects = new Map<string, DOMRect>()
    if (grid && !reduceMotion) {
        grid.querySelectorAll<HTMLElement>('.flip-card').forEach((el) => {
            const id = el.dataset.cardId
            if (id)
                beforeRects.set(id, el.getBoundingClientRect())
        })
    }

    flipLottery.shuffleRound(currentRound.value.id)
    flippedIds.value = []
    justFlippedId.value = null
    if (popTimer)
        clearTimeout(popTimer)

    if (!grid || reduceMotion || beforeRects.size === 0)
        return

    isShuffling.value = true
    nextTick(() => {
        const elements = Array.from(grid.querySelectorAll<HTMLElement>('.flip-card'))
        const duration = 560
        const stagger = Math.min(45, 320 / Math.max(1, elements.length))
        elements.forEach((el, index) => {
            const before = beforeRects.get(el.dataset.cardId ?? '')
            const after = el.getBoundingClientRect()
            if (!before)
                return
            const dx = before.left - after.left
            const dy = before.top - after.top
            const lift = ((index % 2 === 0) ? -1 : 1) * 26
            el.animate([
                { transform: `translate(${dx}px, ${dy}px) rotate(0deg) scale(1)`, offset: 0 },
                { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 34}px) rotate(${lift}deg) scale(1.06)`, offset: 0.45 },
                { transform: 'translate(0, 0) rotate(0deg) scale(1)', offset: 1 },
            ], {
                duration,
                delay: index * stagger,
                easing: 'cubic-bezier(0.25, 0.8, 0.25, 1)',
                fill: 'backwards',
            })
        })
        if (shuffleTimer)
            clearTimeout(shuffleTimer)
        shuffleTimer = setTimeout(() => {
            isShuffling.value = false
        }, duration + stagger * elements.length)
    })
}
function onResetRound() {
    requestConfirm(t('flip.confirmResetRound'), () => {
        flippedIds.value = []
        justFlippedId.value = null
    })
}
function goConfig() {
    router.push('/log-lottery/config/flip')
}
</script>

<template>
  <div class="flip-page">
    <!-- ============ 页头 ============ -->
    <header class="flip-header">
      <div class="flip-header__text">
        <h1 class="flip-header__title">
          {{ t('flip.title') }}
        </h1>
        <p class="flip-header__subtitle">
          {{ t('flip.subtitle') }}
        </p>
      </div>
      <div class="flip-header__actions">
        <button type="button" class="flip-btn" @click="goConfig">
          <Settings2 :size="15" />
          <span>{{ t('flip.configMode') }}</span>
        </button>
        <button type="button" class="flip-btn" :disabled="isShuffling" @click="onShuffle">
          <Shuffle :size="15" :class="{ 'flip-shuffle-icon--spinning': isShuffling }" />
          <span>{{ t('flip.shuffle') }}</span>
        </button>
        <button type="button" class="flip-btn" @click="onResetRound">
          <RotateCcw :size="15" />
          <span>{{ t('flip.resetRound') }}</span>
        </button>
      </div>
    </header>

    <!-- ============ 轮次切换 ============ -->
    <nav class="flip-rounds" aria-label="rounds">
      <button
        v-for="(round, index) in rounds"
        :key="round.id"
        type="button"
        class="flip-rounds__item"
        :class="{ 'flip-rounds__item--active': round.id === currentRound?.id }"
        @click="selectRound(round.id)"
      >
        {{ round.name || t('flip.roundLabel', { index: index + 1 }) }}
      </button>
    </nav>

    <!-- ============ 翻牌舞台 ============ -->
    <div class="flip-stage">
      <div class="flip-stage__meta">
        <span class="flip-stage__round">{{ currentRoundName }}</span>
        <span>{{ t('flip.roundProgress', { flipped: flippedCount, total: cards.length }) }}</span>
      </div>

      <div ref="gridRef" class="flip-grid">
        <button
          v-for="(card, index) in cards"
          :key="card.id"
          type="button"
          class="flip-card"
          :data-card-id="card.id"
          :class="{
            'flip-card--flipped': isFlipped(card.id),
            'flip-card--pop': justFlippedId === card.id,
          }"
          :disabled="isFlipped(card.id) || isShuffling"
          :aria-label="isFlipped(card.id) ? `¥${displayAmount(card.amount)}` : t('flip.clickToFlip')"
          @click="flipCard(card)"
        >
          <span class="flip-card__inner">
            <span class="flip-card__face flip-card__face--back">
              <img :src="backImage(index)" :alt="t('flip.clickToFlip')" draggable="false">
            </span>
            <span class="flip-card__face flip-card__face--front">
              <img :src="cardFront" alt="" draggable="false">
              <span v-if="isFlipped(card.id)" class="flip-card__amount">¥{{ displayAmount(card.amount) }}</span>
            </span>
          </span>
        </button>
      </div>

      <div class="flip-stage__footer">
        <p v-if="allRevealed" class="flip-stage__done">
          <Trophy :size="16" />
          {{ t('flip.allRevealed') }}
        </p>
        <div class="flip-stage__nav">
          <button type="button" class="flip-btn" :disabled="currentRoundIndex === 0" @click="switchRound(currentRoundIndex - 1)">
            <ArrowLeft :size="15" />
            <span>{{ t('flip.prevRound') }}</span>
          </button>
          <button type="button" class="flip-btn flip-btn--gold" :disabled="currentRoundIndex >= rounds.length - 1" @click="switchRound(currentRoundIndex + 1)">
            <span>{{ t('flip.nextRound') }}</span>
            <ArrowRight :size="15" />
          </button>
        </div>
      </div>
    </div>

    <!-- ============ 确认弹窗 ============ -->
    <dialog
      ref="confirmRef"
      class="flip-confirm"
      @cancel.prevent="cancelConfirm"
      @click="onBackdropClick"
    >
      <div class="flip-confirm__box">
        <div class="flip-confirm__icon">
          <RotateCcw :size="18" />
        </div>
        <p class="flip-confirm__desc">
          {{ confirmDesc }}
        </p>
        <div class="flip-confirm__actions">
          <button type="button" class="flip-btn" @click="cancelConfirm">
            {{ t('button.cancel') }}
          </button>
          <button type="button" class="flip-btn flip-btn--gold" @click="runConfirm">
            {{ t('button.confirm') }}
          </button>
        </div>
      </div>
    </dialog>
  </div>
</template>

<style scoped>
.flip-page {
    box-sizing: border-box;
    min-height: 100%;
    padding: 24px 40px 40px;
    background:
        radial-gradient(circle at 50% -10%, rgb(220 38 38 / 0.55), transparent 55%),
        radial-gradient(circle at 100% 100%, rgb(180 83 9 / 0.25), transparent 40%),
        linear-gradient(160deg, #8e0c0c 0%, #6b0707 55%, #4d0505 100%);
    color: #fff7e6;
    font-size: 14px;
}

.flip-page *,
.flip-page *::before,
.flip-page *::after {
    box-sizing: border-box;
}

/* ---------------- 按钮 ---------------- */
.flip-btn {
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
    transition: background-color 160ms ease, border-color 160ms ease, transform 160ms ease;
}

.flip-btn:hover:not(:disabled) {
    border-color: #fcd34d;
    background: rgb(253 224 145 / 0.18);
}

.flip-btn:active:not(:disabled) {
    transform: translateY(1px);
}

.flip-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
}

.flip-btn--active,
.flip-btn--gold {
    border-color: #fcd34d;
    background: linear-gradient(180deg, #fde68a, #f59e0b);
    color: #5c0707;
    font-weight: 650;
}

.flip-btn--active:hover:not(:disabled),
.flip-btn--gold:hover:not(:disabled) {
    background: linear-gradient(180deg, #fef08a, #fbbf24);
}

.flip-btn--danger {
    border-color: rgb(252 165 165 / 0.5);
    color: #fecaca;
}

.flip-btn--danger:hover:not(:disabled) {
    border-color: #fca5a5;
    background: rgb(239 68 68 / 0.25);
}

.flip-btn--danger-solid {
    border-color: #dc2626;
    background: #dc2626;
    color: #fff;
}

.flip-shuffle-icon--spinning {
    animation: shuffle-icon-spin 600ms ease-in-out infinite;
}

@keyframes shuffle-icon-spin {
    0% {
        transform: rotate(0deg) scale(1);
    }
    50% {
        transform: rotate(180deg) scale(1.18);
    }
    100% {
        transform: rotate(360deg) scale(1);
    }
}

/* ---------------- 页头 ---------------- */
.flip-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
}

.flip-header__title {
    margin: 0;
    color: #fde68a;
    font-size: 20px;
    font-weight: 750;
    letter-spacing: 0.04em;
}

.flip-header__subtitle {
    margin: 4px 0 0;
    color: rgb(255 247 230 / 0.75);
    font-size: 12px;
}

.flip-header__actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
}

/* ---------------- 轮次标签 ---------------- */
.flip-rounds {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 14px;
    flex-wrap: wrap;
}

.flip-rounds__item,
.flip-rounds__add {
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
    transition: all 160ms ease;
}

.flip-rounds__item:hover,
.flip-rounds__add:hover {
    border-color: #fcd34d;
    color: #fde68a;
}

.flip-rounds__item--active {
    border-color: #fcd34d;
    background: rgb(253 224 145 / 0.2);
    color: #fde68a;
    font-weight: 650;
}

.flip-rounds__add {
    border-style: dashed;
}

/* ---------------- 翻牌舞台 ---------------- */
.flip-stage {
    position: relative;
    margin-top: 18px;
    padding: 20px 28px 24px;
    border: 1px solid rgb(253 224 145 / 0.28);
    border-radius: 14px;
    background:
        radial-gradient(circle at 50% 0%, rgb(220 38 38 / 0.5), transparent 60%),
        linear-gradient(180deg, rgb(110 8 8 / 0.75), rgb(70 4 4 / 0.85));
    box-shadow: inset 0 0 60px rgb(0 0 0 / 0.35), 0 12px 40px rgb(0 0 0 / 0.25);
}

.flip-stage__meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 14px;
    color: rgb(255 247 230 / 0.72);
    font-size: 12px;
    flex-wrap: wrap;
}

.flip-stage__round {
    color: #fde68a;
    font-size: 14px;
    font-weight: 650;
}

.flip-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 20px;
    max-width: 1180px;
    margin: 0 auto;
}

.flip-card {
    display: block;
    width: 100%;
    aspect-ratio: 251 / 352;
    padding: 0;
    border: 0;
    background: transparent;
    perspective: 1200px;
    cursor: pointer;
}

.flip-card:disabled {
    cursor: default;
}

.flip-card__inner {
    position: relative;
    display: block;
    width: 100%;
    height: 100%;
    transform-style: preserve-3d;
    transition: transform 720ms cubic-bezier(0.2, 0.75, 0.2, 1);
}

.flip-card:not(.flip-card--flipped):hover .flip-card__inner {
    transform: translateY(-6px) scale(1.02);
}

.flip-card--flipped .flip-card__inner {
    transform: rotateY(180deg);
}

.flip-card__face {
    position: absolute;
    inset: 0;
    overflow: hidden;
    border-radius: 8px;
    backface-visibility: hidden;
    box-shadow: 0 10px 26px rgb(0 0 0 / 0.4);
}

.flip-card__face img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    user-select: none;
}

.flip-card__face--back {
    border: 1px solid rgb(253 224 145 / 0.35);
}

.flip-card__face--front {
    transform: rotateY(180deg);
    border: 1px solid #d6b98c;
    background: #f2f2f2;
}

.flip-card__amount {
    position: absolute;
    top: 65%;
    right: 6%;
    left: 6%;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 16%;
    color: #b91c1c;
    font-size: clamp(20px, 2.6vw, 36px);
    font-weight: 900;
    letter-spacing: 0.01em;
    font-variant-numeric: tabular-nums;
    text-shadow: 0 1px 0 rgb(255 255 255 / 0.8);
}

.flip-card--pop .flip-card__amount {
    animation: amount-pop 500ms 380ms both;
}

@keyframes amount-pop {
    0% {
        opacity: 0;
        transform: scale(0.65);
    }
    60% {
        opacity: 1;
        transform: scale(1.15);
    }
    100% {
        opacity: 1;
        transform: scale(1);
    }
}

.flip-stage__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    max-width: 1180px;
    margin: 16px auto 0;
    flex-wrap: wrap;
}

.flip-stage__done {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    color: #fde68a;
    font-size: 13px;
    font-weight: 650;
}

.flip-stage__nav {
    display: flex;
    gap: 8px;
    margin-left: auto;
}

/* ---------------- 确认弹窗 ---------------- */
.flip-confirm {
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

.flip-confirm::backdrop {
    background: rgb(0 0 0 / 0.55);
    backdrop-filter: blur(2px);
}

.flip-confirm__box {
    padding: 18px;
}

.flip-confirm__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    margin-bottom: 10px;
    border-radius: 8px;
    background: rgb(253 224 145 / 0.18);
    color: #fde68a;
}

.flip-confirm__desc {
    margin: 0;
    font-size: 13px;
    line-height: 1.6;
}

.flip-confirm__actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 18px;
}

/* ---------------- 响应式 ---------------- */
@media (max-width: 900px) {
    .flip-page {
        padding: 14px 14px 28px;
    }

    .flip-grid {
        gap: 10px;
    }
}

@media (max-width: 640px) {
    .flip-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .flip-stage {
        padding: 12px;
    }

    .flip-card__amount {
        font-size: 24px;
    }
}

@media (prefers-reduced-motion: reduce) {
    .flip-card__inner {
        transition-duration: 0.01ms;
    }

    .flip-card--pop .flip-card__amount,
    .flip-shuffle-icon--spinning {
        animation: none;
    }
}
</style>
