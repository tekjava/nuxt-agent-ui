import { computed, onUnmounted, ref, watch } from 'vue'

export interface AutoOpenProps {
  open?: boolean
  defaultOpen?: boolean
  /**
   * Whether to automatically open when the work starts.
   * @defaultValue true
   */
  autoOpen?: boolean
  /**
   * The delay in milliseconds before auto-closing when the work ends.
   * Set to `0` to disable auto-close. Skipped when the user toggled it while the work ran.
   * @defaultValue 500
   */
  autoCloseDelay?: number
}

/**
 * The open state of a collapsible that follows work in progress, with the behavior of
 * Nuxt UI's `ChatReasoning`: `active` plays the part of its `streaming` prop.
 */
export function useAutoOpen(props: AutoOpenProps, active: () => boolean, emit: (value: boolean) => void) {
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

      if (!wasActive) {
        userToggled = false

        if (props.autoOpen) {
          setOpen(true)
        }
      }
    } else if (wasActive && (props.autoCloseDelay ?? 0) > 0 && !userToggled) {
      autoCloseTimeout = setTimeout(() => setOpen(false), props.autoCloseDelay)
    }
  }, { immediate: true })

  onUnmounted(clearAutoClose)

  const open = computed(() => props.open !== undefined ? props.open : internalOpen.value)

  function onUpdateOpen(value: boolean) {
    if (active()) {
      userToggled = true
    }

    setOpen(value)
  }

  return { open, onUpdateOpen }
}
