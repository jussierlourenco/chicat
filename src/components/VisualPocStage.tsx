'use client';

import { useEffect, useRef, useState } from 'react';
import type * as Phaser from 'phaser';
import type { VisualPocTelemetry } from '@/game/VisualPocScene';

interface VisualPocStageProps {
  avatarId: string;
  reducedMotion: boolean;
  onWordTrigger: (wordEn: string, sfx: 'meow' | 'pop' | 'drink' | 'happy', actionPt: string) => void;
  onTelemetry: (data: VisualPocTelemetry) => void;
}

export function VisualPocStage({
  avatarId,
  reducedMotion,
  onWordTrigger,
  onTelemetry,
}: VisualPocStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const bridgeRef = useRef({ avatarId, reducedMotion, onWordTrigger, onTelemetry });
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    bridgeRef.current = { avatarId, reducedMotion, onWordTrigger, onTelemetry };
  }, [avatarId, reducedMotion, onWordTrigger, onTelemetry]);

  useEffect(() => {
    let mounted = true;
    let visibilityHandler: (() => void) | null = null;
    let contextLostHandler: ((e: Event) => void) | null = null;

    async function boot() {
      const container = containerRef.current;
      if (!container) return;
      const [PhaserLib, { VisualPocScene }] = await Promise.all([
        import('phaser'),
        import('@/game/VisualPocScene'),
      ]);
      if (!mounted || !containerRef.current) return;

      const scene = new VisualPocScene({
        avatarId: bridgeRef.current.avatarId,
        reducedMotion: bridgeRef.current.reducedMotion,
        onWordTrigger: (w, sfx, pt) => bridgeRef.current.onWordTrigger(w, sfx, pt),
        onTelemetry: (t) => bridgeRef.current.onTelemetry(t),
      });

      const game = new PhaserLib.Game({
        type: PhaserLib.AUTO,
        parent: containerRef.current,
        width: 1024,
        height: 768,
        backgroundColor: '#FFF8EE',
        scale: {
          mode: PhaserLib.Scale.FIT,
          autoCenter: PhaserLib.Scale.CENTER_BOTH,
        },
        input: {
          activePointers: 1,
        },
        scene: [scene],
      });
      gameRef.current = game;

      if (game.canvas) {
        contextLostHandler = (e: Event) => {
          e.preventDefault();
          if (mounted) setContextLost(true);
        };
        game.canvas.addEventListener('webglcontextlost', contextLostHandler);
      }

      visibilityHandler = () => {
        if (!gameRef.current) return;
        if (document.hidden) gameRef.current.loop.sleep();
        else gameRef.current.loop.wake();
      };
      document.addEventListener('visibilitychange', visibilityHandler);
    }

    boot();

    return () => {
      mounted = false;
      if (visibilityHandler) document.removeEventListener('visibilitychange', visibilityHandler);
      if (gameRef.current?.canvas && contextLostHandler) {
        gameRef.current.canvas.removeEventListener('webglcontextlost', contextLostHandler);
      }
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return (
    <div className="relative w-full aspect-[4/3] max-h-[680px] rounded-3xl border-4 border-[#4A3728]/20 bg-[#FFF8EE] overflow-hidden shadow-md">
      <div
        ref={containerRef}
        data-testid="w01a-phaser-stage"
        className="w-full h-full"
        aria-label="Quarto interativo W01-A"
      />
      {contextLost && (
        <div
          role="alert"
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#FFF8EE]/95 p-4 text-center"
        >
          <p className="font-bold">A cena precisou descansar um momento.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[48px] rounded-xl bg-[#895447] px-5 py-3 text-white font-bold"
          >
            Recarregar cena
          </button>
        </div>
      )}
    </div>
  );
}
