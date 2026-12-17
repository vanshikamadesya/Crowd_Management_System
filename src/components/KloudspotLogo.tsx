export function KloudspotLogo() {
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 9,
        color: '#ffffff',
        userSelect: 'none',
      }}
    >
      <svg
        width="26"
        height="26"
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M14 4.5C9.2 4.5 5.5 8.1 5.5 12.7C5.5 16.5 8.1 19.6 11.7 20.6C12.3 20.8 12.9 20.3 12.9 19.7V16.6C12.9 16.1 12.5 15.7 12.1 15.6C10.5 15.1 9.4 13.7 9.4 12C9.4 9.9 11.4 8.2 14 8.2C16.6 8.2 18.6 9.9 18.6 12C18.6 13.7 17.5 15.1 15.9 15.6C15.5 15.7 15.1 16.1 15.1 16.6V22.5C15.1 23.1 15.7 23.6 16.3 23.4C20 22.3 22.5 19 22.5 15C22.5 9.2 18.7 4.5 14 4.5Z"
          fill="currentColor"
        />
        <circle cx="14" cy="12" r="2.2" fill="currentColor" />
      </svg>
      <span
        style={{
          fontSize: '1.2rem',
          fontWeight: 700,
          letterSpacing: '-0.02em',
          lineHeight: 1,
        }}
      >
        kloudspot
      </span>
    </div>
  );
}

export function MeshPatternSvg({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 240 400"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <g stroke="#2dd4bf" strokeWidth="0.7" fill="none" opacity="0.55">
        <path d="M-20 40 L90 10 L180 70 L260 20" />
        <path d="M-10 130 L75 85 L155 150 L250 110" />
        <path d="M-20 220 L105 180 L195 250 L260 210" />
        <path d="M-10 320 L85 270 L170 340 L255 300" />
        <path d="M90 10 L75 85 L105 180 L85 270 L120 390" />
        <path d="M180 70 L155 150 L195 250 L170 340" />
        <path d="M10 40 L75 85 L180 70" />
        <path d="M75 85 L195 250" />
        <path d="M105 180 L170 340" />
      </g>
    </svg>
  );
}
