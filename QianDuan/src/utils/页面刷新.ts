const ZhongQuRuKouChaoShiHaoMiao = 1200

export function 刷新当前页面(): void {
  window.location.reload()
}

export async function 强制刷新当前页面(): Promise<void> {
  await qingKongHuanCun()
  await qiangZhiZhongQuRuKou()
  window.location.reload()
}

async function qingKongHuanCun(): Promise<void> {
  const cunChu = globalThis.caches
  if (!cunChu || typeof cunChu.keys !== 'function') return
  try {
    const jianLieBiao = await cunChu.keys()
    await Promise.all(
      jianLieBiao.map((jian) =>
        cunChu.delete(jian).catch(() => false),
      ),
    )
  } catch {
    return
  }
}

async function qiangZhiZhongQuRuKou(): Promise<void> {
  const guanLiQi = globalThis.navigator?.serviceWorker
  if (guanLiQi && typeof guanLiQi.getRegistrations === 'function') {
    try {
      const zhuCeLieBiao = await guanLiQi.getRegistrations()
      await Promise.all(
        zhuCeLieBiao.map((zhuCe) =>
          zhuCe.unregister().catch(() => false),
        ),
      )
    } catch {
      return
    }
  }
  if (typeof fetch !== 'function' || typeof window === 'undefined') return
  const kongZhiQi =
    typeof AbortController === 'function' ? new AbortController() : null
  const dingShiQi = kongZhiQi
    ? setTimeout(() => kongZhiQi.abort(), ZhongQuRuKouChaoShiHaoMiao)
    : null
  try {
    await fetch(window.location.href, {
      cache: 'reload',
      credentials: 'same-origin',
      signal: kongZhiQi?.signal,
    })
  } catch {
    return
  } finally {
    if (dingShiQi !== null) clearTimeout(dingShiQi)
  }
}
