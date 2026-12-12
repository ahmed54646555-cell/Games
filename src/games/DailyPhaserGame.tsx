import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { Volume2, VolumeX } from 'lucide-react';
import { arenaAudio } from '../lib/audio.ts';
import { hashSeed, mulberry32, type SessionSubmissionPayload } from '../shared/scoring.ts';

interface DailyPhaserGameProps {
  seed: string;
  targetScore: number;
  onFinish: (proof: SessionSubmissionPayload['dailyProof'], durationMs: number) => void;
}

interface HudSnapshot {
  wave: number;
  maxWaves: number;
  status: string;
  hits: number;
  misses: number;
}

export function DailyPhaserGame({ seed, targetScore, onFinish }: DailyPhaserGameProps) {
  const [phase, setPhase] = useState<'TITLE_MENU' | 'PLAYING'>('TITLE_MENU');
  const [muted, setMuted] = useState(arenaAudio.isMuted());
  const [hud, setHud] = useState<HudSnapshot>({
    wave: 1,
    maxWaves: 8,
    status: 'Watch the neural node sequence...',
    hits: 0,
    misses: 0,
  });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const phaserRef = useRef<Phaser.Game | null>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    if (phase !== 'PLAYING' || !containerRef.current) return;

    const MAX_WAVES = 8;
    const rng = mulberry32(hashSeed(seed));
    const waveSequences: number[][] = [];
    for (let w = 1; w <= MAX_WAVES; w++) {
      const length = w + 2; // Wave 1 = 3 steps, Wave 8 = 10 steps
      const seq: number[] = [];
      for (let i = 0; i < length; i++) {
        seq.push(Math.floor(rng() * 9));
      }
      waveSequences.push(seq);
    }

    const startedAt = Date.now();
    let destroyed = false;

    class ArenaSequenceScene extends Phaser.Scene {
      private nodes: Phaser.GameObjects.Container[] = [];
      private nodeBgs: Phaser.GameObjects.Graphics[] = [];
      private waveIdx = 0;
      private playerStep = 0;
      private acceptingInput = false;
      private hits = 0;
      private misses = 0;
      private perfectWaves = 0;
      private waveHadMiss = false;

      constructor() {
        super('ArenaSequenceScene');
      }

      create() {
        const w = this.scale.width;
        const h = this.scale.height;
        const gridSize = Math.min(w, h) - 48;
        const cell = gridSize / 3;
        const startX = (w - gridSize) / 2 + cell / 2;
        const startY = (h - gridSize) / 2 + cell / 2;

        // Subtle grid guide lines
        const bgLines = this.add.graphics();
        bgLines.lineStyle(1, 0x1e293b, 0.7);
        bgLines.strokeRoundedRect((w - gridSize) / 2 - 8, (h - gridSize) / 2 - 8, gridSize + 16, gridSize + 16, 16);

        for (let i = 0; i < 9; i++) {
          const r = Math.floor(i / 3);
          const c = i % 3;
          const x = startX + c * cell;
          const y = startY + r * cell;
          const radius = Math.min(44, cell * 0.36);

          const container = this.add.container(x, y);
          const g = this.add.graphics();
          this.drawNode(g, radius, 0x0f172e, 0x334155);

          const label = this.add
            .text(0, 0, String(i + 1), {
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: '18px',
              color: '#94a3b8',
            })
            .setOrigin(0.5);

          container.add([g, label]);
          container.setSize(radius * 2, radius * 2);
          container.setInteractive({ useHandCursor: true });

          container.on('pointerdown', () => this.handlePlayerPick(i, radius));
          this.nodes.push(container);
          this.nodeBgs.push(g);
        }

        // Keyboard 1-9 support
        this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
          const num = Number(event.key);
          if (num >= 1 && num <= 9) {
            this.handlePlayerPick(num - 1, Math.min(44, cell * 0.36));
          }
        });

        this.time.delayedCall(500, () => this.playWave());
      }

      private drawNode(g: Phaser.GameObjects.Graphics, radius: number, fill: number, stroke: number) {
        g.clear();
        g.fillStyle(fill, 1);
        g.fillCircle(0, 0, radius);
        g.lineStyle(2.5, stroke, 1);
        g.strokeCircle(0, 0, radius);
      }

      private flashNode(index: number, color: number, stroke: number, durationMs = 280) {
        const g = this.nodeBgs[index];
        const container = this.nodes[index];
        if (!g || !container) return;
        const radius = Math.min(44, (Math.min(this.scale.width, this.scale.height) - 48) / 3 * 0.36);

        this.drawNode(g, radius, color, stroke);
        this.tweens.add({
          targets: container,
          scale: 1.09,
          duration: 110,
          yoyo: true,
          ease: 'Cubic.easeOut',
        });

        this.time.delayedCall(durationMs, () => {
          if (!destroyed) {
            this.drawNode(g, radius, 0x0f172e, 0x334155);
          }
        });
      }

      private playWave() {
        if (destroyed) return;
        this.acceptingInput = false;
        this.playerStep = 0;
        this.waveHadMiss = false;
        const seq = waveSequences[this.waveIdx];
        const stepDelay = Math.max(300, 560 - this.waveIdx * 32);

        setHud({
          wave: this.waveIdx + 1,
          maxWaves: MAX_WAVES,
          status: `Wave ${this.waveIdx + 1} · Memorize ${seq.length} nodes`,
          hits: this.hits,
          misses: this.misses,
        });

        seq.forEach((nodeIdx, step) => {
          this.time.delayedCall(step * stepDelay, () => {
            if (destroyed) return;
            arenaAudio.playNode(nodeIdx);
            this.flashNode(nodeIdx, 0x2563eb, 0x38bdf8, stepDelay * 0.65);
          });
        });

        this.time.delayedCall(seq.length * stepDelay + 180, () => {
          if (destroyed) return;
          this.acceptingInput = true;
          setHud((prev) => ({
            ...prev,
            status: `Your turn · Repeat ${seq.length} nodes`,
          }));
        });
      }

      private handlePlayerPick(index: number, _radius: number) {
        if (!this.acceptingInput || destroyed) return;
        const seq = waveSequences[this.waveIdx];
        const expected = seq[this.playerStep];

        if (index === expected) {
          this.hits++;
          arenaAudio.playNode(index);
          this.flashNode(index, 0x7c3aed, 0xa78bfa, 220);
          this.playerStep++;

          if (this.playerStep >= seq.length) {
            this.acceptingInput = false;
            if (!this.waveHadMiss) {
              this.perfectWaves++;
            }
            if (this.waveIdx + 1 >= MAX_WAVES) {
              arenaAudio.playVictory();
              const duration = Math.max(2500, Date.now() - startedAt);
              onFinishRef.current(
                {
                  waveReached: MAX_WAVES,
                  perfectWaves: this.perfectWaves,
                  hits: this.hits,
                  misses: this.misses,
                },
                duration,
              );
            } else {
              this.waveIdx++;
              setHud({
                wave: this.waveIdx + 1,
                maxWaves: MAX_WAVES,
                status: 'Wave cleared! Advancing...',
                hits: this.hits,
                misses: this.misses,
              });
              this.time.delayedCall(650, () => this.playWave());
            }
          } else {
            setHud({
              wave: this.waveIdx + 1,
              maxWaves: MAX_WAVES,
              status: `Step ${this.playerStep}/${seq.length}`,
              hits: this.hits,
              misses: this.misses,
            });
          }
        } else {
          this.misses++;
          this.waveHadMiss = true;
          this.acceptingInput = false;
          arenaAudio.playError();
          this.flashNode(index, 0x991b1b, 0xef4444, 340);

          if (this.misses >= 3) {
            const duration = Math.max(2500, Date.now() - startedAt);
            this.time.delayedCall(450, () => {
              onFinishRef.current(
                {
                  waveReached: this.waveIdx + 1,
                  perfectWaves: this.perfectWaves,
                  hits: this.hits,
                  misses: this.misses,
                },
                duration,
              );
            });
          } else {
            setHud({
              wave: this.waveIdx + 1,
              maxWaves: MAX_WAVES,
              status: `Mismatch (${3 - this.misses} lives left) · Replaying wave...`,
              hits: this.hits,
              misses: this.misses,
            });
            this.time.delayedCall(800, () => this.playWave());
          }
        }
      }
    }

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      width: 460,
      height: 460,
      backgroundColor: '#060B18',
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [ArenaSequenceScene],
    });
    phaserRef.current = game;

    return () => {
      destroyed = true;
      phaserRef.current?.destroy(true);
      phaserRef.current = null;
    };
  }, [phase, seed]);

  if (phase === 'TITLE_MENU') {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-[#0F172E] p-8 text-center space-y-6">
        <h2 className="font-display text-2xl font-bold text-white">
          Daily Challenge · Phaser Neural Gauntlet
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Built on Phaser.js with today’s deterministic global seed. Track illuminated neural nodes
          across 8 escalating speed waves. Target benchmark: {targetScore.toLocaleString()} pts.
        </p>
        <button
          type="button"
          onClick={() => setPhase('PLAYING')}
          className="rounded-lg bg-[#7C3AED] px-6 py-3 text-sm font-semibold text-white hover:bg-[#6D28D9] transition-colors"
        >
          Launch Phaser Gauntlet
        </button>
        <p className="text-xs text-slate-400">Click or tap nodes · Or press keys 1–9</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0F172E] px-4 py-3">
        <div className="flex items-center gap-5 text-sm">
          <div>
            <span className="text-xs text-slate-400 mr-1.5">Wave</span>
            <span className="font-mono font-semibold text-white tabular-nums">
              {hud.wave}/{hud.maxWaves}
            </span>
          </div>
          <div>
            <span className="text-xs text-slate-400 mr-1.5">Hits</span>
            <span className="font-mono font-semibold text-[#38BDF8] tabular-nums">{hud.hits}</span>
          </div>
          <div>
            <span className="text-xs text-slate-400 mr-1.5">Lives</span>
            <span className="font-mono font-semibold text-amber-400 tabular-nums">
              {Math.max(0, 3 - hud.misses)}/3
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMuted(arenaAudio.toggleMute())}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-[#0A1124] text-slate-300 hover:text-white"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>

      <p className="text-center text-xs font-medium text-[#A78BFA]">{hud.status}</p>

      {/* Isolated Phaser Mount */}
      <div
        ref={containerRef}
        className="mx-auto aspect-square max-w-[460px] w-full overflow-hidden rounded-2xl border border-slate-800 bg-[#060B18]"
      />
    </div>
  );
}
