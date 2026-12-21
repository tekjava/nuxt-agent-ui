export default defineAppConfig({
  ui: {
    colors: {
      // @ts-expect-error the root tsconfig only knows the six default colors, the fixture adds this one
      tertiary: 'indigo'
    },
    icons: {
      plan: 'i-lucide-map',
      stepPending: 'i-lucide-circle-dashed'
    },
    chatTrace: {
      slots: {
        root: 'gap-4'
      }
    },
    chatTraceLine: {
      slots: {
        suffix: 'font-mono'
      }
    }
  }
})
