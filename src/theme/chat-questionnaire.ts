export default {
  slots: {
    root: 'flex w-full min-w-0 flex-col gap-4 rounded-md text-sm outline-primary/25 focus-visible:outline-3',
    question: 'flex min-w-0 flex-col gap-2',
    legend: 'block font-medium text-default',
    description: 'block font-normal text-muted',
    options: '',
    option: '',
    other: 'w-full',
    actions: 'flex items-center justify-end gap-1.5',
    status: 'sr-only'
  },
  variants: {
    variant: {
      form: '',
      buttons: {
        options: 'flex flex-wrap gap-2'
      }
    },
    locked: {
      chosen: {
        option: 'opacity-100 disabled:opacity-100'
      },
      other: {
        option: 'opacity-50 disabled:opacity-50'
      }
    },
    dismissed: {
      true: {
        status: 'not-sr-only text-muted'
      }
    },
    error: {
      true: {
        status: 'not-sr-only text-error'
      }
    }
  }
}
