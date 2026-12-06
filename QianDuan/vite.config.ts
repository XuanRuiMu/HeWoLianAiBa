import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'
import fs from 'node:fs'
import path from 'node:path'
import net from 'node:net'
import { 同步图片资源, 定位真源根 } from './scripts/同步图片资源.js'
import { 解析真源文件 } from './scripts/图片真源解析.mjs'
import { 按内容取指纹, 按修改时间取指纹, 生成军师头像优化产物 } from './scripts/图片产物.mjs'
import { 军师头像路径, 应用图标渐变 } from './src/config/图片资源映射.ts'

function jieXiHouDuanDiZhi(): { zhuJi: string; duanKou: number } {
  try {
    const diZhi = new URL(process.env.VITE_API_PROXY_TARGET || 'http://localhost:3000')
    return {
      zhuJi: diZhi.hostname,
      duanKou: Number(diZhi.port) || (diZhi.protocol === 'https:' ? 443 : 80),
    }
  } catch {
    return { zhuJi: 'localhost', duanKou: 3000 }
  }
}

function chuangJianHouDuanTanZhen() {
  const { zhuJi, duanKou } = jieXiHouDuanDiZhi()
  const huanCunHaoMiao = 1000
  let shangCiJieGuo = false
  let shangCiJianCha = 0
  let zaiTu: Promise<boolean> | null = null
  return async (): Promise<boolean> => {
    const xianZai = Date.now()
    if (xianZai - shangCiJianCha < huanCunHaoMiao) return shangCiJieGuo
    if (zaiTu) return zaiTu
    zaiTu = new Promise<boolean>((jieShu) => {
      const taoJie = net.connect({ host: zhuJi, port: duanKou })
      const shouWei = (keDa: boolean) => {
        taoJie.removeAllListeners()
        taoJie.destroy()
        shangCiJieGuo = keDa
        shangCiJianCha = Date.now()
        zaiTu = null
        jieShu(keDa)
      }
      taoJie.setTimeout(300)
      taoJie.once('connect', () => shouWei(true))
      taoJie.once('timeout', () => shouWei(false))
      taoJie.once('error', () => shouWei(false))
    })
    return zaiTu
  }
}

function 版本戳插件() {
  return {
    name: 'ban-ben-chuo',
    async buildStart() {
      await fs.promises
        .writeFile(path.resolve(process.cwd(), 'public/version.txt'), String(Date.now()))
        .catch(() => undefined)
    },
  }
}

function 体积门禁插件() {
  const MAX_DIST_SIZE_MB = 15
  return {
    name: 'ti-ji-men-jin',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist')
      if (!fs.existsSync(distDir)) return
      let totalSize = 0
      function walk(dir: string) {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const fullPath = path.join(dir, entry.name)
          if (entry.isDirectory()) walk(fullPath)
          else totalSize += fs.statSync(fullPath).size
        }
      }
      walk(distDir)
      const sizeMB = totalSize / 1024 / 1024

      console.log(`[体积门禁] dist 总大小: ${sizeMB.toFixed(2)} MB (限制: ${MAX_DIST_SIZE_MB} MB)`)
      if (sizeMB > MAX_DIST_SIZE_MB) {
        throw new Error(`构建产物体积 ${sizeMB.toFixed(2)} MB 超过限制 ${MAX_DIST_SIZE_MB} MB`)
      }
    },
  }
}

function 计算图片内容指纹(真源根: string): Record<string, string> {
  const 文件 = path.join(真源根, ...军师头像路径.split('/'))
  if (!fs.existsSync(文件)) return {}
  return { [军师头像路径]: 按内容取指纹(文件) }
}

interface 军师头像优化产物信息 {
  产物路径: string
  缓存文件: string
}

function 图片同步插件(优化产物: 军师头像优化产物信息 | null) {
  return {
    name: 'tu-pian-tong-bu',
    apply: 'build' as const,
    closeBundle() {
      同步图片资源(path.resolve(process.cwd(), 'dist'), {
        替换: 优化产物
          ? [{ 覆盖产物路径: 军师头像路径, 源文件: 优化产物.缓存文件, 产物路径: 优化产物.产物路径 }]
          : [],
      })
    },
  }
}

const 图片MIME映射: Readonly<Record<string, string>> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
}

type 图片请求 = { url?: string; headers: Record<string, string | string[] | undefined> }
type 图片响应 = {
  statusCode: number
  setHeader: (ming: string, zhi: string | number) => void
  end: (ti?: string | Buffer) => void
}

function 发送图片文件(目标文件: string, qingQiu: 图片请求, xiangYing: 图片响应): void {
  const 数据 = fs.readFileSync(目标文件)
  xiangYing.setHeader(
    'Content-Type',
    图片MIME映射[path.extname(目标文件).toLowerCase()] ?? 'application/octet-stream',
  )
  xiangYing.setHeader('Accept-Ranges', 'bytes')
  xiangYing.setHeader('Cache-Control', 'no-cache')
  xiangYing.setHeader('ETag', `W/"${按修改时间取指纹(目标文件)}"`)
  const 范围 = String(qingQiu.headers.range ?? '')
  const 命中 = /^bytes=(\d*)-(\d*)$/.exec(范围)
  if (!命中) {
    xiangYing.statusCode = 200
    xiangYing.setHeader('Content-Length', 数据.length)
    xiangYing.end(数据)
    return
  }
  const 起 = 命中[1] === '' ? 0 : Number(命中[1])
  const 止 = 命中[2] === '' ? 数据.length - 1 : Math.min(Number(命中[2]), 数据.length - 1)
  if (起 > 止 || 起 >= 数据.length) {
    xiangYing.statusCode = 416
    xiangYing.setHeader('Content-Range', `bytes */${数据.length}`)
    xiangYing.end()
    return
  }
  const 片段 = 数据.subarray(起, 止 + 1)
  xiangYing.statusCode = 206
  xiangYing.setHeader('Content-Range', `bytes ${起}-${止}/${数据.length}`)
  xiangYing.setHeader('Content-Length', 片段.length)
  xiangYing.end(片段)
}

function 图片真源中间件() {
  return {
    name: 'tu-pian-zhen-yuan',
    apply: 'serve' as const,
    configureServer(fuWuQi: JianTingFuWuQi) {
      const 真源根 = 定位真源根()
      fuWuQi.middlewares.use((qingQiu: 图片请求, xiangYing: 图片响应, xiaYiBu: () => void) => {
        const 目标文件 = 解析真源文件(真源根, String(qingQiu.url || ''))
        if (目标文件 === '' || !fs.existsSync(目标文件) || !fs.statSync(目标文件).isFile())
          return xiaYiBu()
        发送图片文件(目标文件, qingQiu, xiangYing)
      })
    },
  }
}

const houDuanKeDa = chuangJianHouDuanTanZhen()

const HOU_DUAN_WEI_JIU_XU_LU_JING = '/__houduan-weijiu-xu'

const DAI_LI_QIAN_ZHUI = ['/api', '/socket.io']

type JianTingQingQiu = { url?: string; headers: Record<string, string | undefined> }
type JianTingXiangYing = {
  statusCode: number
  setHeader: (ming: string, zhi: string) => void
  end: (ti?: string) => void
}
type JianTingFuWuQi = {
  middlewares: { use: (chuLi: unknown) => void }
  httpServer: { on: (shiJian: string, chuLi: unknown) => void } | null
}

function houDuanWeiJiuXuZhongJianJian() {
  return {
    name: 'hou-duan-wei-jiu-xu',
    apply: 'serve' as const,
    configureServer(fuWuQi: JianTingFuWuQi) {
      fuWuQi.middlewares.use(
        (qingQiu: JianTingQingQiu, xiangYing: JianTingXiangYing, xiaYiBu: () => void) => {
          const luJing = String(qingQiu.url || '')
          if (!DAI_LI_QIAN_ZHUI.some((qianZhui) => luJing.startsWith(qianZhui))) return xiaYiBu()
          void houDuanKeDa().then((keDa) => {
            if (keDa) return xiaYiBu()
            xiangYing.statusCode = 502
            xiangYing.setHeader('Content-Type', 'application/json; charset=utf-8')
            xiangYing.setHeader('Retry-After', '2')
            xiangYing.end(JSON.stringify({ cheng_gong: false, cuo_wu_ma: 'HOU_DUAN_WEI_JIU_XU' }))
          })
        },
      )
      fuWuQi.httpServer?.on(
        'upgrade',
        (qingQiu: JianTingQingQiu, taoJie: { destroy: () => void }) => {
          if (String(qingQiu.url || '') !== HOU_DUAN_WEI_JIU_XU_LU_JING) return
          taoJie.destroy()
        },
      )
    },
  }
}

export default defineConfig(async ({ command }) => {
  const 真源根 = 定位真源根()
  const 优化产物 =
    command === 'build'
      ? await 生成军师头像优化产物(
          真源根,
          path.resolve(process.cwd(), 'node_modules/.cache/图片优化'),
        )
      : null
  return {
    define: {
      __图片内容指纹__: JSON.stringify(计算图片内容指纹(真源根)),
      __图片优化产物__: JSON.stringify(
        优化产物 ? { [军师头像路径]: { 路径: 优化产物.产物路径, 指纹: 优化产物.摘要 } } : {},
      ),
    },
    test: {
      environment: 'jsdom',
      environmentOptions: {
        jsdom: { url: 'http://localhost:9/' },
      },
      css: true,
      globals: true,
      setupFiles: ['./src/__tests__/setup.ts'],
      pool: 'threads',
      testTimeout: 15000,
      include: ['src/**/*.test.ts'],
      exclude: ['node_modules/', 'src/**/__tests__/**/*.d.ts', 'tests/**/*'],
      coverage: {
        provider: 'v8',
        reporter: ['text', 'text-summary', 'html', 'lcov'],
        reportsDirectory: './coverage',
        thresholds: {
          lines: 68,
          functions: 62,
          branches: 57,
          statements: 65,
        },
        exclude: [
          'node_modules/',
          'src/**/*.d.ts',
          'src/入口.ts',
          'src/vite-env.d.ts',
          'src/env.d.ts',
          'coverage/',
        ],
      },
    },
    plugins: [
      houDuanWeiJiuXuZhongJianJian(),
      版本戳插件(),
      图片真源中间件(),
      图片同步插件(优化产物),
      体积门禁插件(),
      vue({
        template: {
          compilerOptions: {
            isCustomElement: (biaoQian: string) => biaoQian.startsWith('cropper-'),
          },
        },
      }),
      VitePWA({
        injectRegister: false,
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'icons.svg'],
        manifest: {
          name: '和我恋爱吧',
          short_name: '恋爱吧',
          description: 'AI 恋爱模拟聊天应用',
          theme_color: 应用图标渐变[0],
          background_color: '#FFFFFF',
          display: 'standalone',
          start_url: '/',
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff,woff2,ttf,eot}'],
          globIgnores: ['grass-bg/**'],
          runtimeCaching: [
            {
              urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'image-cache',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 30 * 24 * 60 * 60,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\.(?:woff|woff2|ttf|eot)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'font-cache',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 365 * 24 * 60 * 60,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
      }),
    ],
    resolve: {
      alias: {
        '@': '/src',
      },
    },
    build: {
      chunkSizeWarningLimit: 800,
      sourcemap: false,
      rollupOptions: {
        output: {},
      },
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: process.env.VITE_API_PROXY_TARGET || 'http://localhost:3000',
          changeOrigin: true,
          bypass: async (qingQiu) => {
            if (await houDuanKeDa()) return undefined
            return '/__houduan-weijiu-xu'
          },
        },
        '/socket.io': {
          target: process.env.VITE_API_PROXY_TARGET || 'http://localhost:3000',
          ws: true,
          bypass: async (qingQiu) => {
            if (await houDuanKeDa()) return undefined
            return '/__houduan-weijiu-xu'
          },
        },
      },
    },
  }
})
