<template>
  <component
    :is="keDianJi ? 'button' : 'div'"
    class="qipao-neirong"
    :class="{
      'qipao-neirong--benren': shiBenRen,
      'qipao-neirong--jiaose': !shiBenRen,
      'qipao-neirong--wen-zi-nei-ju': wenZiNeiJu,
    }"
    :type="keDianJi ? 'button' : null"
  >
    <div v-if="wenZiNeiJu" class="qipao-neirong-neirong">
      <slot />
    </div>
    <slot v-else />
    <QiPaoWeiBa :ce="shiBenRen ? 'you' : 'zuo'" />
  </component>
</template>

<script setup lang="ts">
import QiPaoWeiBa from '@/components/聊天/气泡尾巴.vue'

withDefaults(
  defineProps<{
    shiBenRen?: boolean
    keDianJi?: boolean
    wenZiNeiJu?: boolean
  }>(),
  {
    shiBenRen: false,
    keDianJi: false,
    wenZiNeiJu: true,
  },
)
</script>

<style scoped>
.qipao-neirong {
  --qipao-nei-rong-bei-jing: var(--qipao-duiFang-beiJing, var(--xiaoxi-jiaose-beijing));
  --qipao-weiba-shang-bu-ju: var(--jiange-9);
  --qipao-weiba-tian-chong: var(--qipao-nei-rong-bei-jing);

  position: relative;
  display: inline-block;
  box-sizing: border-box;
  min-width: 0;
  max-width: 100%;
  padding: var(--jiange-9) var(--jiange-13);
  border: none;
  border-radius: var(--qipao-yuanjiao);
  background: var(--qipao-nei-rong-bei-jing);
  color: var(--qipao-duiFang-wenBen, var(--xiaoxi-jiaose-wenben));
  font-family: inherit;
  font-size: var(--qipao-zihao);
  font-weight: var(--qipao-xuan-zhong-zi-zhong);
  line-height: var(--qipao-hangao);
  text-align: left;
  /* 换行策略唯一归属：气泡本体定，气泡内容器与其中的文本一律继承，子组件不得再各自声明 */
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  word-break: normal;
  box-shadow: var(--qipao-miaoBian-yangShi, none);
}

.qipao-neirong--benren {
  --qipao-nei-rong-bei-jing: var(--qipao-ziJi-beiJing, var(--xiaoxi-yonghu-beijing));

  color: var(--qipao-ziJi-wenBen, var(--xiaoxi-yonghu-wenben));
}

.qipao-neirong--wen-zi-nei-ju {
  --qipao-weiba-shang-bu-ju: var(--qipao-nei-ju-shang);

  padding-block: var(--qipao-nei-ju-shang) var(--qipao-nei-ju-xia);
  padding-inline: var(--jiange-13);
}

.qipao-neirong-neirong {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  column-gap: var(--jiange-1);
  min-height: 1.45em;
  min-height: 1lh;
  min-width: 0;
  max-width: 100%;
}

/* 宽度不变量：气泡内的每个子项都必须能被压到气泡可用宽度以内，长 token 只能断行、不能越界 */
.qipao-neirong > *,
.qipao-neirong-neirong > * {
  min-width: 0;
  max-width: 100%;
}

@media (max-width: 480px) {
  .qipao-neirong {
    font-size: var(--qipao-zihao-zhai);
  }

  .qipao-neirong--wen-zi-nei-ju {
    --qipao-weiba-shang-bu-ju: var(--jiange-9);

    padding-block: var(--qipao-nei-ju-shang) var(--qipao-nei-ju-xia);
  }
}
</style>
