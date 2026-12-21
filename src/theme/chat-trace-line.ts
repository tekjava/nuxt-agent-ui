import type { ThemeOptions } from './types'

export default (options: ThemeOptions) => ({
  slots: {
    root: 'flex w-full min-w-0 flex-col',
    trigger: 'group flex w-full min-w-0 items-center gap-1.5 text-sm text-muted',
    // `flex`, so the icon is a flex item and not an inline box on a line of the text's height, which is taller than this box and spills under the row
    leading: 'relative flex size-4 shrink-0',
    leadingIcon: 'size-4 shrink-0',
    chevronIcon: 'size-4 shrink-0 group-data-[state=open]:rotate-180 transition-transform duration-200 ease-out motion-reduce:transition-none',
    label: 'truncate',
    statusLabel: 'sr-only',
    suffix: 'text-dimmed ms-1',
    externalLabel: 'sr-only',
    externalIcon: 'size-4 shrink-0',
    trailingIcon: 'size-4 shrink-0 group-data-[state=open]:rotate-180 transition-transform duration-200 ease-out motion-reduce:transition-none',
    content: 'data-[state=open]:animate-[collapsible-down_200ms_var(--ease-out)] data-[state=closed]:animate-[collapsible-up_200ms_var(--ease-out)] data-[state=closed]:overflow-hidden',
    body: 'text-sm text-dimmed whitespace-pre-wrap',
    actions: 'flex items-center justify-end gap-1.5'
  },
  variants: {
    variant: {
      inline: {
        trigger: 'rounded-sm outline-primary/25 focus-visible:outline-3',
        body: 'pt-2',
        actions: 'pt-2'
      },
      card: {
        root: 'rounded-md ring ring-default overflow-hidden outline-primary/25 has-focus-visible:outline-3 has-focus-visible:ring-primary',
        trigger: 'px-2 py-1 focus:outline-none',
        trailingIcon: 'ms-auto',
        body: 'border-t border-default p-2 max-h-[200px] overflow-y-auto focus:outline-none',
        actions: 'border-t border-default p-2'
      }
    },
    interactive: {
      true: {
        trigger: ['hover:text-default disabled:cursor-default disabled:hover:text-muted', options.theme.transitions && 'transition-colors']
      }
    },
    nested: {
      true: ''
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
    nested: true,
    variant: 'inline' as const,
    class: {
      root: 'ps-5.5'
    }
  }, {
    error: true,
    interactive: true,
    class: {
      trigger: 'hover:text-error disabled:hover:text-error'
    }
  }],
  defaultVariants: {
    variant: 'inline' as const
  }
})
