import { defineComponent, h, ref } from 'vue'
import { useScrollBlock } from '../composables/useScrollBlock'

/**
 * One scroll block, for a component that renders several of them in a loop,
 * where a composable called once cannot follow each element.
 * Not registered as a component: the class and `data-slot` come from the parent's theme.
 */
export const ScrollBlock = defineComponent({
  name: 'ScrollBlock',
  props: {
    as: { type: String, default: 'div' },
    label: { type: String, default: '' }
  },
  setup(props, { slots }) {
    const el = ref<HTMLElement>()
    const { style, attrs } = useScrollBlock(el, () => props.label)

    return () => h(props.as, { ref: el, dir: 'ltr', ...attrs.value, style: style.value }, slots.default?.())
  }
})
