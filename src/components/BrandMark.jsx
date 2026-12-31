export default function BrandMark({ size = 40, withWordmark = true, tone = 'dark', subtitle = '' }) {
  const wordmarkColor = tone === 'light' ? '#FFFFFF' : '#0F1A14'
  const subtitleColor = tone === 'light' ? 'rgba(255,255,255,0.78)' : '#6F7A73'

  return (
    <div className="brand-mark" aria-label="Haruu Ride">
      <span
        className="brand-mark__icon"
        style={{ width: size, height: size, borderRadius: Math.round(size * 0.3) }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 48 48" width={Math.round(size * 0.68)} height={Math.round(size * 0.68)} fill="none">
          <path
            d="M11 25.5a3 3 0 0 1 3-3h1.4l3.1-6.4A5 5 0 0 1 23 13.3h7.6a5 5 0 0 1 4.2 2.3l2.4 3.9H39a3 3 0 0 1 3 3v6.2a2 2 0 0 1-2 2h-2.1a4.4 4.4 0 0 1-8.7 0H18.8a4.4 4.4 0 0 1-8.7 0H10a2 2 0 0 1-2-2v-5.2h3Zm10.2-7.6-2.1 4.6h15.6l-1.9-3.1a2 2 0 0 0-1.7-.9h-7.4a2 2 0 0 0-1.8 1.1l-.7 1.4v-2.1Z"
            fill="#FFFFFF"
            opacity="0.96"
          />
        </svg>
      </span>
      {withWordmark && (
        <span className="brand-mark__text">
          <span className="brand-mark__wordmark" style={{ fontSize: Math.max(17, Math.round(size * 0.5)) }}>
            <span style={{ color: wordmarkColor }}>Haruu</span>
            <span className="brand-mark__wordmark-accent">Ride</span>
          </span>
          {subtitle ? (
            <span className="brand-mark__subtitle" style={{ color: subtitleColor }}>
              {subtitle}
            </span>
          ) : null}
        </span>
      )}
    </div>
  )
}
