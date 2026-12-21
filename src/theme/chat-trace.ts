export default {
  slots: {
    root: 'flex w-full min-w-0 flex-col gap-2'
  },
  variants: {
    nested: {
      true: {
        root: 'ps-5.5'
      }
    }
  }
}
