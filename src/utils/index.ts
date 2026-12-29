import type { IPersonConfig } from '@/types/storeType'
import dayjs from 'dayjs'
import { v4 as uuidv4 } from 'uuid'
import * as XLSX from 'xlsx'
import i18n from '@/locales/i18n'
/**
 * @description: 处理表格数据，添加x,y,id等信息
 * @param tableData 表格数据
 * @param localRowCount 每一行有多少个元素
 * @returns 处理后的表格数据
 */
export function filterData(tableData: any[], localRowCount: number) {
    const dataLength = tableData.length
    let j = 0
    for (let i = 0; i < dataLength; i++) {
        if (i % localRowCount === 0) {
            j++
        }
        tableData[i].x = i % localRowCount + 1
        tableData[i].y = j
        tableData[i].id = i
        // 是否中奖
    }

    return tableData
}

export function addOtherInfo(personList: any[]) {
    const len = personList.length
    for (let i = 0; i < len; i++) {
        personList[i].id = uuidv4()
        personList[i].createTime = dayjs(new Date()).format('YYYY-MM-DD HH:mm:ss:ms')
        personList[i].updateTime = dayjs(new Date()).format('YYYY-MM-DD HH:mm:ss:ms')
        personList[i].prizeName = [] as string[]
        personList[i].prizeTime = [] as string[]
        personList[i].prizeId = []
        personList[i].isWin = false
        personList[i].uuid = uuidv4()
    }

    return personList
}

export function selectCard(cardIndexArr: number[], tableLength: number, personId: number): number {
    const cardIndex = Math.floor(Math.random() * (tableLength - 1))
    if (cardIndexArr.includes(cardIndex)) {
        return selectCard(cardIndexArr, tableLength, personId)
    }

    return cardIndex
}

export function themeChange(theme: string) {
    // 获取根html
    const html = document.querySelectorAll('html')
    if (html) {
        html[0].setAttribute('data-theme', theme)
        localStorage.setItem('theme', theme)
    }
}

/**
 * @description: 将人员/中奖列表导出为 Excel
 * @returns 是否成功导出
 */
export function exportPersonExcel(personList: IPersonConfig[], fileName = 'data.xlsx'): boolean {
    if (!personList.length) {
        return false
    }
    const data = personList.map(item => ({
        [i18n.global.t('data.number')]: item.uid,
        [i18n.global.t('data.isWin')]: item.isWin ? i18n.global.t('data.yes') : i18n.global.t('data.no'),
        [i18n.global.t('data.department')]: item.department,
        [i18n.global.t('data.name')]: item.name,
        [i18n.global.t('data.identity')]: item.identity,
        [i18n.global.t('data.prizeName')]: (item.prizeName || []).join(','),
        [i18n.global.t('data.prizeTime')]: (item.prizeTime || []).join(','),
    }))
    const worksheet = XLSX.utils.json_to_sheet(data)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1')
    XLSX.writeFile(workbook, fileName)
    return true
}
