import { h } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, it, expect } from 'vitest'

const KEYS = ['trigger', 'leading', 'leadingIcon', 'label', 'suffix', 'trailingIcon', 'content', 'body']

interface ForwardingOptions {
  /**
   * Props that give the header line an icon, a suffix and an open body, so that every element is there.
   */
  props: Record<string, unknown>
  /**
   * Slots the component needs for its header line to have a body.
   */
  slots?: Record<string, unknown>
  /**
   * Keys of the line the component does not pass on, because it uses the name for an element of its own.
   */
  omit?: string[]
  /**
   * Whether the component has a header line. Queue is a list of sections with none.
   */
  header?: boolean
  /**
   * The rows of the component: the key of `ui` that holds the keys of a row's line, and what selects the rows.
   */
  rows?: Record<string, string>
  /**
   * Whether the `actions` slot of the header line is passed through.
   */
  actions?: boolean
  /**
   * Whether the component passes `variant` on to its header line.
   */
  variant?: boolean
}

/**
 * The tests every component built on `UChatTraceLine` shares: its `ui` and slots reach the line.
 */
export function describeForwarding(component: any, { props, slots = {}, omit = [], header = true, rows = {}, actions = header, variant = header }: ForwardingOptions) {
  describe('what it passes on to its lines', () => {
    const mount = (options: Record<string, unknown>) => mountSuspended(component, { slots, ...options } as any)

    if (header) {
      it('passes the keys of the header line on from ui, to that line only', async () => {
        const keys = KEYS.filter(key => !omit.includes(key))
        const wrapper = await mount({ props: { ...props, ui: Object.fromEntries(keys.map(key => [key, `to-${key}`])) } })

        for (const key of keys) {
          const element = wrapper.find(`[data-slot="${key}"]`)

          expect(element.exists(), key).toBe(true)
          expect(element.classes(), key).toContain(`to-${key}`)
          expect(wrapper.findAll(`.to-${key}`), key).toHaveLength(1)
        }
      })

      it('passes chevronIcon on from ui when the chevron leads', async () => {
        const wrapper = await mount({ props: { ...props, chevron: 'leading', ui: { chevronIcon: 'to-chevronIcon' } } })

        expect(wrapper.find('[data-slot="chevronIcon"]').classes()).toContain('to-chevronIcon')
        expect(wrapper.findAll('.to-chevronIcon')).toHaveLength(1)
      })

      it('adds nothing to the header line when ui is not given', async () => {
        const wrapper = await mount({ props })
        const bare = await mount({ props: { ...props, ui: Object.fromEntries(KEYS.map(key => [key, ''])) } })

        const classes = (mounted: typeof wrapper) => mounted.findAll('[data-slot]').map(element => element.attributes('class'))

        expect(classes(bare)).toEqual(classes(wrapper))
      })
    }

    if (variant) {
      it('is inline by default and passes variant on to its header line only', async () => {
        const inline = await mount({ props })
        const card = await mount({ props: { ...props, variant: 'card' } })

        expect(inline.findAll('.ring')).toHaveLength(0)
        expect(card.findAll('.ring')).toHaveLength(1)
        expect(card.find('[data-slot="trigger"]').element.parentElement!.classList.contains('ring')).toBe(true)
        expect(card.find('[data-slot="trigger"]').classes()).toEqual(expect.arrayContaining(['px-2', 'py-1']))
      })
    }

    for (const [key, selector] of Object.entries(rows)) {
      it(`passes ui.${key} on to the line of each row, and not to the header`, async () => {
        const wrapper = await mount({ props: { ...props, ui: { [key]: { trigger: 'row-trigger', label: 'row-label' } } } })
        const found = wrapper.findAll(selector)

        expect(found.length).toBeGreaterThan(0)

        for (const row of found) {
          expect(row.find('[data-slot="trigger"]').classes()).toContain('row-trigger')
          expect(row.find('[data-slot="label"]').classes()).toContain('row-label')
        }

        expect(wrapper.findAll('.row-label')).toHaveLength(found.length)
        expect(wrapper.findAll('.row-trigger')).toHaveLength(found.length)
      })
    }

    if (actions) {
      it('passes the actions slot through to the header line, with the actions key of ui', async () => {
        const wrapper = await mount({ props: { ...props, ui: { actions: 'to-actions' } }, slots: { ...slots, actions: () => h('button', { 'type': 'button', 'data-test': 'action' }, 'Retry') } })
        const container = wrapper.find('[data-slot="actions"]')

        expect(container.classes()).toContain('to-actions')
        expect(container.find('[data-test="action"]').text()).toBe('Retry')
        expect(wrapper.findAll('[data-test="action"]')).toHaveLength(1)
      })

      it('renders no actions without the slot', async () => {
        const wrapper = await mount({ props })

        expect(wrapper.find('[data-slot="actions"]').exists()).toBe(false)
      })
    }
  })
}
