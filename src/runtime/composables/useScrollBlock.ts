import { computed, onMounted, onUpdated, ref, watch } from 'vue'
import type { Ref } from 'vue'
import { useScrollShadow } from '@nuxt/ui/composables/useScrollShadow'

/**
 * A block of preformatted text that may outgrow its box: the scroll shadow of Nuxt UI's
 * `useScrollShadow`, kept up to date, and the attributes that make the block reachable
 * from the keyboard only while it scrolls.
 *
 * Port note: inside Nuxt UI the `ResizeObserver` below is `useResizeObserver(el, measure)` of `@vueuse/core`,
 * as in `useScrollShadow`, and `el` is a `MaybeRef` as it is there. `@vueuse/core` is a dependency of Nuxt UI
 * and not of this package, so the observer is written out here, and `el` is a ref because every caller has one.
 */
function isContainer(block: HTMLElement) {
  const { overflowX, overflowY } = getComputedStyle(block)

  return [overflowX, overflowY].some(overflow => overflow === 'auto' || overflow === 'scroll')
}

export function useScrollBlock(el: Ref<HTMLElement | null | undefined>, label: () => string, options: {
  /**
   * For an element that only scrolls when its theme says so, such as the body of a line: content that overflows it counts only while the element is a scroll container.
   */
  whenContainer?: boolean
} = {}) {
  const { style } = useScrollShadow(el)

  // A block that scrolls must be reachable from the keyboard, and one that does not must not be a tab stop
  const isScrollable = ref(false)

  function measure() {
    const block = el.value

    isScrollable.value = !!block && (block.scrollHeight > block.clientHeight || block.scrollWidth > block.clientWidth) && (!options.whenContainer || isContainer(block))

    // `useScrollShadow` only looks at where the block is scrolled to when it scrolls or is resized.
    // Text that grows inside a block of the same size is neither, so it is told here
    block?.dispatchEvent(new Event('scroll'))
  }

  onMounted(measure)
  onUpdated(measure)

  // The block has no size while the line is closed, and its width follows the page
  watch(el, (block, _, onCleanup) => {
    if (!block || typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver(measure)
    observer.observe(block)
    onCleanup(() => observer.disconnect())
  }, { flush: 'post' })

  const attrs = computed(() => isScrollable.value ? { 'tabindex': 0, 'role': 'region', 'aria-label': label() } : {})

  return { style, attrs, isScrollable }
}
