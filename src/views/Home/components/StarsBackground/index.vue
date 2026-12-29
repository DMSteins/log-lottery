<script setup lang='ts'>
import type { IImage } from '@/types/storeType'
import { useElementSize } from '@vueuse/core'
import localforage from 'localforage'
import Sparticles from 'sparticles'
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'

const props = defineProps({
    homeBackground: {
        type: Object as () => IImage | Record<string, any>,
        default: () => ({
            id: '',
            name: '',
            url: '',
        }),
    },
})
const imageDbStore = localforage.createInstance({
    name: 'imgStore',
})
const imgUrl = ref('')
const starRef = ref()
let objectUrl = ''

const { width, height } = useElementSize(starRef)
const options = ref({ shape: 'star', parallax: 1.2, rotate: true, twinkle: true, speed: 10, count: 200 })
function addSparticles(node: any, width: number, height: number) {
    if (!node || !width || !height)
        return
    const sparticleInstance = new Sparticles(node, options.value, width, height)
    return sparticleInstance
}
// 页面大小改变时
function listenWindowSize() {
    if (starRef.value && width.value && height.value) {
        addSparticles(starRef.value, width.value, height.value)
    }
}

async function getImageStoreItem(item: any): Promise<string> {
    if (!item?.url)
        return ''
    if (item.url === 'Storage') {
        const imageData = await imageDbStore.getItem<any>(item.id)
        if (!imageData?.data)
            return ''
        return URL.createObjectURL(imageData.data as Blob)
    }
    return item.url as string
}
async function resolveBackground() {
    const url = await getImageStoreItem(props.homeBackground)
    if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
        objectUrl = ''
    }
    if (props.homeBackground?.url === 'Storage' && url) {
        objectUrl = url
    }
    imgUrl.value = url
    if (!url) {
        await nextTick()
        addSparticles(starRef.value, width.value, height.value)
    }
}
watch(() => props.homeBackground, resolveBackground, { immediate: true, deep: true })
onMounted(() => {
    listenWindowSize()
    window.addEventListener('resize', listenWindowSize)
})
onUnmounted(() => {
    window.removeEventListener('resize', listenWindowSize)
    if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
    }
})
</script>

<template>
  <div v-if="imgUrl" class="home-background w-screen h-screen overflow-hidden">
    <img :src="imgUrl" class="w-full h-full object-cover" alt="">
  </div>
  <div v-else ref="starRef" class="w-screen h-screen overflow-hidden" />
</template>

<style lang='scss' scoped>

</style>
