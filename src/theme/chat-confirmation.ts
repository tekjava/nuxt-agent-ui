export default {
  slots: {
    root: '-m-2 flex w-[calc(100%+--spacing(4))] min-w-0 flex-col rounded-md p-2 ring ring-inset ring-transparent outline-primary/25 focus-visible:outline-3',
    actions: 'flex-wrap',
    description: 'me-auto min-w-0 flex-1 basis-40 text-sm text-muted text-start',
    status: 'sr-only'
  },
  variants: {
    waiting: {
      true: {
        root: 'ring-default'
      }
    }
  }
}
