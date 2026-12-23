<template>
  <div
    class="zhu-ye-fenwei-zhao"
    :class="{ 'is-light': qianSe, 'is-zan-ting': zanTing }"
    aria-hidden="true"
  >
    <div class="fenwei-xi-se" />
    <div class="fenwei-an-jiao" />
    <div class="fenwei-fu-guang fenwei-fu-guang--fen fenwei-fu-guang--yi fenwei-dong" />
    <div class="fenwei-fu-guang fenwei-fu-guang--lan fenwei-fu-guang--er fenwei-dong" />
    <div class="fenwei-fu-guang fenwei-fu-guang--fen fenwei-fu-guang--san fenwei-dong" />
    <div class="fenwei-fu-guang fenwei-fu-guang--lan fenwei-fu-guang--si fenwei-dong" />
    <div class="fenwei-fu-guang fenwei-fu-guang--fen fenwei-fu-guang--wu fenwei-dong" />
    <div class="fenwei-fu-guang fenwei-fu-guang--lan fenwei-fu-guang--liu fenwei-dong" />
  </div>
</template>

<script setup lang="ts">
defineProps<{
  qianSe?: boolean
  zanTing?: boolean
}>()
</script>

<style scoped>
.zhu-ye-fenwei-zhao {
  --fenwei-piao-zhouqi: calc(22s);
  --fenwei-piao-yanchi: calc(-6s);
  --fenwei-piao-yanchi-er: calc(-15s);
  --fenwei-piao-yanchi-san: calc(-11s);
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
}

.fenwei-xi-se {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(7, 11, 31, 0.18), transparent 40%, rgba(242, 108, 167, 0.1) 100%);
}

.fenwei-an-jiao {
  position: absolute;
  inset: 0;
  background: radial-gradient(120% 92% at 50% 42%, transparent 56%, rgba(4, 6, 18, 0.38) 100%);
}

.fenwei-fu-guang {
  position: absolute;
  border-radius: 50%;
  opacity: 0.45;
  mix-blend-mode: screen;
  will-change: transform, opacity;
  animation-name: fenwei-piao-dong;
  animation-duration: var(--fenwei-piao-zhouqi);
  animation-delay: var(--fenwei-piao-yanchi);
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
  animation-direction: alternate;
}

.fenwei-fu-guang--fen {
  background: radial-gradient(circle, rgba(255, 222, 240, 0.9) 0%, rgba(242, 108, 167, 0.5) 46%, transparent 72%);
  box-shadow: 0 0 14px rgba(242, 108, 167, 0.35);
}

.fenwei-fu-guang--lan {
  background: radial-gradient(circle, rgba(220, 236, 255, 0.9) 0%, rgba(79, 124, 255, 0.48) 46%, transparent 72%);
  box-shadow: 0 0 14px rgba(79, 124, 255, 0.32);
}

.fenwei-fu-guang--yi {
  left: 14%;
  top: 24%;
  width: 12px;
  height: 12px;
}

.fenwei-fu-guang--er {
  left: 78%;
  top: 20%;
  width: 16px;
  height: 16px;
  animation-delay: var(--fenwei-piao-yanchi-er);
  animation-direction: alternate-reverse;
}

.fenwei-fu-guang--san {
  left: 62%;
  top: 68%;
  width: 10px;
  height: 10px;
  animation-delay: var(--fenwei-piao-yanchi-san);
}

.fenwei-fu-guang--si {
  left: 26%;
  top: 74%;
  width: 14px;
  height: 14px;
  animation-delay: var(--fenwei-piao-yanchi-er);
  animation-direction: alternate-reverse;
}

.fenwei-fu-guang--wu {
  left: 88%;
  top: 52%;
  width: 9px;
  height: 9px;
  animation-delay: var(--fenwei-piao-yanchi-san);
}

.fenwei-fu-guang--liu {
  left: 44%;
  top: 16%;
  width: 11px;
  height: 11px;
}

.zhu-ye-fenwei-zhao.is-light .fenwei-xi-se {
  background: linear-gradient(180deg, rgba(187, 215, 255, 0.18), transparent 45%, rgba(255, 209, 224, 0.16) 100%);
}

.zhu-ye-fenwei-zhao.is-light .fenwei-an-jiao {
  background: radial-gradient(120% 92% at 50% 42%, transparent 62%, rgba(226, 168, 190, 0.22) 100%);
}

.zhu-ye-fenwei-zhao.is-light .fenwei-fu-guang {
  mix-blend-mode: normal;
  opacity: 0.5;
}

.zhu-ye-fenwei-zhao.is-light .fenwei-fu-guang--fen {
  background: radial-gradient(circle, rgba(255, 236, 244, 0.95) 0%, rgba(245, 139, 176, 0.55) 46%, transparent 72%);
  box-shadow: 0 0 12px rgba(245, 139, 176, 0.3);
}

.zhu-ye-fenwei-zhao.is-light .fenwei-fu-guang--lan {
  background: radial-gradient(circle, rgba(236, 246, 255, 0.95) 0%, rgba(91, 124, 250, 0.45) 46%, transparent 72%);
  box-shadow: 0 0 12px rgba(91, 124, 250, 0.28);
}

.zhu-ye-fenwei-zhao.is-zan-ting .fenwei-dong {
  animation-play-state: paused;
}

@keyframes fenwei-piao-dong {
  from {
    opacity: 0.22;
    transform: translate3d(0, 16px, 0) scale(0.85);
  }
  to {
    opacity: 0.55;
    transform: translate3d(20px, -52px, 0) scale(1.18);
  }
}

@media (max-width: 767px) {
  .fenwei-fu-guang--si,
  .fenwei-fu-guang--wu,
  .fenwei-fu-guang--liu {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .fenwei-dong {
    animation: none !important;
  }
}
</style>
