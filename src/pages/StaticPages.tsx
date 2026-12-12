import { useState } from 'react';
import { CheckCircle2, Mail, Shield, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

export function AboutPage() {
  const { settings } = useAuth();
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div className="space-y-3">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
          About {settings.siteName}
        </h1>
        <p className="text-base leading-relaxed text-slate-300">
          {settings.siteName} is an original browser mind-sports platform designed around fair
          play, deterministic daily challenges, and crisp cognitive training across memory,
          mental arithmetic, spatial logic, and vocabulary.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="arena-card rounded-xl p-6 space-y-2">
          <Shield className="h-6 w-6 text-[#38BDF8]" />
          <h2 className="font-display text-lg font-semibold text-white">
            Server-Verified Fair Play
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            Every ranked game session opens with a signed server token and seed. Scores, elapsed
            durations, and solution proofs are verified on our Express backend before updating player
            XP or public leaderboards.
          </p>
        </div>

        <div className="arena-card rounded-xl p-6 space-y-2">
          <Sparkles className="h-6 w-6 text-[#A78BFA]" />
          <h2 className="font-display text-lg font-semibold text-white">
            Original Mechanics & Accessibility
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            All five games use original rules, clean geometric visuals, keyboard and touch controls,
            optional synthesized Web Audio cues, and policy-compliant ad spacing kept away from
            gameplay controls.
          </p>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { user, profile } = useAuth();
  const [name, setName] = useState(profile?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = (await res.json()) as { error?: string; received?: boolean };
      if (!res.ok) {
        throw new Error(data.error || 'Failed to send inquiry.');
      }
      setSent(true);
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white flex items-center gap-3">
          <Mail className="h-7 w-7 text-[#38BDF8]" />
          <span>Contact BrainArena</span>
        </h1>
        <p className="text-sm sm:text-base text-slate-300">
          Report a bug, ask about leaderboard verification, or reach out to our platform team.
        </p>
      </div>

      {sent ? (
        <div className="mt-8 rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-6 space-y-3">
          <div className="flex items-center gap-2 text-emerald-300 font-semibold">
            <CheckCircle2 className="h-5 w-5" />
            <span>Message Received</span>
          </div>
          <p className="text-sm text-slate-200">
            Thank you for contacting BrainArena. Your inquiry has been logged for review.
          </p>
          <button
            type="button"
            onClick={() => setSent(false)}
            className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
          >
            Send Another Message
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 arena-card rounded-xl p-6 space-y-5">
          {error && (
            <div className="rounded-lg border border-red-500/40 bg-red-950/40 px-4 py-3 text-sm text-red-200">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Your Name</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#0A1124] px-3 py-2.5 text-sm text-white focus:border-[#38BDF8] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Email Address</label>
              <input
                type="email"
                required
                maxLength={200}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#0A1124] px-3 py-2.5 text-sm text-white focus:border-[#38BDF8] focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Subject</label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={120}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Leaderboard inquiry or bug report"
              className="w-full rounded-lg border border-slate-700 bg-[#0A1124] px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#38BDF8] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Message</label>
            <textarea
              rows={5}
              required
              minLength={10}
              maxLength={2000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0A1124] px-3 py-2.5 text-sm text-white focus:border-[#38BDF8] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors"
          >
            {submitting ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      )}
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <h1 className="font-display text-3xl font-bold text-white">Privacy Policy</h1>
      <p className="text-xs text-slate-400">Last updated: December 2026</p>
      <div className="space-y-5 text-sm leading-relaxed text-slate-300">
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-white">1. Data We Collect</h2>
          <p>
            When you sign in with Google Authentication on BrainArena, we store your display name,
            chosen username, email address (isolated in private account storage), and gameplay
            progression records (scores, XP, streaks, and unlocked achievements).
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-white">2. Public Leaderboards</h2>
          <p>
            Public leaderboards display only your public username, avatar accent, level, streak, and
            verified scores. Your email address is never exposed on public leaderboards.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-white">3. Advertising & Cookies</h2>
          <p>
            BrainArena includes reserved, clearly labeled advertising zones designed to comply with
            publisher placement policies. Local browser storage is used solely for audio mute
            preferences and session continuity.
          </p>
        </section>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <h1 className="font-display text-3xl font-bold text-white">Terms of Service</h1>
      <p className="text-xs text-slate-400">Last updated: December 2026</p>
      <div className="space-y-5 text-sm leading-relaxed text-slate-300">
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-white">1. Fair Play & Integrity</h2>
          <p>
            Automated bots, score tampering, session replay attacks, and client manipulation are
            prohibited. BrainArena validates session timing and answer proofs server-side and may
            revoke invalid scores or restrict accounts that violate fair-play rules.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-white">2. Intellectual Property</h2>
          <p>
            All original BrainArena games, geometric visual assets, and platform interfaces remain the
            property of BrainArena and are provided for personal, non-commercial browser play.
          </p>
        </section>
      </div>
    </div>
  );
}
