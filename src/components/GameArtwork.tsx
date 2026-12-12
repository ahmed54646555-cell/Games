import { useState } from 'react';
import { Brain, Calculator, Grid3X3, Sparkles, Type } from 'lucide-react';

interface GameArtworkProps {
  src: string;
  alt: string;
  slug?: string;
  className?: string;
}

export function GameArtwork({ src, alt, slug, className = '' }: GameArtworkProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    const Icon =
      slug === 'math-challenge'
        ? Calculator
        : slug === 'number-puzzle'
          ? Grid3X3
          : slug === 'word-challenge'
            ? Type
            : slug === 'daily-challenge'
              ? Sparkles
              : Brain;

    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0F172E] via-[#131D3D] to-[#1D1540] text-slate-300 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Icon className="h-10 w-10 text-[#38BDF8] mb-2" />
        <span className="text-xs font-medium text-slate-400 px-4 text-center">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
