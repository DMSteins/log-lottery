<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import useStore from '@/store'
import { getPrizeNameColor } from '@/utils/color'
import HeaderTitle from './components/HeaderTitle/index.vue'
import OptionButton from './components/OptionsButton/index.vue'
import PrizeList from './components/PrizeList/index.vue'
import StarsBackground from './components/StarsBackground/index.vue'
import WinnerCardsDialog from './components/WinnerCardsDialog/index.vue'
import { LotteryStatus } from './type'
import { useViewModel } from './useViewModel'
import 'vue-toast-notification/dist/theme-sugar.css'

const viewModel = useViewModel()
const { setDefaultPersonList, tableData, currentStatus, enterLottery, stopLottery, containerRef, luckyTargets, luckyCardSize, cardSize: cardBaseSize, ticketImageUrl, startLottery, continueLottery, quitLottery, isInitialDone, titleFont, titleFontSyncGlobal } = viewModel
const { globalConfig, prizeConfig } = useStore()

const { getTopTitle: topTitle, getTextColor: textColor, getTextSize: textSize, getBackground: homeBackground } = storeToRefs(globalConfig)
const { getCurrentPrize: currentPrize } = storeToRefs(prizeConfig)
// 准备抽奖时显示当前奖项名称，其他状态显示默认标题
const displayTitle = computed(() =>
    currentStatus.value === LotteryStatus.ready && currentPrize.value?.name
        ? currentPrize.value.name
        : topTitle.value,
)
const displayTitleColor = computed(() =>
    currentStatus.value === LotteryStatus.ready && currentPrize.value?.name
        ? getPrizeNameColor(currentPrize.value.color)
        : '',
)
</script>

<template>
  <HeaderTitle
    :table-data="tableData"
    :text-size="textSize"
    :text-color="textColor"
    :title-color="displayTitleColor"
    :top-title="displayTitle"
    :set-default-person-list="setDefaultPersonList"
    :is-initial-done="isInitialDone"
    :title-font="titleFont"
    :title-font-sync-global="titleFontSyncGlobal"
  />
  <div id="container" ref="containerRef" class="3dContainer" :class="{ 'is-result-open': currentStatus === LotteryStatus.end }">
    <OptionButton
      :current-status="currentStatus"
      :table-data="tableData"
      :enter-lottery="enterLottery"
      :start-lottery="startLottery"
      :stop-lottery="stopLottery"
      :continue-lottery="continueLottery"
      :quit-lottery="quitLottery"
    />
  </div>
  <StarsBackground :home-background="homeBackground" />
  <PrizeList class="absolute left-0 top-32" />
  <WinnerCardsDialog
    :visible="currentStatus === LotteryStatus.end"
    :winners="luckyTargets"
    :ticket-image-url="ticketImageUrl"
    :prize-name="currentPrize?.name"
    :prize-color="currentPrize?.color"
    :goods-name="currentPrize?.prizeName"
    :card-width="luckyCardSize.width"
    :card-height="luckyCardSize.height"
    :base-card-size="cardBaseSize"
    :text-size="textSize"
  />
</template>

<style scoped>
/* 中奖结果弹窗已完整展示中奖券，隐藏底层 3D 中奖券避免重叠透出 */
.is-result-open :deep(.lucky-element-card) {
    visibility: hidden;
}
</style>
