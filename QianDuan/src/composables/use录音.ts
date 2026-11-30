import { ref } from 'vue'
import { DuoMeiTiPeiZhi, LuYinPeiZhi } from '@/config/消息配置'
import { huoQuFanYi } from '@/config/翻译表'
import { ceLiangYinPinShiChang } from '@/composables/use语音播放'
import { sheZhiJiaoHuLaiYuan, 录音交互方式 } from '@/utils/录音交互'

const LuYinShangHuaQuXiaoJuLi = 80
const LuYinHuaDongZhuanWenZiJuLi = 100
const LuYinTingZhiDengDaiHaoMiao = 2000
const LuYinCaiYangJianGeHaoMiao = 60
const LuYinQiangDuFangDa = 4

interface Use录音依赖 {
  sheZhiCuoWu: (xinXi: string) => void
  faSongYuYin: (
    erJinZhiDuiXiang: Blob,
    fuJia: { shiChangHaoMiao: number; wenJianMing: string },
  ) => Promise<unknown>
  faSongZhuanWenZi?: (
    erJinZhiDuiXiang: Blob,
    fuJia: { shiChangHaoMiao: number; wenJianMing: string },
  ) => Promise<boolean>
  gunDongDaoDiBu: () => void
}

export function use录音(yiLai: Use录音依赖) {
  const luYinMoShi = ref(false)
  const luYinZhong = ref(false)
  const luYinMiao = ref(0)
  const luYinShangHuaQuXiao = ref(false)
  const luYinHuaDongZhuanWenZi = ref(false)
  const luYinBoXing = ref<number[]>(
    Array.from({ length: LuYinPeiZhi.dianPingTiaoShu }, () => 0),
  )
  let yinPinShangXiaWen: AudioContext | null = null
  let yinPinFenXiQi: AnalyserNode | null = null
  let yinPinYuanJieDian: MediaStreamAudioSourceNode | null = null
  let yinPinCaiYangShuJu: Uint8Array<ArrayBuffer> | null = null
  let yinPinCaiYangZhen: number | null = null
  let yinPinShangCiCaiYangHaoMiao = 0
  let yinPinYiCaiYang = false
  let meiTiLuYinQi: MediaRecorder | null = null
  let luYinLiuPian: MediaStream | null = null
  let luYinKuaiLieBiao: Blob[] = []
  let luYinJiShiQi: ReturnType<typeof setInterval> | null = null
  let luYinKaiShiHaoMiao = 0
  let luYinQiDianY: number | null = null
  let luYinQiDianX: number | null = null
  let luYinQiBuChuLiZhong = false
  let benCiJieSuanZhong = false
  let kaiShiDaiCi = 0
  let maiKeFengQuanXianYiWen = false
  let yuReLiuPianChengNuo: Promise<MediaStream> | null = null
  let yuReLiuPian: MediaStream | null = null

  function tingZhiYuReLiuPian(): void {
    if (yuReLiuPian) {
      yuReLiuPian.getTracks().forEach((guiDao) => guiDao.stop())
      yuReLiuPian = null
    }
  }

  function qieHuanLuYinMoShi() {
    if (luYinZhong.value) return
    luYinMoShi.value = !luYinMoShi.value
    if (luYinMoShi.value) void yuReMaiKeFengQuanXian()
    else tingZhiYuReLiuPian()
  }

  function guanBiLuYinMoShi() {
    if (luYinZhong.value) {
      void wanChengLuYin(false)
      return
    }
    luYinMoShi.value = false
  }

  function zhunBeiLuYin(shiJian?: PointerEvent): void {
    if (luYinZhong.value || luYinQiBuChuLiZhong) return
    const fangShi = sheZhiJiaoHuLaiYuan(shiJian)
    luYinMoShi.value = true
    if (fangShi === 'anZhu') {
      void yuReMaiKeFengQuanXian()
      return
    }
    tingZhiYuReLiuPian()
    void kaiShiLuYin()
  }

  async function yuReMaiKeFengQuanXian(): Promise<void> {
    if (maiKeFengQuanXianYiWen) return
    if (!navigator.mediaDevices?.getUserMedia) {
      yiLai.sheZhiCuoWu(huoQuFanYi('duoMeiTi', 'luYinFeiAnQuanShangXiaWen'))
      return
    }
    maiKeFengQuanXianYiWen = true
    try {
      yuReLiuPianChengNuo = navigator.mediaDevices.getUserMedia({ audio: true })
      yuReLiuPian = await yuReLiuPianChengNuo
    } catch {
      maiKeFengQuanXianYiWen = false
      yiLai.sheZhiCuoWu(huoQuFanYi('duoMeiTi', 'luYinQuanXianBeiJu'))
    } finally {
      yuReLiuPianChengNuo = null
    }
  }

  function tingZhiFenXi() {
    if (yinPinCaiYangZhen !== null) {
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(yinPinCaiYangZhen)
      yinPinCaiYangZhen = null
    }
    if (yinPinYuanJieDian) {
      try {
        yinPinYuanJieDian.disconnect()
      } catch {
        /* 忽略 */
      }
      yinPinYuanJieDian = null
    }
    if (yinPinFenXiQi) {
      try {
        yinPinFenXiQi.disconnect()
      } catch {
        /* 忽略 */
      }
      yinPinFenXiQi = null
    }
    if (yinPinShangXiaWen) {
      const shangXiaWen = yinPinShangXiaWen
      yinPinShangXiaWen = null
      try {
        void shangXiaWen.close().catch(() => undefined)
      } catch {
        /* 忽略 */
      }
    }
    yinPinCaiYangShuJu = null
    yinPinShangCiCaiYangHaoMiao = 0
    yinPinYiCaiYang = false
    luYinBoXing.value = Array.from({ length: LuYinPeiZhi.dianPingTiaoShu }, () => 0)
  }

  function caiYangJieZou(shijianHaoMiao: number) {
    const fenXiQi = yinPinFenXiQi
    const shuJu = yinPinCaiYangShuJu
    if (!fenXiQi || !shuJu) return
    if (shijianHaoMiao - yinPinShangCiCaiYangHaoMiao >= LuYinCaiYangJianGeHaoMiao) {
      yinPinShangCiCaiYangHaoMiao = shijianHaoMiao
      fenXiQi.getByteTimeDomainData(shuJu)
      let pingFangHe = 0
      for (let xiaBiao = 0; xiaBiao < shuJu.length; xiaBiao++) {
        const pianYi = (shuJu[xiaBiao] - 128) / 128
        pingFangHe += pianYi * pianYi
      }
      const qiangDu = Math.min(1, Math.sqrt(pingFangHe / shuJu.length) * LuYinQiangDuFangDa)
      if (!yinPinYiCaiYang) {
        yinPinYiCaiYang = true
        luYinBoXing.value = Array.from(
          { length: LuYinPeiZhi.dianPingTiaoShu },
          () => qiangDu,
        )
      } else {
        luYinBoXing.value = [...luYinBoXing.value.slice(1), qiangDu]
      }
    }
    if (typeof requestAnimationFrame === 'function') {
      yinPinCaiYangZhen = requestAnimationFrame(caiYangJieZou)
    }
  }

  function kaiShiFenXi(liuPian: MediaStream) {
    tingZhiFenXi()
    if (typeof window === 'undefined') return
    const chuangKou = window as Window & { webkitAudioContext?: typeof AudioContext }
    const GouZao = window.AudioContext ?? chuangKou.webkitAudioContext
    if (!GouZao) return
    let shangXiaWen: AudioContext | null = null
    try {
      shangXiaWen = new GouZao()
      const shangXiaWenDangQian = shangXiaWen
      const yuanJieDian = shangXiaWenDangQian.createMediaStreamSource(liuPian)
      const fenXiQi = shangXiaWenDangQian.createAnalyser()
      fenXiQi.fftSize = 1024
      fenXiQi.smoothingTimeConstant = 0.4
      yuanJieDian.connect(fenXiQi)
      yinPinShangXiaWen = shangXiaWenDangQian
      yinPinYuanJieDian = yuanJieDian
      yinPinFenXiQi = fenXiQi
      yinPinCaiYangShuJu = new Uint8Array(fenXiQi.fftSize)
      yinPinYiCaiYang = false
      if (shangXiaWenDangQian.state === 'suspended') {
        void shangXiaWenDangQian.resume().catch(() => undefined)
      }
      if (typeof requestAnimationFrame === 'function') {
        yinPinCaiYangZhen = requestAnimationFrame(caiYangJieZou)
      }
    } catch {
      if (shangXiaWen) {
        try {
          void shangXiaWen.close().catch(() => undefined)
        } catch {
          /* 忽略 */
        }
      }
      tingZhiFenXi()
    }
  }

  function qingLiLuYinZiYuan() {
    tingZhiFenXi()
    if (luYinJiShiQi) {
      clearInterval(luYinJiShiQi)
      luYinJiShiQi = null
    }
    const luYinQi = meiTiLuYinQi
    meiTiLuYinQi = null
    if (luYinQi) {
      luYinQi.ondataavailable = null
      luYinQi.onerror = null
      try {
        if (luYinQi.state !== 'inactive') luYinQi.stop()
      } catch {
        /* 忽略 */
      }
    }
    if (luYinLiuPian) {
      luYinLiuPian.getTracks().forEach((guiDao) => guiDao.stop())
      luYinLiuPian = null
    }
    tingZhiYuReLiuPian()
    luYinZhong.value = false
    luYinShangHuaQuXiao.value = false
    luYinHuaDongZhuanWenZi.value = false
    luYinQiDianY = null
    luYinQiDianX = null
  }

  function dengDaiLuYinTingZhi(luYinQi: MediaRecorder): Promise<void> {
    return new Promise<void>((jieJue) => {
      const dingShi = setTimeout(jieJue, LuYinTingZhiDengDaiHaoMiao)
      luYinQi.addEventListener(
        'stop',
        () => {
          clearTimeout(dingShi)
          jieJue()
        },
        { once: true },
      )
      try {
        if (luYinQi.state !== 'inactive') luYinQi.stop()
        else {
          clearTimeout(dingShi)
          jieJue()
        }
      } catch {
        clearTimeout(dingShi)
        jieJue()
      }
    })
  }

  async function wanChengLuYin(faSong: boolean, zhuanWenZi = false) {
    if (benCiJieSuanZhong) return
    const luYinQi = meiTiLuYinQi
    if (!luYinQi) {
      qingLiLuYinZiYuan()
      return
    }
    benCiJieSuanZhong = true
    const yongShiHaoMiao = Date.now() - luYinKaiShiHaoMiao
    try {
      await dengDaiLuYinTingZhi(luYinQi)
    } finally {
      qingLiLuYinZiYuan()
      benCiJieSuanZhong = false
    }
    const kuaiLieBiao = luYinKuaiLieBiao
    const mime = luYinQi.mimeType || 'audio/webm'

    if (!faSong) {
      luYinMoShi.value = false
      return
    }
    if (!luYinMoShi.value) luYinMoShi.value = true

    if (yongShiHaoMiao < DuoMeiTiPeiZhi.yuYinZuiDuanMiao * 1000) {
      yiLai.sheZhiCuoWu(huoQuFanYi('duoMeiTi', 'shuoHuaTaiDuan'))
      luYinMoShi.value = false
      return
    }
    luYinMoShi.value = false
    if (kuaiLieBiao.length === 0) return
    const erJinZhiDuiXiang = new Blob(kuaiLieBiao, { type: mime })
    const kuoZhanMing = mime.includes('mp4')
      ? 'm4a'
      : mime.includes('ogg')
        ? 'ogg'
        : mime.includes('mpeg') || mime.includes('mp3')
          ? 'mp3'
          : mime.includes('wav')
            ? 'wav'
            : mime.includes('aac')
              ? 'aac'
              : 'webm'
    const ceLiangDiZhi = URL.createObjectURL(erJinZhiDuiXiang)
    let ceLiangHaoMiao: number | null
    try {
      ceLiangHaoMiao = await ceLiangYinPinShiChang(
        ceLiangDiZhi,
        DuoMeiTiPeiZhi.yuYinFaSongCeLiangChaoShiHaoMiao,
      )
    } finally {
      URL.revokeObjectURL(ceLiangDiZhi)
    }
    if (ceLiangHaoMiao === null) {
      console.warn('[录音] 语音时长实测失败，回退墙钟耗时:', yongShiHaoMiao)
    }
    const fuJia = {
      shiChangHaoMiao: Math.round(ceLiangHaoMiao ?? yongShiHaoMiao),
      wenJianMing: `yuyin-${Date.now()}.${kuoZhanMing}`,
    }
    if (zhuanWenZi && yiLai.faSongZhuanWenZi) {
      const yiChengGong = await yiLai.faSongZhuanWenZi(erJinZhiDuiXiang, fuJia)
      if (!yiChengGong) {
        yiLai.sheZhiCuoWu(huoQuFanYi('liaoTian', 'yuYinZhuanWenZiShiBai'))
        return
      }
    } else {
      await yiLai.faSongYuYin(erJinZhiDuiXiang, fuJia)
    }
    yiLai.gunDongDaoDiBu()
  }

  async function kaiShiLuYin() {
    if (luYinZhong.value || luYinQiBuChuLiZhong) return
    luYinQiBuChuLiZhong = true
    const benCiDaiCi = ++kaiShiDaiCi
    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      yiLai.sheZhiCuoWu(huoQuFanYi('duoMeiTi', 'luYinFeiAnQuanShangXiaWen'))
      luYinQiBuChuLiZhong = false
      return
    }
    let liuPian: MediaStream
    const yuReChengNuo = yuReLiuPianChengNuo
    try {
      liuPian =
        (yuReChengNuo ? await yuReChengNuo : null) ??
        yuReLiuPian ??
        (await navigator.mediaDevices.getUserMedia({ audio: true }))
    } catch {
      yiLai.sheZhiCuoWu(huoQuFanYi('duoMeiTi', 'luYinShiBai'))
      luYinQiBuChuLiZhong = false
      return
    }
    yuReLiuPian = null
    if (benCiDaiCi !== kaiShiDaiCi) {
      liuPian.getTracks().forEach((guiDao) => guiDao.stop())
      luYinQiBuChuLiZhong = false
      return
    }

    const houXuanMime = ['audio/webm;codecs=opus', 'audio/webm']
    const zhiChiMime =
      houXuanMime.find((mime) => {
        try {
          return MediaRecorder.isTypeSupported(mime)
        } catch {
          return false
        }
      }) || ''

    let luYinQi: MediaRecorder
    try {
      luYinQi = zhiChiMime
        ? new MediaRecorder(liuPian, { mimeType: zhiChiMime })
        : new MediaRecorder(liuPian)
    } catch {
      liuPian.getTracks().forEach((guiDao) => guiDao.stop())
      yiLai.sheZhiCuoWu(huoQuFanYi('duoMeiTi', 'luYinShiBai'))
      luYinQiBuChuLiZhong = false
      return
    }
    luYinQiBuChuLiZhong = false

    luYinLiuPian = liuPian
    meiTiLuYinQi = luYinQi
    luYinKuaiLieBiao = []
    luYinQi.ondataavailable = (shiJian) => {
      if (shiJian.data && shiJian.data.size > 0) luYinKuaiLieBiao.push(shiJian.data)
    }
    luYinQi.onerror = () => {
      void wanChengLuYin(false).then(() => {
        luYinMoShi.value = false
        yiLai.sheZhiCuoWu(huoQuFanYi('duoMeiTi', 'luYinShiBai'))
      })
    }

    luYinKaiShiHaoMiao = Date.now()
    luYinMiao.value = 0
    luYinZhong.value = true
    luYinShangHuaQuXiao.value = false
    luYinHuaDongZhuanWenZi.value = false
    luYinQiDianY = null
    luYinQiDianX = null
    kaiShiFenXi(liuPian)
    luYinQi.start()

    luYinJiShiQi = setInterval(() => {
      luYinMiao.value = Math.floor((Date.now() - luYinKaiShiHaoMiao) / 1000)
      if (luYinMiao.value >= DuoMeiTiPeiZhi.yuYinZuiDaMiao) {
        songKaiLuYin()
      }
    }, 1000)
  }

  function songKaiLuYin() {
    if (!luYinZhong.value) {
      kaiShiDaiCi++
      luYinQiBuChuLiZhong = false
      return
    }
    void wanChengLuYin(!luYinShangHuaQuXiao.value, luYinHuaDongZhuanWenZi.value)
  }

  function dianJiLuYin() {
    if (luYinZhong.value) void wanChengLuYin(true)
    else void kaiShiLuYin()
  }

  function zhuanWenZiLuYin() {
    if (!luYinZhong.value) return
    luYinHuaDongZhuanWenZi.value = true
    void wanChengLuYin(true, true)
  }

  function quXiaoLuYin() {
    kaiShiDaiCi++
    if (!luYinZhong.value) return
    void wanChengLuYin(false)
  }

  function chuLiLuYinYiDong(event: PointerEvent) {
    if (!luYinZhong.value) return
    if (luYinQiDianY === null || luYinQiDianX === null) {
      luYinQiDianY = event.clientY
      luYinQiDianX = event.clientX
      return
    }
    const shangHua = luYinQiDianY - event.clientY > LuYinShangHuaQuXiaoJuLi
    const hengHua = event.clientX - luYinQiDianX > LuYinHuaDongZhuanWenZiJuLi
    if (shangHua) {
      luYinShangHuaQuXiao.value = true
      luYinHuaDongZhuanWenZi.value = false
      return
    }
    if (hengHua) {
      luYinHuaDongZhuanWenZi.value = true
      luYinShangHuaQuXiao.value = false
      return
    }
    luYinShangHuaQuXiao.value = false
    luYinHuaDongZhuanWenZi.value = false
  }

  return {
    luYinMoShi,
    luYinZhong,
    luYinMiao,
    luYinShangHuaQuXiao,
    luYinHuaDongZhuanWenZi,
    luYinBoXing,
    qieHuanLuYinMoShi,
    guanBiLuYinMoShi,
    zhunBeiLuYin,
    qingLiLuYinZiYuan,
    wanChengLuYin,
    kaiShiLuYin,
    dianJiLuYin,
    songKaiLuYin,
    zhuanWenZiLuYin,
    quXiaoLuYin,
    chuLiLuYinYiDong,
  }
}
