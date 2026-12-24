import { useId } from 'react'

export default function BlueprintBackground({ className = '' }) {
  const patternId = `blueprint-grid-${useId().replace(/:/g, '')}`

  return (
    <svg aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full text-stone-300 ${className}`}
      viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id={patternId} width="48" height="48" patternUnits="userSpaceOnUse">
          <path d="M48 0H0V48" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M24 0V48M0 24H48" fill="none" stroke="currentColor" strokeWidth=".75" />
        </pattern>
      </defs>
      <rect width="1600" height="1000" fill={`url(#${patternId})`} />
      <g fill="none" stroke="currentColor" strokeWidth="3">
        <path d="M170 220h310v250H170zM480 300h190v170H480M670 220h280v250H670" />
        <path d="M220 280h110v80H220zM370 280h60v140h-60M720 270h170v80H720zM720 390h90v40h-90" />
        <path d="M170 520h500M700 520h250M520 180v40M510 470v50M960 220v250" strokeDasharray="8 8" />
        <circle cx="480" cy="345" r="18" />
      </g>
    </svg>
  )
}
