import { createRouter, createWebHistory } from 'vue-router'
import { mount } from '@vue/test-utils'

const router = createRouter({
  history: createWebHistory(),
  routes: [{ path: '/', component: { template: '<div>Home</div>' } }]
})

// Stands in for `@nuxt/test-utils/runtime` in the `vue` project, so the same specs run without Nuxt
export async function mountSuspended(component: any, options: any = {}) {
  const wrapper = mount(component, {
    ...options,
    global: {
      ...options.global,
      plugins: [router, ...(options.global?.plugins ?? [])]
    }
  })

  await wrapper.vm.$nextTick()

  return wrapper
}
