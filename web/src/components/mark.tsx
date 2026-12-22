/** The shield with a raindrop. On the dark board the shield is gold and the drop green; on light, the reverse. */
export function Shield({ size = 34, light = false }: { size?: number; light?: boolean }) {
  const [outer, drop] = light
    ? ['var(--board)', 'var(--marigold)']
    : ['var(--marigold)', 'var(--board)'];
  return (
    <svg
      width={size * 0.8}
      height={size}
      viewBox="0 0 24 30"
      aria-hidden="true"
      style={{ flex: 'none' }}
    >
      <path
        d="M12 0c3.6 2 7.600 3 12 3v12c0 7-4.800 12-12 15C4.800 27 0 22 0 15V3c4.400 0 8.400-1 12-3z"
        fill={outer}
      />
      <path
        d="M12 7c3 4.200 5.500 7.200 5.500 10.500a5.500 5.500 0 0 1-11 0C6.500 14.200 9 11.200 12 7z"
        fill={drop}
      />
    </svg>
  );
}

/** Product name with the shield. */
export function Mark({ light = false }: { light?: boolean }) {
  return (
    <div className="mark">
      <Shield light={light} />
      <span>FasalShield</span>
    </div>
  );
}
