export default {
  slots: {
    progress: 'text-xs font-medium text-muted tabular-nums',
    root: 'flex w-full min-w-0 flex-col gap-4 rounded-md text-sm outline-primary/25 focus-visible:outline-3',
    question: 'min-w-0',
    legend: '',
    description: 'block font-normal text-muted',
    options: '',
    fieldset: 'focus:outline-none',
    option: '',
    label: '',
    shortcut: 'ms-auto shrink-0',
    other: 'mt-2 w-full',
    error: '',
    actions: 'flex items-center justify-end gap-1.5',
    previous: 'me-auto',
    status: 'sr-only'
  },
  variants: {
    variant: {
      form: '',
      buttons: {
        legend: 'mb-1 block font-medium text-default',
        options: 'flex flex-wrap gap-1.5'
      }
    },
    shortcuts: {
      true: {
        label: 'flex items-start gap-2'
      }
    },
    locked: {
      chosen: {
        option: 'opacity-100 disabled:opacity-100'
      },
      other: {
        option: ''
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
