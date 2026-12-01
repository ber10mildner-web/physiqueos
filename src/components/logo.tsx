/**
 * Visely logo: a measuring ring with a pupil ("see what works").
 * Follows the theme: the tile is the text colour, the ring the background colour.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden="true">
      <rect width="512" height="512" rx="114" fill="var(--text)" />
      <circle
        cx="256"
        cy="256"
        r="128"
        fill="none"
        stroke="var(--bg)"
        strokeWidth="46"
        strokeLinecap="round"
        strokeDasharray="627.3 804.2"
        transform="rotate(-50 256 256)"
      />
      <circle cx="256" cy="256" r="46" fill="var(--logo-dot)" />
    </svg>
  );
}
