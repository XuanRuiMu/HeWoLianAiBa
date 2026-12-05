import { DaoHangPeiZhi } from '@/config/站点配置'

export const 常驻编号上限 = 2

export type 顶栏所属 = '左' | '中' | '右'

export type 顶栏显示条件 =
  | 'wuTiaoJian'
  | 'yiDengLu'
  | 'feiDengLuYe'
  | 'youHuiHuaMing'
  | 'liaoTianJunShi'
  | 'youCaoDiBeiJing'

export interface 顶栏元素项 {
  readonly 编号: number
  readonly 标识: string
  readonly 名称: string
  readonly 所属: 顶栏所属
  readonly 常驻: boolean
  readonly 条件: 顶栏显示条件
  readonly 选择器: string
  readonly 预算宽: number
}

const 原始优先级表: readonly 顶栏元素项[] = [
  {
    编号: 1,
    标识: 'yongHu',
    名称: '账号入口',
    所属: '右',
    常驻: true,
    条件: 'wuTiaoJian',
    选择器: '.yonghu-xuanxiang',
    预算宽: DaoHangPeiZhi.yongHuKuanDu,
  },
  {
    编号: 2,
    标识: 'gengDuo',
    名称: '更多菜单',
    所属: '左',
    常驻: true,
    条件: 'wuTiaoJian',
    选择器: '.qita-xuanxiang',
    预算宽: DaoHangPeiZhi.anNiuChiCun,
  },
  {
    编号: 3,
    标识: 'junShi',
    名称: '军师指导',
    所属: '左',
    常驻: false,
    条件: 'liaoTianJunShi',
    选择器: '.junshi-anniu',
    预算宽: DaoHangPeiZhi.junShiKuanDu,
  },
  {
    编号: 4,
    标识: 'biaoTi',
    名称: '会话标题',
    所属: '中',
    常驻: false,
    条件: 'youHuiHuaMing',
    选择器: '.jiaose-mingcheng-caidan',
    预算宽: 0,
  },
  {
    编号: 5,
    标识: 'zhuTi',
    名称: '深浅主题切换',
    所属: '右',
    常驻: false,
    条件: 'wuTiaoJian',
    选择器: '.zhuti-qiehuan-anniu',
    预算宽: DaoHangPeiZhi.anNiuChiCun,
  },
  {
    编号: 6,
    标识: 'tongZhi',
    名称: '通知',
    所属: '右',
    常驻: false,
    条件: 'yiDengLu',
    选择器: '.tongzhi-anniu',
    预算宽: DaoHangPeiZhi.anNiuChiCun,
  },
  {
    编号: 7,
    标识: 'fanHui',
    名称: '返回',
    所属: '左',
    常驻: false,
    条件: 'feiDengLuYe',
    选择器: '.fanhui-anniu',
    预算宽: DaoHangPeiZhi.anNiuChiCun,
  },
  {
    编号: 8,
    标识: 'zhuYe',
    名称: '主页',
    所属: '左',
    常驻: false,
    条件: 'feiDengLuYe',
    选择器: '.zhuye-anniu',
    预算宽: DaoHangPeiZhi.anNiuChiCun,
  },
  {
    编号: 9,
    标识: 'cheXiao',
    名称: '撤销',
    所属: '左',
    常驻: false,
    条件: 'feiDengLuYe',
    选择器: '.chexiao-anniu',
    预算宽: DaoHangPeiZhi.anNiuChiCun,
  },
  {
    编号: 10,
    标识: 'banBen',
    名称: '版本号',
    所属: '右',
    常驻: false,
    条件: 'wuTiaoJian',
    选择器: '.banben-wenben',
    预算宽: DaoHangPeiZhi.banBenKuanDu,
  },
  {
    编号: 11,
    标识: 'shengYin',
    名称: '声音设置',
    所属: '右',
    常驻: false,
    条件: 'wuTiaoJian',
    选择器: '.shengyin-anniu',
    预算宽: DaoHangPeiZhi.anNiuChiCun,
  },
  {
    编号: 12,
    标识: 'yuShui',
    名称: '雨水开关',
    所属: '右',
    常驻: false,
    条件: 'youCaoDiBeiJing',
    选择器: '.yushui-anniu',
    预算宽: DaoHangPeiZhi.anNiuChiCun,
  },
  {
    编号: 13,
    标识: 'fanKui',
    名称: '意见反馈',
    所属: '右',
    常驻: false,
    条件: 'yiDengLu',
    选择器: '.fankui-anniu',
    预算宽: DaoHangPeiZhi.anNiuChiCun,
  },
]

export const 顶部菜单优先级表: readonly 顶栏元素项[] = 原始优先级表.map((项) => ({
  ...项,
  常驻: 项.编号 <= 常驻编号上限,
}))

export function 取顶栏元素(标识: string): 顶栏元素项 | undefined {
  return 顶部菜单优先级表.find((项) => 项.标识 === 标识)
}

export function 取顶栏编号(标识: string): number | undefined {
  return 取顶栏元素(标识)?.编号
}

export interface 顶栏布局候选 {
  readonly 标识: string
  readonly 所属: 顶栏所属
  readonly 编号: number
  readonly 常驻: boolean
  readonly 宽: number
}

export interface 顶栏布局请求 {
  readonly 可用宽: number
  readonly 列间距: number
  readonly 组间距: number
  readonly 候选: readonly 顶栏布局候选[]
  readonly 标题宽: number
  readonly 标题最小宽: number
}

export interface 顶栏布局结果 {
  readonly 可见: ReadonlySet<string>
  readonly 左宽: number
  readonly 右宽: number
  readonly 标题宽: number
}

function 组内宽(项们: readonly 顶栏布局候选[], 间距: number): number {
  let 和 = 0
  项们.forEach((项, 序) => {
    和 += 项.宽 + (序 === 0 ? 0 : 间距)
  })
  return 和
}

function 打包一遍(
  请求: 顶栏布局请求,
  候选: readonly 顶栏布局候选[],
  标题占位: number,
): { 可见: Set<string>; 左: 顶栏布局候选[]; 右: 顶栏布局候选[] } {
  const 左: 顶栏布局候选[] = []
  const 右: 顶栏布局候选[] = []
  const 可见 = new Set<string>()
  const 排序 = [...候选].sort((甲, 乙) => 甲.编号 - 乙.编号)
  for (const 项 of 排序) {
    if (项.所属 === '中') continue
    const 目标组 = 项.所属 === '左' ? 左 : 右
    const 加后组宽 =
      组内宽(目标组, 请求.组间距) + (目标组.length === 0 ? 项.宽 : 请求.组间距 + 项.宽)
    const 其他组宽 = 组内宽(项.所属 === '左' ? 右 : 左, 请求.组间距)
    const 标题预算 = 标题占位 > 0 ? 请求.列间距 * 2 + 标题占位 : 0
    if (项.常驻 || 加后组宽 + 其他组宽 + 标题预算 <= 请求.可用宽) {
      目标组.push(项)
      可见.add(项.标识)
    }
  }
  return { 可见, 左, 右 }
}

function 试装(
  请求: 顶栏布局请求,
  候选: readonly 顶栏布局候选[],
  标题预算: number,
): 顶栏布局结果 {
  const 打包 = 打包一遍(请求, 候选, 标题预算)
  const 左宽 = 组内宽(打包.左, 请求.组间距)
  const 右宽 = 组内宽(打包.右, 请求.组间距)
  const 居中安全宽 = 请求.可用宽 - Math.max(左宽, 右宽) * 2 - 请求.列间距 * 2
  const 剩余可给宽 = 请求.可用宽 - 左宽 - 右宽 - 请求.列间距 * 2
  const 标题宽 = Math.max(0, Math.min(请求.标题宽, 居中安全宽, 剩余可给宽))
  return { 可见: 打包.可见, 左宽, 右宽, 标题宽 }
}

export function 计算顶栏布局(请求: 顶栏布局请求): 顶栏布局结果 {
  if (请求.可用宽 <= 0) {
    return { 可见: new Set(), 左宽: 0, 右宽: 0, 标题宽: 0 }
  }
  const 非标题 = 请求.候选.filter((项) => 项.所属 !== '中')
  if (请求.标题宽 <= 0) {
    return 试装(请求, 非标题, 0)
  }
  const 优先序 = 非标题
    .filter((项) => !项.常驻)
    .sort((甲, 乙) => 甲.编号 - 乙.编号)
  const 常驻项 = 非标题.filter((项) => 项.常驻)
  const 标题编号 = 请求.候选.find((项) => 项.所属 === '中')?.编号 ?? Number.POSITIVE_INFINITY
  for (let 丢弃数 = 0; 丢弃数 <= 优先序.length; 丢弃数 += 1) {
    const 下一丢弃 = 优先序[优先序.length - 丢弃数 - 1]
    if (下一丢弃 && 下一丢弃.编号 < 标题编号) break
    const 保留 = 常驻项.concat(优先序.slice(0, 优先序.length - 丢弃数))
    let 预算 = 请求.标题宽
    let 结果 = 试装(请求, 保留, 预算)
    for (let 轮次 = 0; 轮次 < 4; 轮次 += 1) {
      if (结果.标题宽 < 请求.标题最小宽) break
      const 差 = Math.abs(结果.标题宽 - 预算)
      if (差 < 0.5) break
      预算 = 结果.标题宽
      结果 = 试装(请求, 保留, 预算)
    }
    if (结果.标题宽 >= 请求.标题最小宽) return 结果
  }
  return 试装(请求, 非标题, 0)
}

