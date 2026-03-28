import type { DependencyList, EffectCallback } from 'react'
import { useEffect, useRef } from 'react'

/**
 * Like useEffect, but skips the initial mount.
 * Used for callbacks that should only fire on subsequent renders (not during hydration).
 */
export const useUpdateEffect = (effect: EffectCallback, deps?: DependencyList) => {
  const isFirstMount = useRef(true)

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false

      return
    }

    return effect()
  }, deps)
}
