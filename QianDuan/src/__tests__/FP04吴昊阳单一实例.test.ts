import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

const 项目根 = resolve(__dirname, '../..')
const 源码 = readFileSync(resolve(项目根, 'public/grass-bg/scripts/block-08.js'), 'utf8')

describe('FP-04 吴昊阳单一实例：构建与挂载只有一个所有权', () => {
  it('全文件只有一处创建吴昊阳网格，命中单例后直接回调不再新建', () => {
    const 建面次数 = 源码.match(/new T\.Mesh\(/g)?.length ?? 0
    expect(建面次数).toBe(1)
    expect(源码).toContain('if (wuMesh) { qingChuChongFuWuMian(); if (cb) cb(true); return; }')
    expect(源码).toContain('window.__wuDanLiMian.userData.wuHaoYang ? window.__wuDanLiMian : null')
  })

  it('构建中再次请求复用同一回调队列，成功、失败、异常、超时四个出口都排空', () => {
    expect(源码).toContain('if (wuJianZaiTu) { wuJianZaiTu.push(cb); return; }')
    expect(源码).toContain('function paiKongJianMian(ok, dai)')
    expect(源码).not.toContain('dai !== undefined')
    expect(源码).toContain('wuJianZaiTu = null')
    expect(源码.match(/paiKongJianMian\(true, dai\)/g)?.length).toBe(1)
    expect(源码.match(/paiKongJianMian\(false, dai\)/g)?.length).toBe(2)
    expect(源码).toContain('window.__wuMeshErr = \'原图加载超时\'')
  })

  it('网格带同族标记且身份写进 window，后到闭包复用同一个实例', () => {
    expect(源码).toContain('wuMesh.userData.wuHaoYang = true;')
    expect(源码.match(/window\.__wuDanLiMian = wuMesh/g)?.length).toBe(1)
    expect(源码.match(/window\.__wuMesh = wuMesh/g)?.length).toBe(1)
  })

  it('只挂已登记的那一个网格：父节点相同不再重复 add', () => {
    expect(源码).toContain('if (wuMesh.parent !== muBiao) muBiao.add(wuMesh);')
    expect(源码.match(/\.add\(wuMesh\)/g)?.length).toBe(1)
    expect(源码).not.toContain('(isl.group || scene).add(wuMesh)')
  })

  it('挂载前清掉场景内其它同族面，且排除当前实例与共用贴图', () => {
    expect(源码).toContain('if (o !== wuMesh && o.isMesh && o.userData && o.userData.wuHaoYang)')
    expect(源码).toContain('qingChuChongFuWuMian();')
    expect(源码).toContain('if (tieTu && !(baoLiuTieTu && baoLiuTieTu.map === tieTu)) tieTu.dispose();')
    expect(源码.indexOf('qingChuChongFuWuMian();')).toBeLessThan(源码.indexOf('muBiao.add(wuMesh)'))
  })

  it('失败态先于挂载判定，绝不把未布局的网格挂进场景', () => {
    const 失败门 = 源码.indexOf('if (miss > total * 0.02) return false;')
    const 挂载 = 源码.indexOf('muBiao.add(wuMesh)')
    expect(失败门).toBeGreaterThan(-1)
    expect(挂载).toBeGreaterThan(失败门)
    expect(源码).toContain('wuApplyLift();')
    expect(源码.indexOf('wuApplyLift();')).toBeLessThan(挂载)
  })

  it('布局入口只接受矩形，死参数已删除', () => {
    expect(源码).toContain('function layoutWuGroundMesh(rect) {')
    expect(源码).not.toContain('function layoutWuGroundMesh(rect, imgW, imgH)')
  })

  it('尺寸变化仍然去抖重铺，且有秃斑重算', () => {
    expect(源码).toContain("window.addEventListener('resize', function () { puWu(); });")
    expect(源码).toContain('function chongPaiWu()')
    expect(源码).toMatch(/bareDone = false;\s*\n\s*try \{ makeBare\(\); \}/)
  })
})

const 建面片段 = 源码.slice(
  源码.indexOf('var wuJianZaiTu = null, wuJianChaoShi = null;'),
  源码.indexOf('    // 把网格摆到地面上'),
)

interface 假面 {
  geometry: { dispose: () => void; 已释放: boolean }
  material: { dispose: () => void; map: { dispose: () => void } | null; 已释放: boolean }
  userData: Record<string, unknown>
  parent: unknown
  frustumCulled: boolean
  renderOrder: number
}

function 建沙箱() {
  const 图列: Array<{ onload: (() => void) | null; onerror: (() => void) | null; src: string; naturalWidth: number; naturalHeight: number }> = []
  const 材质列: Array<{ 已释放: boolean; map: { dispose: () => void } | null; dispose: () => void }> = []
  let 建面数 = 0

  class 假几何 {
    已释放 = false
    dispose() { this.已释放 = true }
  }
  class 假贴图 {
    已释放 = false
    colorSpace = ''
    needsUpdate = false
    dispose() { this.已释放 = true }
  }
  class 假材质 {
    已释放 = false
    map: 假贴图 | null = null
    onBeforeCompile: ((sh: unknown) => void) | null = null
    constructor(参: { map?: 假贴图 }) {
      this.map = 参.map ?? null
    }
    dispose() { this.已释放 = true }
  }
  class 假网格 {
    geometry: 假几何
    material: 假材质
    userData: Record<string, unknown> = {}
    parent: unknown = null
    frustumCulled = true
    renderOrder = 0
    constructor(几何: 假几何, 材质: 假材质) {
      建面数 += 1
      this.geometry = 几何
      this.material = 材质
    }
  }
  const THREE = {
    Mesh: 假网格,
    PlaneGeometry: class { constructor() {} },
    CanvasTexture: 假贴图,
    MeshBasicMaterial: class extends 假材质 {
      constructor(参: { map?: 假贴图 }) {
        super(参)
        材质列.push(this)
      }
    },
  }
  class 假图 {
    onload: (() => void) | null = null
    onerror: (() => void) | null = null
    naturalWidth = 2
    naturalHeight = 2
    src = ''
    constructor() { 图列.push(this) }
  }
  const 文档 = {
    createElement: () => ({ width: 0, height: 0, getContext: () => ({ drawImage: () => {} }) }),
  }
  const 窗口对象: Record<string, unknown> = {
    __THREE: THREE,
    __wuMeshErr: null,
  }
  const 工厂 = new Function(
    'window',
    'Image',
    'document',
    [
      'var WU_SEG = 28, WU_ALPHA_TEST = 0.5, WU_ACES_SRC = "";',
      'var wuMesh = window.__wuDanLiMian || null;',
      'var 释放次数 = 0;',
      'function shiFangWuMian(m) { 释放次数++; if (m.material && m.material.map) m.material.map.dispose(); }',
      'function qingChuChongFuWuMian() { return 0; }',
      'var scene = { traverse: function () {} };',
      建面片段,
      'return { 建面: buildWuGroundMesh, 取: function () { return { wuMesh: wuMesh, 在飞: wuJianZaiTu }; }, 取释放次数: function () { return 释放次数; } };',
    ].join('\n'),
  )
  const 沙箱 = 工厂(窗口对象, 假图, 文档)
  return { 沙箱, 图列, 材质列, 窗口对象, 取建面数: () => 建面数 }
}

describe('FP-04 吴昊阳单一实例：构建单飞行为', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('并发两次请求只发起一次图片加载，完成时两个回调都拿到同一实例', () => {
    const { 沙箱, 图列, 取建面数 } = 建沙箱()
    const 结果: boolean[] = []
    沙箱.建面((ok: boolean) => 结果.push(ok))
    沙箱.建面((ok: boolean) => 结果.push(ok))
    expect(图列.length).toBe(1)
    expect(结果).toEqual([])
    图列[0].onload?.()
    expect(结果).toEqual([true, true])
    expect(取建面数()).toBe(1)
    expect(沙箱.取().wuMesh).not.toBeNull()
    expect(沙箱.取().wuMesh.userData.wuHaoYang).toBe(true)
  })

  it('已建好之后再请求立即同步回调且不新建网格', () => {
    const { 沙箱, 图列, 取建面数 } = 建沙箱()
    沙箱.建面(() => {})
    图列[0].onload?.()
    const 首面 = 沙箱.取().wuMesh
    let 立即 = false
    沙箱.建面((ok: boolean) => { 立即 = ok })
    expect(立即).toBe(true)
    expect(沙箱.取().wuMesh).toBe(首面)
    expect(取建面数()).toBe(1)
    expect(图列.length).toBe(1)
  })

  it('图片失败时排空全部等待者并允许下一次重新发起', () => {
    const { 沙箱, 图列 } = 建沙箱()
    const 结果: boolean[] = []
    沙箱.建面((ok: boolean) => 结果.push(ok))
    沙箱.建面((ok: boolean) => 结果.push(ok))
    图列[0].onerror?.()
    expect(结果).toEqual([false, false])
    expect(沙箱.取().wuMesh).toBeNull()
    expect(沙箱.取().在飞).toBeNull()
    沙箱.建面((ok: boolean) => 结果.push(ok))
    expect(图列.length).toBe(2)
  })

  it('超时后迟到的旧请求不得清掉新一代已挂载的网格', () => {
    vi.useFakeTimers()
    const { 沙箱, 图列 } = 建沙箱()
    const 结果: boolean[] = []
    沙箱.建面((ok: boolean) => 结果.push(ok))
    vi.advanceTimersByTime(15000)
    expect(结果).toEqual([false])
    const 旧图 = 图列[0]
    沙箱.建面((ok: boolean) => 结果.push(ok))
    图列[1].onload?.()
    expect(结果).toEqual([false, true])
    const 新面 = 沙箱.取().wuMesh
    expect(新面).not.toBeNull()
    旧图.onload?.()
    旧图.onerror?.()
    expect(沙箱.取().wuMesh).toBe(新面)
    expect(沙箱.取释放次数()).toBe(0)
  })

  it('图片既不成功也不失败时按超时排空，不把请求永久卡住', () => {
    vi.useFakeTimers()
    const { 沙箱, 图列, 取建面数 } = 建沙箱()
    const 结果: boolean[] = []
    沙箱.建面((ok: boolean) => 结果.push(ok))
    沙箱.建面((ok: boolean) => 结果.push(ok))
    vi.advanceTimersByTime(14999)
    expect(结果).toEqual([])
    vi.advanceTimersByTime(1)
    expect(结果).toEqual([false, false])
    expect(沙箱.取().在飞).toBeNull()
    expect(取建面数()).toBe(0)
    expect(图列.length).toBe(1)
  })
})
