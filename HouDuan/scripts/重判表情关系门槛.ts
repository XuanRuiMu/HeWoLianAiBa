import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'

import {
  表情包目录名,
  表情包目录上层层数,
  表情包目录环境变量,
  表情包标注Json后缀,
  表情待打标,
  表情描述最大长,
  表情关系阶段顺序,
} from '../src/config/表情包配置'

interface 阶段线索 {
  阶段: string
  正则: RegExp
  说明: string
}

interface 标签线索 {
  标签: string
  正则: RegExp
  说明: string
  可自动: boolean
}

interface 变更项 {
  文件: string
  短名: string
  原值: string
  建议值: string
  置信度: string
  命中线索: string
  依据: string
  说明: string
  可自动?: boolean
}

interface 统计计数 {
  [键: string]: number
}

const 阶段线索表: readonly 阶段线索[] = [
  {
    阶段: '深爱',
    正则: /求婚|嫁给我|领证|白头偕老|共度一生|余生请多指教|我们的家/,
    说明: '婚约或长久承诺',
  },
  {
    阶段: '热恋',
    正则: /老公|老婆|媳妇|热吻|接吻|吻我|么么哒|同居|睡一起|我爱你|一生一世|抱紧我|离不开你|亲亲/,
    说明: '情侣身份称呼或身体亲密',
  },
  {
    阶段: '心动',
    正则: /表白|喜欢你|心动|心跳|脸红|暗恋|怦然|小鹿乱撞|一见钟情/,
    说明: '直球喜欢或心动反应',
  },
  {
    阶段: '暧昧',
    正则: /献爱心|比心|飞吻|贴贴|想你了|好想你|想你啦|想你辣|晚安吻|撩人|撩你|勾引|亲一个|想我了吗/,
    说明: '撩拨、试探或定向示好',
  },
  {
    阶段: '好友',
    正则: /闺蜜|死党|老铁|损友|咱俩|咱两|黑历史|糗事|干杯|开黑|交情|知己/,
    说明: '老友才懂的黑话与互损',
  },
  {
    阶段: '朋友',
    正则: /群里|群聊|约饭|聚餐|聚会|团建|红包|吃瓜/,
    说明: '熟人圈子场景',
  },
]

const 标签线索表: readonly 标签线索[] = [
  { 标签: '告别', 正则: /晚安|睡了|睡觉啦|下线|拜拜|再见|我走了|先撤|好梦|休息了/, 说明: '道别或睡前', 可自动: true },
  { 标签: '庆祝', 正则: /恭喜|庆祝|生日快乐|上岸|升职|加薪|夺冠|新年快乐|圣诞快乐|开业|干杯/, 说明: '恭喜或庆祝', 可自动: true },
  { 标签: '安慰', 正则: /别难过|不难过|抱抱你|摸摸头|别哭|不哭|我在呢|我陪你/, 说明: '安抚对方', 可自动: true },
  { 标签: '感动', 正则: /感动|破防|泪目|暖心|谢谢你|真的会谢/, 说明: '被戳中', 可自动: false },
  { 标签: '生气', 正则: /生气|气死|恼火|发怒|暴怒|掀桌|抓狂/, 说明: '发火', 可自动: true },
  { 标签: '委屈', 正则: /委屈|憋屈|含泪|我错了|求原谅|呜呜/, 说明: '委屈或认错', 可自动: true },
  { 标签: '破冰', 正则: /在吗|冒泡|初次|认识一下/, 说明: '起话头', 可自动: true },
  { 标签: '撒娇', 正则: /撒娇|亲亲|抱抱|贴贴|要亲|求抱|么么|想你了|陪我|哄我|不嘛/, 说明: '撒娇讨哄', 可自动: false },
  { 标签: '卖萌', 正则: /卖萌|可爱|萌萌|猫猫|歪头|乖乖|软萌|rua/, 说明: '卖可爱', 可自动: false },
  { 标签: '赞同', 正则: /赞同|同感|确实|说得对|同意|支持|点赞|握手|牛逼|好耶/, 说明: '认同对方', 可自动: false },
  { 标签: '无语', 正则: /无语|无奈|服了|离谱|沉默|尴尬|翻白眼|白眼|震惊|什么鬼|emmmm/, 说明: '无话可说', 可自动: false },
  { 标签: '好笑', 正则: /笑死|哈哈|搞笑|绷不住|打鸣|好笑|笑不活|乐死|逗死|整活/, 说明: '被逗笑', 可自动: false },
]

const 兄弟场面 = /兄弟|老铁|死党|姐妹|闺蜜/
const 亲密称呼 = /老公|老婆|媳妇|我爱你|一生一世/
const 想你否定 = /不想你|没想你|不想跟你|没在想你/
const 深爱排除 = /份子钱|婚纱限定|婚纱皮肤|婚纱时装|伴娘|限定/

function 取参数值(参数: readonly string[], 名: string): string {
  const 头 = `${名}=`
  const 命中 = 参数.find((项) => 项.startsWith(头))
  if (命中) return 命中.slice(头.length)
  const 位置 = 参数.indexOf(名)
  if (位置 >= 0 && 位置 + 1 < 参数.length) return 参数[位置 + 1]
  return ''
}

function 取布尔(参数: readonly string[], 名: string): boolean {
  return 参数.includes(名)
}

function 探测目录(指定: string): string {
  if (指定.trim() !== '') return path.resolve(指定.trim())
  const 环境 = (process.env[表情包目录环境变量] || '').trim()
  if (环境 !== '') return path.resolve(环境)
  let 当前 = path.resolve(process.cwd())
  for (let 层 = 0; 层 <= 表情包目录上层层数; 层 += 1) {
    const 候选 = path.join(当前, 表情包目录名)
    try {
      if (fs.statSync(候选).isDirectory()) return 候选
    } catch {
      void 0
    }
    const 上级 = path.dirname(当前)
    if (上级 === 当前) break
    当前 = 上级
  }
  throw new Error(`找不到表情包目录，请用 --目录= 指定，或设置 ${表情包目录环境变量}`)
}

function 抽引号段(文本: string): string[] {
  const 结果: string[] = []
  const 正则 = /[「“"'《<\[【]([^」”"'》>\]】]{1,60})[」”"'》>\]】]/g
  let 命中 = 正则.exec(文本)
  while (命中 !== null) {
    结果.push(命中[1].trim())
    命中 = 正则.exec(文本)
  }
  return 结果.filter((项) => 项 !== '')
}

function 抽配字段(文本: string): string {
  const 结果: string[] = []
  const 正则 = /配字\s*[:：]?\s*([^，。；;]{0,80})/g
  let 命中 = 正则.exec(文本)
  while (命中 !== null) {
    结果.push(命中[1])
    命中 = 正则.exec(文本)
  }
  return 结果.join(' ')
}

function 取置信度(全部台词: string, 配字段: string, 命中: string): string {
  if (命中 !== '' && 配字段.includes(命中)) return '高'
  if (命中 !== '' && 全部台词.includes(命中)) return '中'
  return '低'
}

function 判阶段(全文本: string, 台词: string): { 阶段: string; 命中: string; 说明: string } | null {
  for (const 线索 of 阶段线索表) {
    const 命中 = 台词.match(线索.正则)
    if (!命中) continue
    if (线索.阶段 === '深爱' && 深爱排除.test(全文本)) continue
    if (线索.阶段 === '热恋') {
      if (兄弟场面.test(台词) && !亲密称呼.test(台词)) {
        return { 阶段: '好友', 命中: 命中[0], 说明: '兄弟或闺蜜场面里的亲密词只算老友玩笑' }
      }
      if ((命中[0] === '亲亲' || 命中[0] === '么么哒') && 兄弟场面.test(台词)) {
        return { 阶段: '好友', 命中: 命中[0], 说明: '闺蜜或兄弟之间的亲亲是玩笑' }
      }
    }
    if (线索.阶段 === '暧昧' && 想你否定.test(台词)) continue
    return { 阶段: 线索.阶段, 命中: 命中[0], 说明: 线索.说明 }
  }
  return null
}

function 判标签(台词: string): { 标签: string; 命中: string; 说明: string; 唯一: boolean; 可自动: boolean } | null {
  const 命中表: { 标签: string; 命中: string; 说明: string; 可自动: boolean }[] = []
  for (const 线索 of 标签线索表) {
    const 命中 = 台词.match(线索.正则)
    if (命中) 命中表.push({ 标签: 线索.标签, 命中: 命中[0], 说明: 线索.说明, 可自动: 线索.可自动 })
  }
  if (命中表.length === 0) return null
  return { ...命中表[0], 唯一: 命中表.length === 1 }
}

function 合法阶段(值: string, 允许: readonly string[]): boolean {
  return 允许.includes(值)
}

function 取阶序号(值: string): number {
  return 表情关系阶段顺序.indexOf(值)
}

function 读标注(文件: string): Record<string, unknown> | null {
  try {
    const 解析 = JSON.parse(fs.readFileSync(文件, 'utf8')) as unknown
    if (解析 === null || typeof 解析 !== 'object' || Array.isArray(解析)) return null
    return 解析 as Record<string, unknown>
  } catch {
    return null
  }
}

function 取文本(对象: Record<string, unknown>, 键: string): string {
  const 值 = 对象[键]
  return typeof 值 === 'string' ? 值.trim() : ''
}

function 写Json(路径: string, 数据: unknown): void {
  fs.mkdirSync(path.dirname(路径), { recursive: true })
  fs.writeFileSync(路径, `${JSON.stringify(数据, null, 2)}\n`, 'utf8')
}

function 写规则说明(路径: string, 目录: string, 输出目录: string): void {
  const 阶段行 = 阶段线索表.map((项) => `| ${项.阶段} | ${项.说明} | \`${项.正则.source}\` |`).join('\n')
  const 标签行 = 标签线索表.map((项) => `| ${项.标签} | ${项.说明} | \`${项.正则.source}\` |`).join('\n')
  const 正文 = [
    '# 表情包关系门槛与情绪标签重判规则',
    '',
    `- 标注目录：${目录}`,
    `- 产出目录：${输出目录}`,
    '- 全程离线纯文本规则，不调任何模型，不看图。',
    '- 只升不降：文本线索只用于把下限往更亲密的方向抬，绝不下调，避免误伤。',
    '- 只认台词：阶段线索只从描述与适用场景里的引号台词读（配字、替那句），不从画面描述里的元信息读，避免"群里互怼"这类说明词误判。',
    '- 否定与场合守卫：不想你/没想你 不判暧昧；兄弟、老铁、死党、姐妹、闺蜜 场面里的亲亲、么么哒只算老友玩笑；份子钱、婚纱限定 不判深爱。',
    '',
    '## 关系阶段下限',
    '',
    '| 建议下限 | 判据 | 线索词 |',
    '| --- | --- | --- |',
    阶段行,
    '',
    '阶段表按 `src/config/表情包配置.ts` 的 表情关系阶段顺序：冷淡、疏远、认识、熟悉、朋友、好友、暧昧、心动、热恋、深爱。',
    '没有命中任何线索的图保持原值；原值本来就是认识，所以不会出现下调。',
    '',
    '## 情绪标签',
    '',
    '| 建议标签 | 判据 | 线索词 |',
    '| --- | --- | --- |',
    标签行,
    '',
    '只有唯一命中、且与当前标签不同才给建议；命中多个标签视为歧义，不写补丁。',
    '高置信度 = 线索出现在配字里；中置信度 = 只出现在替那句或适用场景。',
    '',
    '## 待跑命令',
    '',
    '```bash',
    'npx ts-node -r tsconfig-paths/register scripts/重判表情关系门槛.ts',
    '```',
    '',
    '上面只产出补丁。确认补丁后，写入 json（会先备份到 ~/.capy/work/表情包治理/备份-时间戳）：',
    '',
    '```bash',
    'npx ts-node -r tsconfig-paths/register scripts/重判表情关系门槛.ts --应用',
    '```',
    '',
    '连情绪标签建议一起写入：',
    '',
    '```bash',
    'npx ts-node -r tsconfig-paths/register scripts/重判表情关系门槛.ts --应用 --应用标签',
    '```',
    '',
  ].join('\n')
  fs.mkdirSync(path.dirname(路径), { recursive: true })
  fs.writeFileSync(路径, 正文, 'utf8')
}

function 备份文件(路径: string, 备份目录: string, 原目录: string): void {
  const 相对 = path.relative(原目录, 路径)
  const 目标 = path.join(备份目录, 相对)
  fs.mkdirSync(path.dirname(目标), { recursive: true })
  fs.copyFileSync(路径, 目标)
}

function 主流程(): void {
  const 参数 = process.argv.slice(2)
  const 目录 = 探测目录(取参数值(参数, '--目录'))
  const 输出目录 = path.resolve(
    取参数值(参数, '--输出') || path.join(os.homedir(), '.capy', 'work', '表情包治理'),
  )
  const 应用 = 取布尔(参数, '--应用')
  const 应用标签 = 取布尔(参数, '--应用标签')
  const 激进 = 取布尔(参数, '--激进')
  const 含低置信 = 取布尔(参数, '--含低置信')
  const 允许阶段原文 = 取参数值(参数, '--允许阶段')
  const 允许阶段 =
    允许阶段原文.trim() === ''
      ? 表情关系阶段顺序
      : 允许阶段原文.split(',').map((项) => 项.trim()).filter((项) => 项 !== '')

  const 全部文件 = fs
    .readdirSync(目录, { withFileTypes: true })
    .filter((项) => 项.isFile() && 项.name.toLowerCase().endsWith(表情包标注Json后缀))
    .map((项) => 项.name)
    .sort((甲, 乙) => (甲 < 乙 ? -1 : 甲 > 乙 ? 1 : 0))

  const 阶段变更: 变更项[] = []
  const 标签变更: 变更项[] = []
  const 非法阶段: { 文件: string; 短名: string; 值: string }[] = []
  const 空描述: string[] = []
  const 坏文件: string[] = []
  const 待视觉复核: { 文件: string; 短名: string; 现有阶段: string; 现有标签: string; 原因: string }[] = []
  const 阶段分布: 统计计数 = {}
  const 建议阶段分布: 统计计数 = {}
  const 变更对: 统计计数 = {}
  let 有台词 = 0

  for (const 文件 of 全部文件) {
    const 完整路径 = path.join(目录, 文件)
    const 标注 = 读标注(完整路径)
    if (标注 === null) {
      坏文件.push(文件)
      continue
    }
    const 短名 = 取文本(标注, '短名') || 文件.slice(0, -表情包标注Json后缀.length)
    const 描述 = 取文本(标注, '描述')
    const 适用场景 = 取文本(标注, '适用场景')
    const 现有阶段 = 取文本(标注, '关系阶段下限')
    const 现有标签 = 取文本(标注, '情绪标签') || 表情待打标
    阶段分布[现有阶段 || '(空)'] = (阶段分布[现有阶段 || '(空)'] || 0) + 1
    if (描述 === '') 空描述.push(文件)
    if (!合法阶段(现有阶段, 允许阶段) && 现有阶段 !== '') {
      非法阶段.push({ 文件, 短名, 值: 现有阶段 })
    }
    if (描述.length > 表情描述最大长) {
      待视觉复核.push({ 文件, 短名, 现有阶段, 现有标签, 原因: `描述超长 ${描述.length} 字` })
    }

    const 全文本 = `${描述} ${适用场景}`.trim()
    const 台词段 = 抽引号段(全文本)
    const 台词 = 台词段.join(' | ')
    const 配字段 = 抽配字段(描述)
    if (台词 !== '') 有台词 += 1

    const 阶段判断 = 台词 === '' ? null : 判阶段(全文本, 台词)
    let 建议阶段 = 现有阶段
    if (阶段判断 !== null) {
      const 现序 = 取阶序号(现有阶段)
      const 新序 = 取阶序号(阶段判断.阶段)
      if (新序 > 现序 && 阶段判断.阶段 !== 现有阶段) {
        建议阶段 = 阶段判断.阶段
        阶段变更.push({
          文件,
          短名,
          原值: 现有阶段,
          建议值: 阶段判断.阶段,
          置信度: 取置信度(台词, 配字段, 阶段判断.命中),
          命中线索: 阶段判断.命中,
          依据: '台词中的关系距离与亲密度线索',
          说明: 阶段判断.说明,
        })
        const 键 = `${现有阶段 || '(空)'} -> ${阶段判断.阶段}`
        变更对[键] = (变更对[键] || 0) + 1
      }
    }
    if (阶段判断 === null && 激进 && 现有阶段 === '认识') {
      阶段变更.push({
        文件,
        短名,
        原值: '认识',
        建议值: '熟悉',
        置信度: '低',
        命中线索: '(无强线索)',
        依据: '激进口径：通用图默认不上认识档',
        说明: '无关系距离线索，按激进口径整体上调一档',
      })
      const 键 = '认识 -> 熟悉'
      变更对[键] = (变更对[键] || 0) + 1
      建议阶段 = '熟悉'
    }
    建议阶段分布[建议阶段 || '(空)'] = (建议阶段分布[建议阶段 || '(空)'] || 0) + 1

    const 标签判断 = 判标签(台词 === '' ? 全文本 : 台词)
    if (标签判断 !== null && 标签判断.唯一 && 标签判断.标签 !== 现有标签) {
      标签变更.push({
        文件,
        短名,
        原值: 现有标签,
        建议值: 标签判断.标签,
        置信度: 取置信度(台词, 配字段, 标签判断.命中),
        命中线索: 标签判断.命中,
        依据: '台词里的情绪线索',
        说明: 标签判断.说明,
        可自动: 标签判断.可自动 && 取置信度(台词, 配字段, 标签判断.命中) === '高',
      })
    }

    if (台词 === '') {
      待视觉复核.push({ 文件, 短名, 现有阶段, 现有标签, 原因: '没有可读台词，只能按画面描述判，留待第二遍视觉复核' })
    }
  }

  const 时间 = new Date()
  const 时间戳 = 时间.toISOString().replace(/[:.]/g, '-')
  const 阶段高置信 = 阶段变更.filter((项) => 项.置信度 !== '低').length
  const 标签可自动 = 标签变更.filter((项) => 项.可自动 === true).length
  const 统计 = {
    标注总数: 全部文件.length,
    坏文件: 坏文件.length,
    空描述: 空描述.length,
    有可读台词: 有台词,
    阶段变更: 阶段变更.length,
    阶段变更非低置信: 阶段高置信,
    标签建议: 标签变更.length,
    标签建议可自动: 标签可自动,
    非法阶段值: 非法阶段.length,
    待视觉复核: 待视觉复核.length,
  }
  const 朋友好友值 = 全部文件
    .map((文件) => {
      const 标注 = 读标注(path.join(目录, 文件))
      if (标注 === null) return null
      const 值 = 取文本(标注, '关系阶段下限')
      if (值 !== '朋友' && 值 !== '好友') return null
      return { 文件, 短名: 取文本(标注, '短名'), 值 }
    })
    .filter((项) => 项 !== null)
  const 口径核查 = {
    阶段表来源: 'src/config/表情包配置.ts 第 372 行 表情关系阶段顺序，共 10 档',
    阶段表原文: ['冷淡', '疏远', '认识', '熟悉', '朋友', '好友', '暧昧', '心动', '热恋', '深爱'],
    合法阶段: 允许阶段,
    非法值: 非法阶段,
    朋友好友值,
    口径冲突: {
      拍板记录说法: '「朋友」「好友」根本不在阶段表里',
      代码实际: '朋友在第 4 档、好友在第 5 档，均为合法值，非法值实际为 0',
      涉及张数: { 朋友: 朋友好友值.filter((项) => 项.值 === '朋友').length, 好友: 朋友好友值.filter((项) => 项.值 === '好友').length },
      判定: '拍板记录第 6 条此处记错，应以代码阶段表为准',
    },
  }

  写Json(path.join(输出目录, '补丁-关系阶段.json'), {
    生成时间: 时间.toISOString(),
    目录,
    统计,
    阶段分布,
    建议阶段分布,
    变更对,
    变更: 阶段变更,
  })
  写Json(path.join(输出目录, '补丁-情绪标签.json'), {
    生成时间: 时间.toISOString(),
    目录,
    统计: { 建议数: 标签变更.length, 可自动: 标签可自动 },
    建议: 标签变更,
  })
  写Json(path.join(输出目录, '重判核对.json'), {
    生成时间: 时间.toISOString(),
    目录,
    统计,
    口径核查,
    空描述,
    坏文件,
    待视觉复核,
  })
  写规则说明(path.join(输出目录, '判定规则与命令.md'), 目录, 输出目录)

  if (应用 || 应用标签) {
    const 备份目录 = path.join(输出目录, `备份-${时间戳}`)
    const 需写 = new Map<string, Record<string, string>>()
    if (应用) {
      for (const 项 of 阶段变更) {
        if (项.置信度 === '低' && !含低置信) continue
        const 现有 = 需写.get(项.文件) || {}
        现有['关系阶段下限'] = 项.建议值
        需写.set(项.文件, 现有)
      }
    }
    if (应用标签) {
      for (const 项 of 标签变更) {
        if (项.可自动 !== true) continue
        const 现有 = 需写.get(项.文件) || {}
        现有['情绪标签'] = 项.建议值
        需写.set(项.文件, 现有)
      }
    }
    let 已写 = 0
    for (const [文件, 字段集] of 需写) {
      const 完整路径 = path.join(目录, 文件)
      const 标注 = 读标注(完整路径)
      if (标注 === null) continue
      备份文件(完整路径, 备份目录, 目录)
      for (const [键, 值] of Object.entries(字段集)) 标注[键] = 值
      fs.writeFileSync(完整路径, `${JSON.stringify(标注, null, 2)}\n`, 'utf8')
      已写 += 1
    }
    process.stdout.write(`已写入 ${已写} 份标注，备份在 ${备份目录}\n`)
  } else {
    process.stdout.write('未写任何 json，只产出补丁。确认后加 --应用 才会落盘\n')
  }

  process.stdout.write(`目录: ${目录}\n`)
  process.stdout.write(`标注: ${全部文件.length} 坏文件: ${坏文件.length} 空描述: ${空描述.length}\n`)
  process.stdout.write(`阶段变更: ${阶段变更.length}（非低置信 ${阶段高置信}） 标签建议: ${标签变更.length}（可自动 ${标签可自动}）\n`)
  process.stdout.write(`非法阶段值: ${非法阶段.length} 待视觉复核: ${待视觉复核.length}\n`)
  process.stdout.write(`阶段分布: ${JSON.stringify(阶段分布)}\n`)
  process.stdout.write(`建议后阶段分布: ${JSON.stringify(建议阶段分布)}\n`)
  process.stdout.write(`变更对: ${JSON.stringify(变更对)}\n`)
  process.stdout.write(`产出: ${输出目录}\n`)
}

主流程()
