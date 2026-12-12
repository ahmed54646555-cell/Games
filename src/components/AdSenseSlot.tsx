import { useAuth } from '../context/AuthContext.tsx';

interface AdSenseSlotProps {
  slotLabel: string;
  format?: 'leaderboard' | 'rectangle';
}

/**
 * Policy-compliant Google AdSense placeholder container.
 * Placed strictly outside game playfields and interactive controls with clear separation.
 */
export function AdSenseSlot({ slotLabel, format = 'leaderboard' }: AdSenseSlotProps) {
  const { settings } = useAuth();
  if (!settings.adsEnabled) return null;

  const heightClass = format === 'leaderboard' ? 'min-h-[96px]' : 'min-h-[250px]';

  return (
    <aside
      aria-label="Advertisement slot"
      className="my-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8"
    >
      <div className={`rounded-xl border border-slate-800/80 bg-[#090F20] p-4 flex flex-col items-center justify-center text-center ${heightClass}`}>
        <span className="text-[11px] font-medium tracking-wider text-slate-500 mb-1">
          Advertisement
        </span>
        <p className="text-xs text-slate-400">
          {slotLabel} · Google AdSense Placement Ready (Separated from navigation and game controls)
        </p>
      </div>
    </aside>
  );
}
