import { useEffect, useRef, useState } from 'react'

export default function HeroScene({ className = '' }) {
  const box = useRef(null)
  const [playing] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const playingRef = useRef(playing)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let controller, cancelled = false
    import('./formScene')
      .then(({ createFormScene }) => {
        if (cancelled) return
        controller = createFormScene(box.current)
        controller.setPlaying(playingRef.current)
        setReady(true)
      })
      .catch((error) => {
        if (cancelled) return
        console.error('Unable to start the 3D hero scene; using the animated fallback.', error)
      })
    return () => {
      cancelled = true
      controller?.dispose()
    }
  }, [])

  return (
    <div ref={box} className={`relative min-w-0 overflow-hidden ${className}`}>
      {!ready && (
        <div className="hero-scene-fallback" aria-hidden="true">
          <svg className="hero-scene-fallback__art" viewBox="0 0 640 500" role="presentation">
            <ellipse cx="320" cy="414" rx="226" ry="38" fill="#111827" fillOpacity=".3" />
            <g className={playing ? 'hero-scene-fallback__model' : undefined}>
              <g className={playing ? 'hero-scene-fallback__piece hero-scene-fallback__piece--roof' : undefined} stroke="#e5e7eb" strokeLinejoin="round" strokeWidth="2">
                <path d="M320 76 518 188 320 300 122 188Z" fill="#9ca3af" fillOpacity=".9" />
              </g>
              <g className={playing ? 'hero-scene-fallback__piece hero-scene-fallback__piece--left' : undefined} stroke="#e5e7eb" strokeLinejoin="round" strokeWidth="2">
                <path d="M122 188 320 300v126L122 314Z" fill="#4b5563" fillOpacity=".92" />
                <path d="m158 205 124 70v108l-124-70Z" fill="#374151" />
                <path d="m179 223 82 46v84l-82-46Z" fill="#9ca3af" fillOpacity=".65" />
              </g>
              <g className={playing ? 'hero-scene-fallback__piece hero-scene-fallback__piece--right' : undefined} stroke="#e5e7eb" strokeLinejoin="round" strokeWidth="2">
                <path d="M320 300 518 188v126L320 426Z" fill="#6b7280" fillOpacity=".95" />
                <path d="m344 313 139-79v90l-139 79Z" fill="#374151" />
                <path d="m366 325 94-53v62l-94 53Z" fill="#9ca3af" fillOpacity=".65" />
              </g>
              <path d="M320 300v126M122 314l198 112 198-112M320 76v224" fill="none" stroke="#f3f4f6" strokeOpacity=".8" />
              <path d="m122 188 198 112 198-112" fill="none" stroke="#f9fafb" strokeOpacity=".75" />
            </g>
          </svg>
        </div>
      )}
    </div>
  )
}
