<script lang="ts">
import { defineComponent, h, inject, type Component } from 'vue'
import { components as Vuetify组件 } from 'vuetify/dist/vuetify.js'
import 'vuetify/lib/components/VInput/VInput.css'
import 'vuetify/lib/components/VSelectionControl/VSelectionControl.css'
import 'vuetify/lib/components/VSwitch/VSwitch.css'

const VSwitch = (Vuetify组件 as unknown as Record<string, Component>).VSwitch

export default defineComponent({
  name: '开关',
  inheritAttrs: false,
  props: {
    模型值: { type: Boolean, required: true },
    禁用: { type: Boolean, default: false },
    标签: { type: String, default: '' },
  },
  emits: {
    '更新:模型值': (zhi: boolean) => typeof zhi === 'boolean',
  },
  setup(props, { attrs, emit }) {
    const 有Vuetify = inject(Symbol.for('vuetify:theme'), null) !== null

    function chuLiGengXin(zhi: unknown): void {
      emit('更新:模型值', zhi === true)
    }

    return () => {
      const 外部属性 = attrs as Record<string, unknown>
      const 状态 = props.模型值 ? 'checked' : 'unchecked'
      const 类表 = ['kaiguan', { 'kaiguan--kai': props.模型值 }, 外部属性.class]
      if (有Vuetify) {
        return h(
          VSwitch,
          {
            ...外部属性,
            class: 类表,
            modelValue: props.模型值,
            'onUpdate:modelValue': chuLiGengXin,
            disabled: props.禁用,
            role: 'switch',
            'aria-checked': props.模型值 ? 'true' : 'false',
            'aria-label': props.标签 || undefined,
            'data-state': 状态,
            hideDetails: true,
            density: 'compact',
            ripple: false,
          },
          {
            thumb: () => h('span', { class: 'kaiguan-qiu' }),
          },
        )
      }
      return h(
        'button',
        {
          ...外部属性,
          class: 类表,
          type: 'button',
          role: 'switch',
          'aria-checked': props.模型值 ? 'true' : 'false',
          'aria-label': props.标签 || undefined,
          'data-state': 状态,
          disabled: props.禁用,
          onClick: () => {
            if (props.禁用) return
            chuLiGengXin(!props.模型值)
          },
        },
        [h('span', { class: 'kaiguan-qiu' })],
      )
    }
  },
})
</script>

<style>
button.kaiguan[role='switch'] {
  position: relative;
  flex: none;
  display: inline-flex;
  align-items: center;
  width: var(--kaiguan-kuan);
  height: var(--kaiguan-gao);
  margin: 0;
  padding: 0;
  border: 1px solid var(--biankuang-yanse);
  border-radius: calc(var(--kaiguan-gao) / 2);
  background: var(--kaiguan-gui-dao);
  cursor: pointer;
  transition:
    background-color var(--dongxiao-man) var(--quxian-biao-zhun),
    border-color var(--dongxiao-man) var(--quxian-biao-zhun);
}

button.kaiguan[role='switch'][data-state='checked'] {
  background: var(--kaiguan-gui-dao-kai);
  border-color: var(--kaiguan-gui-dao-kai);
}

button.kaiguan[role='switch'] .kaiguan-qiu {
  position: absolute;
  top: var(--kaiguan-jianxi);
  left: var(--kaiguan-jianxi);
  display: block;
  width: var(--kaiguan-qiu);
  height: var(--kaiguan-qiu);
  border-radius: 50%;
  background: var(--kaiguan-qiu-se);
  box-shadow: var(--yinying-1);
  pointer-events: none;
  transition: left var(--dongxiao-man) var(--quxian-biao-zhun);
}

button.kaiguan[role='switch'][data-state='checked'] .kaiguan-qiu {
  left: calc(var(--kaiguan-jianxi) + var(--kaiguan-tuodong));
}

button.kaiguan[role='switch']:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

button.kaiguan[role='switch']:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

:root[data-theme] .kaiguan.v-switch {
  flex: none;
  width: var(--kaiguan-kuan);
  height: var(--kaiguan-gao);
  min-height: 0;
  margin: 0;
  padding: 0;
  background: transparent;
  border-color: transparent;
}

.kaiguan.v-switch .v-input__control {
  min-height: 0;
}

.kaiguan.v-switch .v-input__details {
  display: none;
}

.kaiguan.v-switch .v-selection-control {
  flex: none;
  min-height: 0;
  height: var(--kaiguan-gao);
}

.kaiguan.v-switch .v-selection-control__wrapper {
  width: var(--kaiguan-kuan);
  height: var(--kaiguan-gao);
}

.kaiguan.v-switch.v-input .v-selection-control .v-selection-control__input {
  inset: 0;
  width: 100%;
  height: 100%;
  border-radius: calc(var(--kaiguan-gao) / 2);
  transform: none;
}

.kaiguan.v-switch .v-selection-control__input::before {
  display: none;
}

.kaiguan.v-switch input:focus-visible {
  outline: none;
}

.kaiguan.v-switch .v-switch__track {
  width: 100%;
  height: 100%;
  min-width: 0;
  padding: 0;
  box-sizing: border-box;
  border: 1px solid var(--biankuang-yanse);
  border-radius: calc(var(--kaiguan-gao) / 2);
  background: var(--kaiguan-gui-dao);
  opacity: 1;
  transition:
    background-color var(--dongxiao-man) var(--quxian-biao-zhun),
    border-color var(--dongxiao-man) var(--quxian-biao-zhun);
}

.kaiguan.v-switch .v-selection-control--dirty .v-switch__track {
  background: var(--kaiguan-gui-dao-kai);
  border-color: var(--kaiguan-gui-dao-kai);
}

.kaiguan.v-switch .v-switch__thumb {
  position: absolute;
  top: var(--kaiguan-jianxi);
  left: var(--kaiguan-jianxi);
  width: var(--kaiguan-qiu);
  height: var(--kaiguan-qiu);
  margin: 0;
  background: var(--kaiguan-qiu-se);
  box-shadow: var(--yinying-1);
  transform: translateX(0);
  transition:
    transform var(--dongxiao-man) var(--quxian-biao-zhun),
    background-color var(--dongxiao-man) var(--quxian-biao-zhun);
}

.kaiguan.v-switch .v-selection-control--dirty .v-switch__thumb {
  transform: translateX(var(--kaiguan-tuodong));
}

.kaiguan.v-switch .kaiguan-qiu {
  display: block;
  width: 100%;
  height: 100%;
}

.kaiguan.v-switch .v-selection-control--focus-visible .v-switch__track {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

.kaiguan.v-switch .v-selection-control--disabled {
  opacity: 0.5;
}

.kaiguan.v-switch .v-selection-control--disabled .v-switch__track,
.kaiguan.v-switch .v-selection-control--disabled .v-selection-control__input input {
  cursor: not-allowed;
}

@media (prefers-reduced-motion: reduce) {
  button.kaiguan[role='switch'],
  button.kaiguan[role='switch'] .kaiguan-qiu,
  .kaiguan.v-switch .v-switch__track,
  .kaiguan.v-switch .v-switch__thumb {
    transition: none;
  }
}
</style>
