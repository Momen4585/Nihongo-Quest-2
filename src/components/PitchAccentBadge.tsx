import React from 'react';
import { splitMoras } from '../data/kana';
import { expectedContour, getPitchPatternLabel } from '../utils/pitch';

interface PitchAccentBadgeProps {
  reading: string;
  pattern?: number;
  compact?: boolean;
}

export const PitchAccentBadge: React.FC<PitchAccentBadgeProps> = ({
  reading,
  pattern,
  compact = false,
}) => {
  if (pattern === undefined || pattern === null) return null;
  const moras = splitMoras(reading);
  if (!moras.length) return null;
  const levels = expectedContour(moras.length, pattern);
  const label = getPitchPatternLabel(pattern, moras.length);

  return (
    <span
      className="inline-flex items-center gap-2 align-middle"
      title={`Tokyo standard pitch accent: ${label}`}
    >
      <span className="inline-flex items-end jp text-sm leading-none tracking-wide">
        {moras.map((m, i) => {
          const isHigh = levels[i] === 'H';
          const isDrop = pattern > 0 && i + 1 === pattern;
          return (
            <span
              key={`${m}-${i}`}
              lang="ja"
              className={`inline-block px-1 py-0.5 border-t-2 border-b-2 ${
                isHigh
                  ? 'border-t-[var(--accent)] border-b-transparent text-[var(--ink)] font-semibold'
                  : 'border-t-transparent border-b-[var(--line-strong)] text-[var(--mute)]'
              } ${isDrop ? 'border-r-2 border-r-[var(--accent)] pr-1.5 mr-0.5' : ''}`}
            >
              {m}
            </span>
          );
        })}
      </span>
      {!compact && (
        <span className="text-xs font-medium text-[var(--accent)]">
          [{pattern}] {label.split(' ')[1] || label}
        </span>
      )}
    </span>
  );
};
