import type { IPersonConfig } from '@/types/storeType'
import { storeToRefs } from 'pinia'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useToast } from 'vue-toast-notification'
import useStore from '@/store'
import { exportPersonExcel } from '@/utils'
import { tableColumns } from './columns'

export function useViewModel() {
    const { t } = useI18n()
    const toast = useToast()
    const personConfig = useStore().personConfig

    const { getAlreadyPersonList: alreadyPersonList, getAlreadyPersonDetail: alreadyPersonDetail } = storeToRefs(personConfig)

    const isDetail = ref(false)
    function handleMoveNotPerson(row: IPersonConfig) {
        personConfig.moveAlreadyToNot(row)
    }
    function exportData() {
        const list = isDetail.value ? alreadyPersonDetail.value : alreadyPersonList.value
        if (exportPersonExcel(list, 'winner.xlsx')) {
            toast.open({
                message: t('error.exportSuccess'),
                type: 'success',
                position: 'top-right',
            })
        }
    }
    function resetWinner() {
        personConfig.resetAlreadyPerson()
        toast.open({
            message: t('error.resetWinnerSuccess'),
            type: 'success',
            position: 'top-right',
        })
    }

    const tableColumnsList = tableColumns({ showPrizeTime: false, handleDeletePerson: handleMoveNotPerson })
    const tableColumnsDetail = tableColumns({ showPrizeTime: true, handleDeletePerson: handleMoveNotPerson })
    return {
        alreadyPersonList,
        alreadyPersonDetail,
        isDetail,
        tableColumnsList,
        tableColumnsDetail,
        exportData,
        resetWinner,
    }
}
