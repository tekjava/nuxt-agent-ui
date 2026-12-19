import type { ThemeOptions } from './types'

export default (options: ThemeOptions) => ({
  slots: {
    root: 'flex w-full min-w-0 flex-col',
    line: 'group flex w-fit max-w-full min-w-0 items-center gap-1.5 text-sm text-muted text-start',
    leading: 'relative size-4 shrink-0',
    leadingIcon: 'size-4 shrink-0',
    chevronIcon: 'size-4 shrink-0 group-data-[state=open]:rotate-180 transition-transform duration-200 ease-out motion-reduce:transition-none',
    title: 'min-w-0 truncate',
    description: 'shrink-0 text-dimmed tabular-nums',
    external: 'sr-only',
    trailingIcon: 'size-4 shrink-0',
    content: 'data-[state=open]:animate-[collapsible-down_200ms_var(--ease-out)] data-[state=closed]:animate-[collapsible-up_200ms_var(--ease-out)] data-[state=closed]:overflow-hidden',
    body: 'mt-2 mb-1 min-w-0 text-sm/relaxed text-muted wrap-break-word has-[>[data-trace]]:ms-[calc(--spacing(2)-1px)] has-[>[data-trace]]:border-s has-[>[data-trace]]:border-default has-[>[data-trace]]:ps-4 has-[>[data-trace]]:pe-1'
  },
  variants: {
    status: {
      running: '',
      error: {
        line: 'text-error'
      },
      pending: {
        line: 'opacity-60'
      }
    },
    loading: {
      true: {
        leadingIcon: 'animate-spin'
      }
    },
    interactive: {
      true: {
        line: ['cursor-pointer rounded-sm outline-primary/25 hover:text-default focus-visible:outline-3 disabled:cursor-default disabled:hover:text-muted', options.theme.transitions && 'transition-colors']
      }
    },
    chevron: {
      leading: '',
      trailing: ''
    },
    alone: {
      false: {
        leadingIcon: ['absolute inset-0 group-hover:opacity-0 group-data-[state=open]:opacity-0', options.theme.transitions && 'transition-opacity duration-200 ease-out'],
        chevronIcon: ['absolute inset-0 opacity-0 group-hover:opacity-100 group-data-[state=open]:opacity-100', options.theme.transitions && 'transition-[rotate,opacity] duration-200 ease-out motion-reduce:transition-none']
      }
    }
  },
  compoundVariants: [{
    status: 'error' as const,
    interactive: true,
    class: {
      line: 'hover:text-error disabled:hover:text-error'
    }
  }]
})
