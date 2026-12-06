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
  place-content: center;
  place-content: safe center;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  min-height: 100%;
  padding: var(--jiange-zhong);
  overflow: auto;
}

.zhuangtai-ju-zhong-nei {
  width: 100%;
  max-width: var(--zhuangtai-ke-nei-kuan);
  min-width: 0;
  margin-inline: auto;
}

@supports not (place-content: safe center) {
  .zhuangtai-ju-zhong-ke {
    align-content: start;
  }
}
</style>
