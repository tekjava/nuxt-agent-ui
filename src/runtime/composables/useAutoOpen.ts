import { computed, onUnmounted, ref, watch } from 'vue'

export interface AutoOpenProps {
  open?: boolean
  defaultOpen?: boolean
  /**
   * Whether to automatically open when the work starts, and when it fails.
   * @defaultValue true
   */
  autoOpen?: boolean
  /**
   * The delay in milliseconds before auto-closing when the work ends.
   * Set to `0` to disable auto-close. Skipped once the user toggled it, and when the work failed.
   * @defaultValue 500
   */
  autoCloseDelay?: number
}

/**
 * The open state of a collapsible that follows work in progress, with the behavior of
 * Nuxt UI's `ChatReasoning`: `active` plays the part of its `streaming` prop.
 * Unlike `ChatReasoning`, which has no error state, it opens and stays open when the work `failed`.
 * Unlike `ChatReasoning`, which forgets the user's toggle at the next run, a toggle ends the
 * automatic opening and closing for the life of the component.
 */
export function useAutoOpen(props: AutoOpenProps, active: () => boolean, emit: (value: boolean) => void, failed: () => boolean = () => false) {
  const internalOpen = ref(props.defaultOpen ?? (active() && !!props.autoOpen))

  let autoCloseTimeout: ReturnType<typeof setTimeout> | undefined
  let userToggled = false

  function clearAutoClose() {
    if (autoCloseTimeout) {
      clearTimeout(autoCloseTimeout)
      autoCloseTimeout = undefined
    }
  }

  function setOpen(value: boolean) {
    clearAutoClose()
    internalOpen.value = value
    emit(value)
  }

  watch(active, (isActive, wasActive) => {
    if (isActive) {
      clearAutoClose()

      if (!wasActive && props.autoOpen && !userToggled) {
        setOpen(true)
      }
    } else if (wasActive && (props.autoCloseDelay ?? 0) > 0 && !userToggled && !failed()) {
      autoCloseTimeout = setTimeout(() => setOpen(false), props.autoCloseDelay)
    }
  }, { immediate: true })

  // The failure can come without the work ever being active, or after the close already fired
  watch(failed, (hasFailed) => {
    if (!hasFailed) {
      return
    }

    clearAutoClose()

    if (props.autoOpen && !userToggled && !internalOpen.value) {
      setOpen(true)
    }
  })

  onUnmounted(clearAutoClose)

  const open = computed(() => props.open !== undefined ? props.open : internalOpen.value)

  function onUpdateOpen(value: boolean) {
    userToggled = true
    setOpen(value)
  }

  return { open, onUpdateOpen }
}
