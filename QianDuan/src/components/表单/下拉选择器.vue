<script lang="ts">
import { defineComponent, h, inject, type Component, type PropType } from 'vue'
import { components as Vuetify组件 } from 'vuetify/dist/vuetify.js'
import 'vuetify/lib/components/VInput/VInput.css'
import 'vuetify/lib/components/VField/VField.css'
import 'vuetify/lib/components/VTextField/VTextField.css'
import 'vuetify/lib/components/VSelect/VSelect.css'
import 'vuetify/lib/components/VOverlay/VOverlay.css'
import 'vuetify/lib/components/VMenu/VMenu.css'
import 'vuetify/lib/components/VSheet/VSheet.css'
import 'vuetify/lib/components/VList/VList.css'
import 'vuetify/lib/components/VList/VListItem.css'
import 'vuetify/lib/components/VVirtualScroll/VVirtualScroll.css'
import 'vuetify/lib/components/VIcon/VIcon.css'
import 'vuetify/lib/components/VProgressLinear/VProgressLinear.css'

const VSelect = (Vuetify组件 as unknown as Record<string, Component>).VSelect

type XuanXiang = { 值: string | number; 文本: string }

export default defineComponent({
  name: '下拉选择器',
  inheritAttrs: false,
  props: {
    modelValue: { type: [String, Number] as PropType<string | number>, required: true },
    选项: { type: Array as PropType<XuanXiang[]>, default: () => [] },
    标签: { type: String, default: '' },
    禁用: { type: Boolean, default: false },
  },
  emits: {
    'update:modelValue': (zhi: string | number) => typeof zhi === 'string' || typeof zhi === 'number',
  },
  setup(props, { attrs, emit }) {
    const 有Vuetify = inject(Symbol.for('vuetify:theme'), null) !== null

    function chuLiGengXin(zhi: unknown): void {
      const 命中 = props.选项.find((xiang) => xiang.值 === zhi)
      if (命中) {
        emit('update:modelValue', 命中.值)
        return
      }
      if (typeof zhi === 'string' || typeof zhi === 'number') emit('update:modelValue', zhi)
    }

    return () => {
      const 外部属性 = attrs as Record<string, unknown>
      const 类表 = ['xiala-xuanzeqi', 外部属性.class]
      if (有Vuetify) {
        const 条目 = props.选项.map((xiang) => ({ title: xiang.文本, value: xiang.值 }))
        return h(VSelect, {
          ...外部属性,
          class: 类表,
          modelValue: props.modelValue,
          'onUpdate:modelValue': chuLiGengXin,
          items: 条目,
          itemTitle: 'title',
          itemValue: 'value',
          disabled: props.禁用,
          'aria-label': props.标签 || undefined,
          hideDetails: true,
          density: 'compact',
          variant: 'plain',
          menuIcon: 'svg:M7,10L12,15L17,10H7Z',
          menuProps: { contentClass: 'xiala-caidan' },
          transition: 'xiala-caidan-guodu',
        })
      }
      const 当前文本 = String(props.modelValue)
      return h(
        'select',
        {
          ...外部属性,
          class: 类表,
          value: 当前文本,
          'aria-label': props.标签 || undefined,
          disabled: props.禁用,
          onChange: (shiJian: Event) => {
            const 目标 = shiJian.target as HTMLSelectElement
            const 命中 = props.选项.find((xiang) => String(xiang.值) === 目标.value)
            if (命中) emit('update:modelValue', 命中.值)
          },
        },
        props.选项.map((xiang) =>
          h(
            'option',
            {
              key: String(xiang.值),
              value: String(xiang.值),
              selected: String(xiang.值) === 当前文本,
            },
            xiang.文本,
          ),
        ),
      )
    }
  },
})
</script>

<style>
select.xiala-xuanzeqi {
  box-sizing: border-box;
  min-width: 0;
  height: 32px;
  padding: 0 var(--jiange-10);
  border: 1px solid var(--shuru-quyu-biankuang);
  border-radius: var(--yuanjiao-xiao);
  background: var(--beijing-kaopian);
  color: var(--wenben-zhuse);
  font-size: var(--ziti-xiao);
  cursor: pointer;
  transition:
    border-color var(--dongxiao-biaozhun) var(--quxian-biao-zhun),
    box-shadow var(--dongxiao-biaozhun) var(--quxian-biao-zhun);
}

select.xiala-xuanzeqi:hover {
  border-color: var(--zhuse);
}

select.xiala-xuanzeqi:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

select.xiala-xuanzeqi:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.xiala-xuanzeqi.v-select {
  flex: 1 1 auto;
  min-width: 0;
  max-width: 100%;
  font-size: var(--ziti-xiao);
}

.xiala-xuanzeqi.v-select .v-input__control {
  min-height: 0;
}

.xiala-xuanzeqi.v-select .v-field {
  min-height: 32px;
  border: 1px solid var(--shuru-quyu-biankuang);
  border-radius: var(--yuanjiao-xiao);
  background: var(--beijing-kaopian);
  color: var(--wenben-zhuse);
  font-size: var(--ziti-xiao);
  transition:
    border-color var(--dongxiao-biaozhun) var(--quxian-biao-zhun),
    box-shadow var(--dongxiao-biaozhun) var(--quxian-biao-zhun),
    background-color var(--dongxiao-biaozhun) var(--quxian-biao-zhun);
}

.xiala-xuanzeqi.v-select .v-field__overlay,
.xiala-xuanzeqi.v-select .v-field__outline {
  display: none;
}

.xiala-xuanzeqi.v-select .v-field__field {
  align-items: center;
}

.xiala-xuanzeqi.v-select .v-field__input {
  min-height: 0;
  padding: 0 var(--jiange-6) 0 var(--jiange-10);
  color: var(--wenben-zhuse);
  font-size: var(--ziti-xiao);
  letter-spacing: normal;
}

.xiala-xuanzeqi.v-select .v-field .v-field__append-inner {
  align-items: center;
  padding-top: 0;
  padding-bottom: 0;
  padding-inline-start: var(--jiange-4);
}

.xiala-xuanzeqi.v-select .v-select__selection {
  min-height: 0;
  color: var(--wenben-zhuse);
  font-size: var(--ziti-xiao);
  line-height: 1.4;
}

.xiala-xuanzeqi.v-select .v-select__selection-text {
  line-height: 1.4;
}

.xiala-xuanzeqi.v-select .v-select__menu-icon {
  color: var(--wenben-ciuse);
  font-size: 18px;
  opacity: 0.78;
  transition:
    transform var(--dongxiao-biaozhun) var(--quxian-biao-zhun),
    color var(--dongxiao-biaozhun) var(--quxian-biao-zhun);
}

.xiala-xuanzeqi.v-select.v-select--active-menu .v-select__menu-icon {
  color: var(--zhuse);
}

.xiala-xuanzeqi.v-select .v-field:hover {
  border-color: var(--zhuse);
}

.xiala-xuanzeqi.v-select .v-field--focused {
  border-color: var(--zhuse);
  box-shadow: 0 0 0 var(--jujiao-huan-kuan-du) var(--jujiao-huan-yanse);
}

.xiala-xuanzeqi.v-select input:focus-visible {
  outline: none;
}

.xiala-xuanzeqi.v-select .v-field--disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.xiala-xuanzeqi.v-select .v-field--disabled .v-field__input,
.xiala-xuanzeqi.v-select .v-field--disabled .v-select__menu-icon {
  cursor: not-allowed;
}

.v-menu > .v-overlay__content.xiala-caidan.v-select__content {
  border: 1px solid var(--xiala-biankuang);
  border-radius: var(--yuanjiao-zhong);
  background: var(--xiala-beijing);
  box-shadow: var(--xiala-yinying);
  overflow: hidden;
  backdrop-filter: blur(var(--jiange-12));
}

.v-menu > .v-overlay__content.xiala-caidan.v-select__content > .v-sheet {
  background: transparent;
  box-shadow: none;
  color: inherit;
}

.xiala-caidan .v-list {
  padding: var(--jiange-4);
  background: transparent;
  color: var(--xiala-wenben);
  font-size: var(--ziti-xiao);
}

.xiala-caidan .v-list-item {
  min-height: 32px;
  margin: 0;
  padding: 0 var(--jiange-10);
  border-radius: var(--yuanjiao-xiao);
  color: var(--xiala-wenben);
  font-size: var(--ziti-xiao);
  transition:
    background-color var(--dongxiao-kuai) var(--quxian-biao-zhun),
    color var(--dongxiao-kuai) var(--quxian-biao-zhun);
}

.xiala-caidan .v-list-item__overlay {
  display: none;
}

.xiala-caidan .v-list-item:hover {
  background: var(--xiala-hover-beijing);
  color: var(--xiala-hover-wenben);
}

.xiala-caidan .v-list-item--active {
  background: var(--zhuse-dan);
  color: var(--zhuse);
  font-weight: 600;
}

.xiala-caidan .v-list-item--active:hover {
  background: var(--zhuse-dan);
  color: var(--zhuse);
}

:root[data-theme='dark'] .xiala-caidan .v-list-item--active,
:root[data-theme='dark'] .xiala-caidan .v-list-item--active:hover {
  color: var(--zhuse-rou);
}

.xiala-caidan .v-list-item-title {
  font-size: var(--ziti-xiao);
  line-height: 1.4;
}

.xiala-caidan-guodu-enter-active,
.xiala-caidan-guodu-leave-active {
  transition:
    opacity var(--dongxiao-biaozhun) var(--quxian-tan-chu),
    transform var(--dongxiao-biaozhun) var(--quxian-tan-chu);
}

.xiala-caidan-guodu-enter-from,
.xiala-caidan-guodu-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@media (prefers-reduced-motion: reduce) {
  select.xiala-xuanzeqi,
  .xiala-xuanzeqi.v-select .v-field,
  .xiala-xuanzeqi.v-select .v-select__menu-icon,
  .xiala-caidan .v-list-item,
  .xiala-caidan-guodu-enter-active,
  .xiala-caidan-guodu-leave-active {
    transition: none;
  }
}
</style>
