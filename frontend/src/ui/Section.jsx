import { useEffect, useRef } from 'react'
import { registerSection } from '../scrollState.js'

/**
 * A page section that tells the 3D scene where it is.
 *
 * `index` matches an entry in SHOTS (src/three/Scene.jsx), so scrolling this
 * section into view moves the camera to the matching shot.
 */
export default function Section({ index, children, ...props }) {
  const ref = useRef()
  useEffect(() => {
    registerSection(index, ref.current)
    return () => registerSection(index, null)
  }, [index])
  return (
    <section ref={ref} {...props}>
      {children}
    </section>
  )
}
