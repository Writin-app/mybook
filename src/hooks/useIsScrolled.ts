import { useEffect, useState, type RefObject } from 'react'

/**
 * Tracks whether the nearest scrollable <main> container (or window) is scrolled past the top.
 */
export function useIsScrolled(ref: RefObject<HTMLElement | null>) {
  const [isScrolled, setIsScrolled] = useState(false)

  useEffect(() => {
    const container = ref.current?.closest('main')
    const getScrollTop = () => (container ? container.scrollTop : window.scrollY)
    const onScroll = () => {
      setIsScrolled(getScrollTop() > 0)
    }
    onScroll()
    const target: EventTarget = container ?? window
    target.addEventListener('scroll', onScroll, { passive: true })
    return () => target.removeEventListener('scroll', onScroll)
  }, [ref])

  return isScrolled
}
