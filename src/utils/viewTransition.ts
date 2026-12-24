export function runViewTransition(action: () => void, reduced = false): void {
  if (
    reduced ||
    typeof document === 'undefined' ||
    typeof (document as Document & { startViewTransition?: (cb: () => void) => unknown })
      .startViewTransition !== 'function'
  ) {
    action()
    return
  }
  ;(
    document as Document & { startViewTransition: (cb: () => void) => void }
  ).startViewTransition(() => {
    action()
  })
}
