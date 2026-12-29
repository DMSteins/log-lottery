<script setup lang='ts'>
import type { IPersonConfig } from '@/types/storeType'
import { useWindowSize } from '@vueuse/core'
import { computed } from 'vue'
import { getLuckyCardRule } from '@/hooks/useElement'
import { getPrizeNameColor } from '@/utils/color'

const props = withDefaults(defineProps<{
    visible: boolean
    winners: IPersonConfig[]
    ticketImageUrl: string
    prizeName?: string
    prizeColor?: string
    goodsName?: string
    cardWidth?: number
    cardHeight?: number
    baseCardSize?: { width: number, height: number }
    textSize?: number
}>(), {
    baseCardSize: () => ({ width: 140, height: 200 }),
    textSize: 30,
})

const { width: viewportWidth, height: viewportHeight } = useWindowSize()
const CARD_RATIO = 815 / 394
const GAP = 12
const PADDING = 48

const rule = computed(() => getLuckyCardRule(props.winners.length))
const cols = computed(() => Math.min(rule.value.maxLine, Math.max(1, props.winners.length)))
const rows = computed(() => rule.value.length)

// 中奖券在 3D 场景中的原始 CSS 尺寸（未经过相机透视缩放）
const baseWidth = computed(() => props.baseCardSize.width * rule.value.scale)
const baseHeight = computed(() => props.baseCardSize.height * rule.value.scale)

// 优先使用 3D 中奖券在屏幕上的实际尺寸，保证弹窗卡片与抽奖结果完全一致
const resolvedCardWidth = computed(() => {
    if (props.cardWidth && props.cardWidth > 0)
        return props.cardWidth
    const availableWidth = Math.min(viewportWidth.value - 80, 1520) - (cols.value - 1) * GAP - PADDING
    const availableHeight = Math.max(160, viewportHeight.value - 220) - (rows.value - 1) * GAP - PADDING
    return Math.max(56, Math.min(130, availableWidth / cols.value, availableHeight / rows.value / CARD_RATIO))
})
const resolvedCardHeight = computed(() =>
    props.cardHeight && props.cardHeight > 0 ? props.cardHeight : resolvedCardWidth.value * CARD_RATIO,
)
// 与 3D 相机透视相同的等比缩放，使票面文字、内边距、边框与发光效果一并保持一致
const screenScale = computed(() => resolvedCardWidth.value / baseWidth.value)
const nameFontSize = computed(() => props.textSize * rule.value.scale)
const detailFontSize = computed(() => nameFontSize.value * 0.5)
const gapX = computed(() => resolvedCardWidth.value * 0.2)
const gapY = computed(() => resolvedCardHeight.value * 0.1)

const cardStyle = computed(() => ({
    width: `${baseWidth.value}px`,
    height: `${baseHeight.value}px`,
    fontSize: `${nameFontSize.value}px`,
    transform: `scale(${screenScale.value})`,
    transformOrigin: 'top left',
    backgroundImage: props.ticketImageUrl ? `url("${props.ticketImageUrl.replaceAll('"', '%22')}")` : 'linear-gradient(180deg, #dc2626, #7f1d1d)',
    backgroundSize: '100% 100%',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    backgroundColor: 'rgba(220, 38, 38, 0.08)',
    border: '2px solid #dc2626',
    boxShadow: '0 0 24px rgba(220, 38, 38, 0.9)',
}))
const detailStyle = computed(() => ({ fontSize: `${detailFontSize.value}px` }))
const awardColor = computed(() => getPrizeNameColor(props.prizeColor))
</script>

<template>
  <div v-if="visible && winners.length" class="winner-cards-overlay">
    <div class="winner-cards-panel">
      <div
        class="winner-cards-grid"
        :style="{
          gridTemplateColumns: `repeat(${cols}, ${resolvedCardWidth}px)`,
          gridAutoRows: `${resolvedCardHeight}px`,
          columnGap: `${gapX}px`,
          rowGap: `${gapY}px`,
        }"
      >
        <div
          v-for="winner in winners"
          :key="winner.uuid || `${winner.id}-${winner.uid}`"
          class="winner-card-slot"
        >
          <div class="lucky-element-card ticket-card winner-card" :style="cardStyle">
            <div class="card-id" />
            <div class="card-name">
              {{ winner.name }}
            </div>
            <div class="card-detail" :style="detailStyle">
              <template v-if="winner.department || winner.identity">
                {{ [winner.department, winner.identity].filter(Boolean).join(' · ') }}
                <br>
              </template>
              <span v-if="prizeName" class="award-name" :style="{ color: awardColor }">{{ prizeName }}</span>
              <template v-if="goodsName">
                <br>
                {{ goodsName }}
              </template>
            </div>
            <div class="card-avatar" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.winner-cards-overlay {
    position: fixed;
    inset: 0;
    z-index: 200;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px 16px 100px;
    background: rgb(0 0 0 / 0.55);
    pointer-events: none;
}

.winner-cards-panel {
    max-width: 100%;
    max-height: 100%;
    padding: 20px 24px;
    overflow: auto;
    border: 2px solid rgb(253 224 145 / 0.55);
    border-radius: 16px;
    background: rgb(12 6 9 / 0.8);
    box-shadow: 0 0 0 6px rgb(12 6 9 / 0.3), 0 24px 70px rgb(0 0 0 / 0.6), inset 0 0 50px rgb(253 224 145 / 0.06);
    backdrop-filter: blur(2px);
}

.winner-cards-grid {
    display: grid;
    justify-content: center;
}

.winner-card-slot {
    position: relative;
}

.winner-card {
    position: relative;
    flex-shrink: 0;
    overflow: hidden;
}
</style>
