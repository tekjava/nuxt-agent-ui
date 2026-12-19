export default {
  slots: {
    root: '',
    wrapper: 'flex flex-col gap-2',
    message: 'font-mono text-xs/relaxed text-error text-start whitespace-pre-wrap wrap-break-word',
    frames: '',
    frame: '',
    internal: '',
    internalFrames: 'overflow-hidden rounded-md border border-muted bg-muted outline-primary/25 has-focus-visible:border-primary has-focus-visible:outline-3',
    internalBody: 'max-h-64 overflow-auto px-3 py-2 focus:outline-none',
    internalList: 'flex flex-col gap-1 font-mono text-xs/relaxed text-muted text-start',
    internalFrame: 'whitespace-nowrap',
    more: ''
  }
}
