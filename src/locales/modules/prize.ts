// 奖项配置页（/log-lottery/config/prize）专用文案
export const prizeEn = {
    subtitle: 'Configure awards, winner counts and batch settings. Drag the handle to reorder.',
    summary: '{total} awards · {done} completed · {winners} winners planned',
    notice: 'Changing counts or status resets the draw progress of that award and cannot be undone. Please proceed with care.',

    groupBasic: 'Basic information',
    groupDraw: 'Draw settings',
    groupProgress: 'Progress & status',
    groupBatch: 'Batch settings',

    statusDone: 'Completed',
    statusPending: 'Not started',
    statusDrawing: 'In progress',
    statusCurrent: 'Current award',
    markDone: 'Mark as completed',
    unmarkDone: 'Undo completion',
    statusHint: 'Switching status clears this award\'s draw progress and batch settings.',
    progress: '{used} / {total} drawn',

    repeatable: 'Repeatable',
    repeatableHint: 'Allow the same person to win more than once',
    repeatOn: 'Enabled',
    repeatOff: 'Disabled',
    noImage: 'No image',
    batchSetting: 'Configure batches',
    batchHint: 'Up to 40 winners per draw; larger counts are split automatically',
    batchEmpty: 'No batches',
    batchCount: '{count} batches',
    batchItem: 'Batch {index}',

    dragHandle: 'Drag to reorder',
    deletePrize: 'Delete award',
    editPrize: 'Edit',
    collapsePrize: 'Collapse',
    awardIndex: 'Award {index}',

    emptyTitle: 'No awards yet',
    emptyDesc: 'Add an award to start configuring your lottery',
    emptyAction: 'Add your first award',

    confirmTitle: 'Please confirm',
    confirmMarkDone: 'This will clear the draw progress and batch settings of "{name}" and mark it as completed. Continue?',
    confirmUnmarkDone: 'This will clear the draw progress and batch settings of "{name}" and undo its completed status. Continue?',
    confirmDeletePrize: 'Delete the award "{name}"? This cannot be undone.',
    confirmDeleteAll: 'Delete all awards? Current award configuration cannot be recovered.',
    confirmResetDefault: 'Restore the default awards? Your current configuration will be overwritten and cannot be recovered.',
    confirmSeparate: 'Editing batch settings resets the draw progress of "{name}". Continue?',
}

export const prizeZhCn = {
    subtitle: '配置奖项、抽取人数与分批设置，拖动卡片左上角的排序按钮可调整顺序',
    summary: '共 {total} 个奖项 · {done} 个已抽取 · 计划 {winners} 人',
    notice: '修改人数或状态会重置该奖项的抽取进度，且不可恢复，请谨慎操作',

    groupBasic: '基础信息',
    groupDraw: '抽奖设置',
    groupProgress: '抽取进度与状态',
    groupBatch: '分批设置',

    statusDone: '已抽取',
    statusPending: '未开始',
    statusDrawing: '抽取中',
    statusCurrent: '当前奖项',
    markDone: '标记为已抽取',
    unmarkDone: '撤销已抽取',
    statusHint: '切换状态会清空该奖项的抽取进度与分批设置',
    progress: '已抽取 {used} / {total}',

    repeatable: '可重复参与',
    repeatableHint: '开启后同一人员可重复中奖',
    repeatOn: '已开启',
    repeatOff: '已关闭',
    noImage: '不使用图片',
    batchSetting: '设置分批',
    batchHint: '单次最多 40 人，超出将自动分批',
    batchEmpty: '未分批',
    batchCount: '共 {count} 批',
    batchItem: '第 {index} 批',

    dragHandle: '拖动排序',
    deletePrize: '删除奖项',
    editPrize: '编辑',
    collapsePrize: '收起',
    awardIndex: '奖项 {index}',

    emptyTitle: '还没有奖项',
    emptyDesc: '添加一个奖项，开始配置你的抽奖活动',
    emptyAction: '添加第一个奖项',

    confirmTitle: '请确认操作',
    confirmMarkDone: '该操作会清空「{name}」的抽取进度与分批设置，并将其标记为已抽取，是否继续？',
    confirmUnmarkDone: '该操作会清空「{name}」的抽取进度与分批设置，并撤销已抽取状态，是否继续？',
    confirmDeletePrize: '确定删除奖项「{name}」吗？删除后不可恢复。',
    confirmDeleteAll: '确定删除全部奖项吗？当前所有奖项配置将不可恢复。',
    confirmResetDefault: '确定恢复默认奖项配置吗？当前配置将被覆盖且不可恢复。',
    confirmSeparate: '编辑分批设置会重置「{name}」的抽取进度，是否继续？',
}

export const prize = {
    en: prizeEn,
    zhCn: prizeZhCn,
}
