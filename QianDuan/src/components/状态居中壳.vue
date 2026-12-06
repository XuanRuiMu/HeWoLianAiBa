<template>
  <div class="zhuangtai-ju-zhong-ke">
    <div class="zhuangtai-ju-zhong-nei">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.zhuangtai-ju-zhong-ke {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  place-content: safe center;
  box-sizing: border-box;
  width: 100%;
  min-height: 100%;
  padding: var(--jiange-zhong);
  overflow: auto;
}

.zhuangtai-ju-zhong-nei {
  width: 100%;
  max-width: 480px;
  min-width: 0;
  margin-inline: auto;
}

.zhuangtai-ju-zhong-ke :deep(.qian-tai-cuo-wu) {
  margin-top: 0;
}
</style>
