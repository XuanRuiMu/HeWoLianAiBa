<script lang="ts">
import { defineComponent, h, mergeProps, type PropType } from 'vue'
import { Button } from '@animate-ui/vue/primitives/buttons/button'

function 去掉点击(属性: Record<string, unknown>): Record<string, unknown> {
  const 结果: Record<string, unknown> = {}
  for (const 键 in 属性) {
    if (键 !== 'onClick') 结果[键] = 属性[键]
  }
  return 结果
}

function 拦截点击(事件: MouseEvent) {
  事件.preventDefault()
  事件.stopPropagation()
}

const 层级表: Record<string, string> = {
  主: 'zhu',
  次: 'ci',
  弱: 'ruo',
  危险: 'wei-xian',
}

const 尺寸表: Record<string, string> = {
  标准: 'biao-zhun',
  紧凑: 'jin-cou',
  认证: 'ren-zheng',
}

export default defineComponent({
  name: '按钮',
  inheritAttrs: false,
  props: {
    层级: { type: String as PropType<'主' | '次' | '弱' | '危险'>, default: '主' },
    尺寸: { type: String as PropType<'标准' | '紧凑' | '认证'>, default: '标准' },
    类型: { type: String as PropType<'button' | 'submit' | 'reset'>, default: 'button' },
    禁用: { type: Boolean, default: false },
    加载中: { type: Boolean, default: false },
    asChild: { type: Boolean, default: false },
    撑满: { type: Boolean, default: false },
  },
  setup(props, { slots, attrs }) {
    return () => {
      const 类 = [
        'anniu-yuan',
        'anniu-yuan--' + (层级表[props.层级] ?? 'zhu'),
        'anniu-yuan--' + (尺寸表[props.尺寸] ?? 'biao-zhun'),
      ]
      if (props.撑满) 类.push('anniu-yuan--man')
      const 禁用态 = props.禁用 || props.加载中
      const 属性: Record<string, unknown> = {
        class: 类,
        tapScale: 0.97,
        asChild: props.asChild,
      }
      if (!props.asChild) {
        属性.type = props.类型
        if (禁用态) 属性.disabled = true
      }
      if (禁用态) 属性['aria-disabled'] = 'true'
      if (props.加载中) 属性['aria-busy'] = 'true'
      const 透传 = props.asChild && 禁用态 ? 去掉点击(attrs as Record<string, unknown>) : attrs
      const 合并属性 = mergeProps(透传, 属性, props.asChild && 禁用态 ? { onClick: 拦截点击 } : {})
      if (props.asChild) return h(Button, 合并属性, slots)
      return h(Button, 合并属性, {
        default: () => [
          props.加载中 ? h('span', { class: 'anniu-yuan-dian', 'aria-hidden': 'true' }) : null,
          slots.default?.(),
        ],
      })
    }
  },
})
</script>

<style>
.anniu-yuan {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--jiange-xiao);
  min-height: var(--shuru-anniu-re-ku);
  padding: var(--jiange-10) var(--jiange-zhong);
  border: 1.5px solid transparent;
  border-radius: var(--yuanjiao-zhong);
  font-family: inherit;
  font-size: var(--ziti-zhong);
  font-weight: 600;
  line-height: 1.2;
  cursor: pointer;
  transition:
    background-color var(--dongxiao-biaozhun) var(--quxian-biao-zhun),
    border-color var(--dongxiao-biaozhun) var(--quxian-biao-zhun),
    color var(--dongxiao-biaozhun) var(--quxian-biao-zhun),
    box-shadow var(--dongxiao-biaozhun) var(--quxian-biao-zhun);
}

.anniu-yuan:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

.anniu-yuan:disabled,
.anniu-yuan[aria-disabled='true'] {
  cursor: not-allowed;
  opacity: 0.6;
}

.anniu-yuan--man {
  display: flex;
  width: 100%;
}

.anniu-yuan--biao-zhun {
  padding: var(--jiange-10) var(--jiange-zhong);
}

.anniu-yuan--jin-cou {
  padding: var(--jiange-6) var(--jiange-12);
  font-size: var(--ziti-xiao);
}

.anniu-yuan--ren-zheng {
  padding: var(--jiange-12) var(--jiange-da);
  border-radius: var(--yuanjiao-xiao);
  font-weight: 700;
  letter-spacing: 0.08em;
}

.anniu-yuan--zhu {
  border-color: var(--zhuse);
  background: var(--zhuse);
  color: var(--zhuse-wenben);
  box-shadow: var(--yinying-1);
}

.anniu-yuan--zhu:hover:not(:disabled) {
  border-color: var(--zhuse-shen);
  background: var(--zhuse-shen);
  box-shadow:
    var(--yinying-2),
    0 0 24px var(--zhuse-guangyun);
}

.anniu-yuan--ci {
  border-color: var(--biankuang-yanse);
  background: transparent;
  color: var(--wenben-zhuse);
}

.anniu-yuan--ci:hover:not(:disabled) {
  border-color: var(--zhuse-rou);
  background: var(--zhuse-dan);
  color: var(--zhuse-rou);
}

.anniu-yuan--ruo {
  border-color: transparent;
  background: transparent;
  color: var(--zhuse-rou);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.anniu-yuan--ruo:hover:not(:disabled) {
  color: var(--zhuse);
  background: var(--zhuse-dan);
}

.anniu-yuan--wei-xian {
  border-color: var(--weixian-di);
  background: var(--weixian-di);
  color: var(--zhuse-wenben);
}

.anniu-yuan--wei-xian:hover:not(:disabled) {
  border-color: var(--weixian-di-hover);
  background: var(--weixian-di-hover);
}

.anniu-yuan-dian {
  flex: none;
  width: var(--jiange-xiao);
  height: var(--jiange-xiao);
  border-radius: 50%;
  background: currentColor;
  animation: anniu-yuan-mai-dong var(--dongxiao-te-man) ease-in-out infinite;
}

@keyframes anniu-yuan-mai-dong {
  0%,
  100% {
    opacity: 0.35;
  }
  50% {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .anniu-yuan {
    transition: none;
  }

  .anniu-yuan-dian {
    animation: none;
  }
}
</style>
