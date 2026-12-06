import { 数据库 } from '../数据库'
import { debug日志 } from '../utils/debug日志'

export async function 清理失效头像(): Promise<number> {
  try {
    const jieGuo = await 数据库.query(
      `UPDATE "用户" yh
          SET "头像" = NULL, "更新时间" = NOW()
        WHERE yh."头像" LIKE '/api/媒体/%'
          AND NOT EXISTS (
                SELECT 1
                  FROM "媒体文件" mf
                 WHERE '/api/媒体/' || mf."SHA256" = yh."头像"
              )
        RETURNING yh."ID"`,
    )
    if (jieGuo.rows.length > 0) {
      debug日志.info('媒体巡检', '清理了指向已删除媒体的头像', {
        xiang_qing: { tiao_shu: jieGuo.rows.length },
      })
    }
    return jieGuo.rows.length
  } catch (cuoWu) {
    debug日志.error('媒体巡检', '清理失效头像失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return 0
  }
}
