'use client';

import { useEffect, useRef, useState } from 'react';
import type Phaser from 'phaser';
import type { PocScene } from '@/game/PocScene';

interface PhaserStageProps {
  reducedMotion: boolean;
  reactionSignal: number;
  onSceneReady: (fpsEstimate: number) => void;
  onHotspotTap: (target: 'kitten' | 'water-bowl', latencyMs: number) => void;
}

export function PhaserStage({
  reducedMotion,
  reactionSignal,
  onSceneReady,
  onHotspotTap,
}: PhaserStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<PocScene | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const callbacksRef = useRef({ onSceneReady, onHotspotTap, reducedMotion });
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    callbacksRef.current = { onSceneReady, onHotspotTap, reducedMotion };
    sceneRef.current?.setReducedMotion(reducedMotion);
  }, [onSceneReady, onHotspotTap, reducedMotion]);

  useEffect(() => {
    if (reactionSignal > 0) {
      sceneRef.current?.triggerHappyReaction();
    }
  }, [reactionSignal]);

  useEffect(() => {
    let mounted = true;
    let visibilityHandler: (() => void) | null = null;
    let contextLostHandler: ((e: Event) => void) | null = null;

    async function initPhaser() {
      const container = containerRef.current;
      if (!container) return;

      const [PhaserLib, { PocScene: PocSceneClass }] = await Promise.all([
        import('phaser'),
        import('@/game/PocScene'),
      ]);

      if (!mounted || !containerRef.current) return;

      const scene = new PocSceneClass({
        reducedMotion: callbacksRef.current.reducedMotion,
        onSceneReady: (fps) => callbacksRef.current.onSceneReady(fps),
        onHotspotTap: (target, ms) => callbacksRef.current.onHotspotTap(target, ms),
      });
      sceneRef.current = scene;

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

      const canvas = game.canvas;
      if (canvas) {
        contextLostHandler = (e: Event) => {
          e.preventDefault();
          if (mounted) setContextLost(true);
        };
        canvas.addEventListener('webglcontextlost', contextLostHandler);
      }

      visibilityHandler = () => {
        if (!gameRef.current) return;
        if (document.hidden) {
          gameRef.current.loop.sleep();
        } else {
          gameRef.current.loop.wake();
        }
      };
      document.addEventListener('visibilitychange', visibilityHandler);
    }

    initPhaser();

    return () => {
      mounted = false;
      if (visibilityHandler) {
        document.removeEventListener('visibilitychange', visibilityHandler);
      }
      if (gameRef.current?.canvas && contextLostHandler) {
        gameRef.current.canvas.removeEventListener('webglcontextlost', contextLostHandler);
      }
      sceneRef.current = null;
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return (
    <div className="relative w-full aspect-[4/3] max-h-[540px] rounded-2xl border-2 border-[#895447]/30 bg-[#FFF8EE] overflow-hidden shadow-sm">
      <div
        ref={containerRef}
        data-testid="phaser-stage"
        className="w-full h-full"
        aria-label="Cenário interativo da gatinha"
      />
      {contextLost && (
        <div
          role="alert"
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#FFF8EE]/95 p-4 text-center text-[#3C3433]"
        >
          <p className="font-semibold">Contexto gráfico interrompido.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[48px] min-w-[48px] rounded-xl bg-[#895447] px-5 py-3 text-white font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
          >
            Recarregar cena com segurança
          </button>
        </div>
      )}
    </div>
  );
}
