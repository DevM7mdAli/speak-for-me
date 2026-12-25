import { mark } from '@speak-for-me/brand';

/**
 * The app's icon: a speech bubble with sound leaving it.
 *
 * Inlined rather than loaded as an image so it stays crisp at any size and
 * needs no network request. Plain SVG attributes only, because the favicon
 * and the Open Graph images draw it through Satori as well.
 */
export function BrandMark({
  className,
  size,
  rounded = true,
  decorative = false,
}: {
  className?: string;
  size?: number;
  rounded?: boolean;
  /** Beside the app's written name, where announcing it would repeat it. */
  decorative?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 1024 1024"
      width={size}
      height={size}
      className={className}
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': 'Speak For Me' })}
    >
      <rect width="1024" height="1024" rx={rounded ? 224 : 0} fill={mark.ground} />
      <path fill={mark.bubbleColor} d={mark.bubble} />
      {mark.waves.map((wave) => (
        <path
          key={wave}
          d={wave}
          fill="none"
          stroke={mark.waveColor}
          strokeWidth={mark.waveWidth}
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}
