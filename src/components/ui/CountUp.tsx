// src/components/ui/CountUp.tsx
// Count-up animation using motion/react spring physics.
// Based on https://reactbits.dev/text-animations/count-up

import { useCallback, useEffect, useRef } from 'react'
import { useInView, useMotionValue, useSpring } from 'motion/react'

interface CountUpProps {
  to: number
  from?: number
  duration?: number
  delay?: number
  separator?: string
  className?: string
  startWhen?: boolean
}

const CountUp: React.FC<CountUpProps> = ({
  to,
  from = 0,
  duration = 1.8,
  delay = 0,
  separator = '',
  className = '',
  startWhen = true,
}) => {
  const ref = useRef<HTMLSpanElement>(null)
  const motionValue = useMotionValue(from)

  const damping  = 20 + 40 * (1 / duration)
  const stiffness = 100 * (1 / duration)

  const springValue = useSpring(motionValue, { damping, stiffness })
  const isInView = useInView(ref, { once: true, margin: '0px' })

  const format = useCallback((latest: number) => {
    const opts: Intl.NumberFormatOptions = {
      useGrouping: !!separator,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }
    const formatted = new Intl.NumberFormat('es-MX', opts).format(Math.round(latest))
    return separator ? formatted.replace(/,/g, separator) : formatted
  }, [separator])

  // Set initial display value
  useEffect(() => {
    if (ref.current) ref.current.textContent = format(from)
  }, [from, format])

  // Trigger animation when in view
  useEffect(() => {
    if (!isInView || !startWhen) return
    const t = window.setTimeout(() => {
      motionValue.set(to)
    }, delay * 1000)
    return () => window.clearTimeout(t)
  }, [isInView, startWhen, motionValue, to, delay])

  // Subscribe to spring updates
  useEffect(() => {
    const unsub = springValue.on('change', (latest) => {
      if (ref.current) ref.current.textContent = format(latest)
    })
    return unsub
  }, [springValue, format])

  return <span ref={ref} className={className} />
}

export default CountUp
