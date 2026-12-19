import type { ThemeOptions } from './types'

export default (options: ThemeOptions) => ({
  slots: {
    root: 'flex w-full min-w-0 flex-col',
    trigger: 'group flex w-fit max-w-full min-w-0 items-center gap-1.5 text-sm text-muted text-start',
    leading: 'relative size-4 shrink-0',
    leadingIcon: 'size-4 shrink-0',
    chevronIcon: 'size-4 shrink-0 group-data-[state=open]:rotate-180 transition-transform duration-200 ease-out motion-reduce:transition-none',
    label: 'truncate',
    statusLabel: 'sr-only',
    suffix: 'shrink-0 whitespace-nowrap text-dimmed tabular-nums',
    externalLabel: 'sr-only',
    externalIcon: 'size-4 shrink-0',
    trailingIcon: 'size-4 shrink-0 group-data-[state=open]:rotate-180 transition-transform duration-200 ease-out motion-reduce:transition-none',
    content: 'data-[state=open]:animate-[collapsible-down_200ms_var(--ease-out)] data-[state=closed]:animate-[collapsible-up_200ms_var(--ease-out)] data-[state=closed]:overflow-hidden',
    body: 'mt-2 mb-1 ms-[calc(--spacing(2)-1px)] min-w-0 border-s border-default ps-4 pe-1 text-sm/relaxed text-muted whitespace-pre-wrap wrap-break-word',
    actions: 'flex items-center justify-end gap-1.5 pt-2'
  },
  variants: {
    interactive: {
      true: {
        trigger: ['cursor-pointer rounded-sm outline-primary/25 hover:text-default focus-visible:outline-3 disabled:cursor-default disabled:hover:text-muted', options.theme.transitions && 'transition-colors']
      }
    },
    chevron: {
      leading: '',
      trailing: ''
    },
    loading: {
      true: {
        leadingIcon: 'animate-spin'
      }
    },
    error: {
      true: {
        trigger: 'text-error'
      }
    },
    pending: {
      true: {
        trigger: 'opacity-60'
      }
    },
    alone: {
      false: {
        leadingIcon: ['absolute inset-0 group-hover:opacity-0 group-data-[state=open]:opacity-0', options.theme.transitions && 'transition-opacity duration-200 ease-out'],
        chevronIcon: ['absolute inset-0 opacity-0 group-hover:opacity-100 group-data-[state=open]:opacity-100', options.theme.transitions && 'transition-[rotate,opacity] duration-200 ease-out motion-reduce:transition-none']
      }
    }
  },
  compoundVariants: [{
    error: true,
    interactive: true,
    class: {
      trigger: 'hover:text-error disabled:hover:text-error'
    }
  }]
})
