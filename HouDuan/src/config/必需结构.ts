export interface BiXuLie {
  biao: string
  lie: string
  laiYuanQianYi: string
}

export const BiXuJieGou: ReadonlyArray<BiXuLie> = [
  { biao: '好感度变化历史', lie: '来源', laiYuanQianYi: '065' },
  { biao: '协议留痕', lie: '用户ID', laiYuanQianYi: '003' },
  { biao: '账号封禁', lie: '申诉理由', laiYuanQianYi: '015' },
  { biao: '用户编号', lie: 'ID', laiYuanQianYi: '069' },
  { biao: '用户恋爱资料', lie: '用户ID', laiYuanQianYi: '069' },
  { biao: '用户完整资料', lie: 'ID', laiYuanQianYi: '069' },
  { biao: '角色', lie: '玩家性别', laiYuanQianYi: '075' },
]

export const 拆分后必需结构: ReadonlyArray<BiXuLie> = [
  { biao: '账号公开设置', lie: '用户ID', laiYuanQianYi: '账号库建表' },
  { biao: '用户设置完整', lie: '用户ID', laiYuanQianYi: '拆分项目库' },
]
