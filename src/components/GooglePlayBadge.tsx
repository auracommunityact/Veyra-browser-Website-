import React from 'react';
import { GOOGLE_PLAY_CONFIG } from '../config/veyraConfig';

interface GooglePlayBadgeProps {
  /** Alignment of the badge row and optional helper caption. */
  align?: 'center' | 'start';
  /** Show a concise clarification separating public Play Store availability from Closed Beta. */
  showNote?: boolean;
  /** Optional compact sizing for tighter card layouts. */
  compact?: boolean;
  className?: string;
}

/**
 * Official "Get it on Google Play" badge component.
 * Uses untouched official Google Play badge artwork (/google-play-badge.png, 646x250).
 * Non-interactive with a "COMING SOON" label until GOOGLE_PLAY_CONFIG.listingUrl is set
 * to a real public Google Play Store listing URL.
 */
export const GooglePlayBadge: React.FC<GooglePlayBadgeProps> = ({
  align = 'start',
  showNote = false,
  compact = false,
  className = '',
}) => {
  const { isAvailable, listingUrl, badgeAssetPath, statusLabel, availabilityNote } =
    GOOGLE_PLAY_CONFIG;

  const badgeSizeClass = compact
    ? 'h-[50px] sm:h-[54px] w-auto'
    : 'h-[56px] sm:h-[64px] w-auto';

  const alignItemsClass = align === 'center' ? 'items-center text-center' : 'items-start text-left';
  const rowJustifyClass = align === 'center' ? 'justify-center' : 'justify-start';

  const badgeImg = (
    <img
      src={badgeAssetPath}
      alt="Get it on Google Play"
      width={646}
      height={250}
      loading="lazy"
      decoding="async"
      draggable={false}
      className={`${badgeSizeClass} block select-none object-contain`}
    />
  );

  return (
    <div className={`flex flex-col gap-1.5 ${alignItemsClass} ${className}`}>
      <div className={`flex flex-wrap items-center gap-2 ${rowJustifyClass}`}>
        {isAvailable && listingUrl ? (
          <a
            href={listingUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Get VEYRA Browser on Google Play (opens in a new tab)"
            className="inline-block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#080910] rounded-lg transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0"
          >
            {badgeImg}
          </a>
        ) : (
          <>
            <span
              role="img"
              aria-label="Get it on Google Play — Coming soon. VEYRA Browser is not yet publicly available on Google Play."
              aria-disabled="true"
              className="inline-block cursor-default select-none"
            >
              {badgeImg}
            </span>
            <span className="inline-flex items-center px-2.5 py-1 rounded-md border border-[#38E8FF]/30 bg-[#10121D] text-[10px] font-mono font-semibold tracking-[0.14em] uppercase text-[#38E8FF] whitespace-nowrap">
              {statusLabel}
            </span>
          </>
        )}
      </div>

      {!isAvailable && showNote && (
        <p className="text-[11px] sm:text-xs text-[#A5A9BC] leading-snug max-w-md">
          {availabilityNote}
        </p>
      )}
    </div>
  );
};
