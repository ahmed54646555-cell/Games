import { useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { updateOwnProfile } from '../lib/firestoreService.ts';
import type { AppRoute } from '../components/Navbar.tsx';

interface ProfilePageProps {
  onNavigate: (route: AppRoute) => void;
}

const ACCENT_OPTIONS = ['#2563EB', '#7C3AED', '#0EA5E9', '#4F46E5', '#0284C7', '#6D28D9'];

export function ProfilePage({ onNavigate }: ProfilePageProps) {
  const { user, profile, setProfileState } = useAuth();
  const [username, setUsername] = useState(profile?.username || '');
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [avatarColor, setAvatarColor] = useState(profile?.avatarColor || '#2563EB');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user || !profile) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="text-sm text-slate-300">Please sign in to edit your profile.</p>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await updateOwnProfile(user.uid, { username, displayName, avatarColor });
      setProfileState((prev) =>
        prev
          ? {
              ...prev,
              username: username.trim().slice(0, 24) || prev.username,
              displayName: displayName.trim().slice(0, 64) || prev.displayName,
              avatarColor,
            }
          : prev,
      );
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <button
        type="button"
        onClick={() => onNavigate({ page: 'dashboard' })}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Dashboard</span>
      </button>

      <div>
        <h1 className="font-display text-3xl font-bold text-white">Player Profile</h1>
        <p className="mt-1 text-sm text-slate-400">
          Public leaderboard identity. Your email ({profile.email}) remains private.
        </p>
      </div>

      <form onSubmit={handleSave} className="arena-card rounded-2xl p-6 space-y-5">
        {error && (
          <div className="rounded-lg border border-red-500/40 bg-red-950/40 px-4 py-3 text-xs text-red-200">
            {error}
          </div>
        )}
        {saved && (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            <span>Profile updated and synced to public leaderboard.</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Leaderboard Username
          </label>
          <input
            type="text"
            required
            minLength={2}
            maxLength={24}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-[#0A1124] px-3 py-2.5 text-sm text-white focus:border-[#38BDF8] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">Display Name</label>
          <input
            type="text"
            required
            minLength={1}
            maxLength={64}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-[#0A1124] px-3 py-2.5 text-sm text-white focus:border-[#38BDF8] focus:outline-none"
          />
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-300 mb-2">Avatar Accent</span>
          <div className="flex flex-wrap gap-3">
            {ACCENT_OPTIONS.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setAvatarColor(color)}
                aria-label={`Select color ${color}`}
                className={`h-9 w-9 rounded-lg border-2 transition-transform ${
                  avatarColor === color ? 'border-white scale-105' : 'border-transparent opacity-75'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
