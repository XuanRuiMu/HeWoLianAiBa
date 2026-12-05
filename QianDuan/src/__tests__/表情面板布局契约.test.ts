import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const 组件源 = readFileSync(resolve(__dirname, '../components/聊天/表情面板.vue'), 'utf8')
const 聊天页源 = readFileSync(resolve(__dirname, '../views/聊天页面.vue'), 'utf8')
const 好友页源 = readFileSync(resolve(__dirname, '../views/好友聊天.vue'), 'utf8')
const 翻译源 = readFileSync(resolve(__dirname, '../config/翻译表.ts'), 'utf8')
const 令牌源 = readFileSync(resolve(__dirname, '../styles/设计令牌.css'), 'utf8')
const 表情包库源 = readFileSync(resolve(__dirname, '../utils/表情包库.ts'), 'utf8')

function 取规则(源: string, 选择器: string): string {
  const 转义 = 选择器.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const 命中 = new RegExp(`${转义}\\s*\\{([^}]*)\\}`).exec(源)
  expect(命中, `缺少样式规则：${选择器}`).not.toBeNull()
  return 命中?.[1] ?? ''
}

function 取模板(源: string): string {
  const 起点 = 源.indexOf('<template>')
  const 终点 = 源.lastIndexOf('</template>')
  return 源.slice(起点, 终点)
}

function 取脚本(源: string): string {
  const 起点 = 源.indexOf('<script')
  const 终点 = 源.indexOf('</script>')
  return 源.slice(起点, 终点)
}

describe('FP-06 表情面板单一真源、连续混排与统一尺寸契约', () => {
  it('聊天页与好友页都复用 BiaoQingMianBan，聊天页不再内联表情面板', () => {
    const 聊天模板 = 取模板(聊天页源)
    const 好友模板 = 取模板(好友页源)
    expect(聊天模板).toContain('<BiaoQingMianBan')
    expect(聊天模板).toMatch(/:zhan-kai="[^"]*emojiMianBanZhanKai"/)
    expect(聊天模板).toContain('@fa-song-biao-qing-bao="faSongBiaoQing"')
    expect(聊天模板).not.toContain('@jia-ru-tie-zhi')
    expect(好友模板).toContain('<BiaoQingMianBan')
    expect(好友模板).not.toContain('@jia-ru-tie-zhi')
    expect(聊天模板).not.toContain('class="mianban-biaoti-qu"')
    expect(聊天模板).not.toContain('class="emoji-biaoqing-wangge"')
    expect(取脚本(聊天页源)).not.toContain('use表情面板')
    const 面板样式 = 聊天页源.slice(聊天页源.indexOf('<style'), 聊天页源.lastIndexOf('</style>'))
    for (const 选择器 of [
      '.emoji-mianban',
      '.mianban-biaoti-qu',
      '.mianban-neirong',
      '.emoji-biaoqing-wangge',
      '.weixin-biaoqing-wangge',
      '.emoji-xiangmu',
      '.weixin-biaoqing-xiangmu',
      '.weixin-biaoqing-quyu',
      '.weixin-biaoqing-biaoti',
      '.weixin-biaoqing-tu',
      '.biaoqingbao-quyu',
      '.mianban-tab',
    ]) {
      expect(面板样式, `聊天页残留内联表情面板样式：${选择器}`).not.toContain(选择器)
    }
  })

  it('管理、发送与发送失败能力收敛进组件，聊天页经 emit 完整接线', () => {
    const 组件脚本 = 取脚本(组件源)
    const 聊天模板 = 取模板(聊天页源)
    for (const 处理函数 of [
      'function qieHuanBiaoQingGuanLi(',
      'function shanChuBiaoQing(',
      'function yiDongBiaoQing(',
      'function qingQiuBiaoQingZhongLa(',
      'async function chuLiWenJianXuanZe(',
    ]) {
      expect(组件脚本, `组件缺少表情包能力：${处理函数}`).toContain(处理函数)
    }
    expect(组件脚本).toMatch(/const faChu = defineEmits(?:<[^]*?>)?\(/)
    for (const 签发 of [
      "'fa-song-biao-qing-bao'",
      "'she-zhi-cuo-wu'",
    ]) {
      expect(组件脚本).toContain(签发)
    }
    expect(组件脚本).not.toContain('jia-ru-tie-zhi')
    expect(
      取模板(组件源),
      '表情面板必须能通过 Esc 主动请求关闭，否则父层 @guan-bi 是死接线',
    ).toContain('@keydown.esc.stop.prevent="faChu(\'guan-bi\')"')
    for (const 接线 of [
      '@guan-bi="emojiMianBanZhanKai = false"',
      '@fa-song-biao-qing-bao="faSongBiaoQing"',
      '@she-zhi-cuo-wu=',
    ]) {
      expect(聊天模板, `聊天页未接线：${接线}`).toContain(接线)
    }
    const 聊天脚本 = 取脚本(聊天页源)
    expect(聊天脚本).toContain('async function faSongBiaoQing(')
    for (const 已下线 of ['jiaRuDaiFaTieZhi', 'xuanRanBiaoQingBao']) {
      expect(聊天脚本, `聊天页残留内置表情链路：${已下线}`).not.toContain(已下线)
      expect(取脚本(好友页源), `好友页残留内置表情链路：${已下线}`).not.toContain(已下线)
    }
    expect(取脚本(组件源)).not.toContain('BiaoQingBaoLieBiao')
    expect(表情包库源).not.toContain('BiaoQingBaoLieBiao')
    expect(表情包库源).not.toContain('xuanRanBiaoQingBao')
    expect(表情包库源, 'EmojiZitiDui 被战报海报复用，必须保留').toContain('export const EmojiZitiDui')
  })

  it('emoji 与微信小表情在单一网格连续混排，无二级标题或分区容器', () => {
    const 模板 = 取模板(组件源)
    const 混排位置 = 模板.indexOf('v-for="xiang in hunPaiBiaoQingLieBiao"')
    expect(混排位置, '组件缺少统一混排列表').toBeGreaterThan(-1)
    const 表情区 = 模板.slice(模板.indexOf('v-show="emojiTab === \'emoji\'"'), 模板.indexOf('v-show="emojiTab === \'biaoqingbao\'"'))
    expect(表情区).toContain('class="emoji-hunpai-wangge"')
    expect(表情区).toContain('v-if="xiang.leiXing === \'emoji\'"')
    expect(表情区).toContain('v-else')
    expect(取脚本(组件源)).toMatch(/const hunPaiBiaoQingLieBiao = computed(?:<[^>]+>)?\(/)
    expect(取脚本(组件源)).toContain('...changYongEmoji.map(')
    expect(取脚本(组件源)).toContain('...weiXinBiaoQingLieBiao.map(')
    expect(表情区.match(/class="[^"]*wangge[^"]*"/g)).toEqual(['class="emoji-hunpai-wangge"'])
    for (const 禁用类名 of [
      'weixin-biaoqing-biaoti',
      'weixin-biaoqing-quyu',
      'weixin-biaoqing-wangge',
      'emoji-biaoqing-wangge',
    ]) {
      expect(表情区, `混排区残留分区节点：${禁用类名}`).not.toContain(禁用类名)
    }
    expect(组件源).not.toContain('weiXinXiaoBiaoQing')
    expect(聊天页源).not.toContain('weiXinXiaoBiaoQing')
    expect(翻译源).not.toContain('weiXinXiaoBiaoQing:')
  })

  it('尺寸由统一令牌驱动，手机端不再硬编码 68px/92px', () => {
    expect(令牌源).toContain('--biaoqing-danyuan-ji-zhun:')
    expect(令牌源).toContain('--biaoqing-danyuan-tu-biao:')
    expect(令牌源).toContain('--shouji-biaoqing-danyuan-ji-zhun:')
    expect(令牌源).not.toMatch(/--biaoqing-ge-zui-(xiao|da)-kuan:/)
    const 网格规则 = 取规则(组件源, '.emoji-hunpai-wangge')
    expect(网格规则).toContain('repeat(auto-fill, minmax(var(--biaoqing-danyuan-ji-zhun), 1fr))')
    const emoji规则 = 取规则(组件源, '.emoji-xiangmu')
    expect(emoji规则).toContain('font-size: var(--biaoqing-danyuan-tu-biao)')
    expect(emoji规则).toContain('max-width: var(--biaoqing-danyuan-ji-zhun)')
    const 微信规则 = 取规则(组件源, '.weixin-biaoqing-tu')
    expect(微信规则).toContain('width: var(--biaoqing-danyuan-tu-biao)')
    expect(微信规则).toContain('height: var(--biaoqing-danyuan-tu-biao)')
    expect(组件源).not.toMatch(/--shouji-biaoqing-ge-kuan:\s*\d+px/)
    expect(组件源).not.toMatch(/--shouji-biaoqing-ge-zui-da-kuan:\s*\d+px/)
    expect(聊天页源).not.toContain('--shouji-biaoqing-ge-kuan')
  })

  it('面板结构保留一级分类切换与表情包分区，滚动与横屏规则仍在组件内', () => {
    const 模板 = 取模板(组件源)
    const 标题位置 = 模板.indexOf('class="mianban-biaoti-qu"')
    const 内容位置 = 模板.indexOf('class="mianban-neirong"')
    expect(标题位置).toBeGreaterThan(-1)
    expect(内容位置).toBeGreaterThan(标题位置)
    expect(模板.slice(标题位置, 内容位置)).toContain('mianban-tab')
    expect(模板).toContain('class="biaoqingbao-quyu"')
    expect(模板).toContain('woDeBiaoQing')
    expect(模板).not.toContain('neiZhiBiaoQing')
    expect(模板).toContain('hunPaiBiaoQingLieBiao')
    expect(模板).toContain("v-show=\"emojiTab === 'emoji'\"")
    expect(取脚本(组件源)).toContain('weiXinBiaoQingLieBiao')
    expect(翻译源).not.toContain('neiZhiBiaoQing')
    expect(取规则(组件源, '.emoji-mianban')).toContain('max-height: var(--biaoqing-mianban-gao-du)')
    expect(取规则(组件源, '.mianban-neirong')).toContain('overflow-y: auto')
    expect(取规则(组件源, '.mianban-neirong')).toContain('min-height: 0')
    const 面板过渡 = 取规则(组件源, '.biaoqing-mianban-leave-active')
    expect(面板过渡).toMatch(/transition:\s*opacity/)
    expect(面板过渡).toContain('transform')
    expect(组件源).toContain('prefers-reduced-motion: reduce')
    expect(组件源).toContain('@media (orientation: landscape) and (max-height: 480px)')
  })
})
