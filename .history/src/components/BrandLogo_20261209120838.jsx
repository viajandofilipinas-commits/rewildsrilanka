export function BrandLogo({ variant = 'light', compact = false }) {
  const isDarkBg = variant === 'dark';

  const islandFill = isDarkBg ? 'rgba(139, 182, 127, 0.22)' : 'rgba(99, 139, 89, 0.16)';
  const islandStroke = isDarkBg ? '#A7C99E' : '#173F35';
  const trunkColor = isDarkBg ? '#D9B38C' : '#A77B52';
  const canopyLight = isDarkBg ? '#A7C99E' : '#638B59';
  const canopyDeep = isDarkBg ? '#78A36D' : '#173F35';
  const wordmarkColor = isDarkBg ? '#F7F7F0' : '#173F35';
  const subColor = isDarkBg ? 'rgba(247, 247, 240, 0.72)' : 'rgba(23, 63, 53, 0.68)';

  return (
    <span className="brand-logo" aria-label="Rewild Sri Lanka">
      <svg
        width={compact ? 34 : 40}
        height={compact ? 40 : 48}
        viewBox="0 0 64 76"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M27.5 6.5C29.7 5.4 32.1 6.8 33.2 9.4C33.8 11.0 33.6 13.1 34.9 15.2C37.3 19.1 41.3 23.7 44.3 29.4C47.6 35.8 49.6 43.1 48.7 50.3C47.8 57.6 43.2 64.4 36.7 68.3C31.7 71.3 25.1 71.0 21.1 66.9C17.0 62.8 15.5 56.5 16.1 49.8C16.5 44.0 17.5 38.4 18.6 33.3C19.6 29.1 19.0 25.6 20.7 21.9C22.0 19.1 24.3 17.6 25.0 14.4C25.5 11.7 24.7 8.0 27.5 6.5Z"
          fill={islandFill}
          stroke={islandStroke}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M26 57.5C29.5 56.2 34.5 56.2 38 57.5"
          stroke={trunkColor}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M32 56.5V35.5"
          stroke={trunkColor}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M32 46.5L26 40.5M32 42.5L38 37"
          stroke={trunkColor}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="32" cy="29" r="7.5" fill={canopyLight} />
        <circle cx="25" cy="35" r="5.5" fill={canopyDeep} />
        <circle cx="39" cy="35" r="5.5" fill={canopyDeep} />
      </svg>

      {!compact && (
        <span className="brand-wordmark">
          <strong style={{ color: wordmarkColor }}>Rewild Sri Lanka</strong>
          <small style={{ color: subColor }}>Mountain Reforestation Camp</small>
        </span>
      )}
    </span>
  );
}

