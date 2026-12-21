import { mountSuspended } from '@nuxt/test-utils/runtime'
import { it, expect } from 'vitest'

type MountOptions<T> = Parameters<typeof mountSuspended<T>>[1]

export function renderEach<T>(component: T, cases: [string, MountOptions<T>][]) {
  it.each(cases)('renders %s correctly', async (_name, options) => {
    const wrapper = await mountSuspended<T>(component, options)

    expect(wrapper.html()).toMatchSnapshot()
  })
}

// Reads the name given to `UIcon`. The rendered markup differs between Nuxt (a class) and Vue (an inline svg)
export function iconName(wrapper: { findComponent: (selector: string) => { props: (key: string) => unknown } }, selector: string) {
  return wrapper.findComponent(selector).props('name')
}

// The text of a line without its suffix, which is inside the label as in ChatTool
export function labelText(wrapper: { find: (selector: string) => { element: Element } }) {
  const label = wrapper.find('[data-slot="label"]').element.cloneNode(true) as Element

  label.querySelector('[data-slot="suffix"]')?.remove()

  return label.textContent?.trim() ?? ''
}
