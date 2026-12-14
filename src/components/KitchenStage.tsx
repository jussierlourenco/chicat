'use client';

import { useEffect, useRef, useState } from 'react';
import type * as Phaser from 'phaser';
import type { M09Scene } from '@/game/M09Scene';

interface KitchenStageProps {
  packVersion: string;
  reducedMotion: boolean;
  paused: boolean;
  stepIndex: number;
  happySignal: number;
  onHotspotTap: (target: 'kitten' | 'water-bowl' | 'table') => void;
}

export function KitchenStage({
  packVersion,
  reducedMotion,
  paused,
  stepIndex,
  happySignal,
  onHotspotTap,
}: KitchenStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<M09Scene | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const bridgeRef = useRef({ packVersion, reducedMotion, stepIndex, onHotspotTap });
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    bridgeRef.current = { packVersion, reducedMotion, stepIndex, onHotspotTap };
    sceneRef.current?.setReducedMotion(reducedMotion);
    sceneRef.current?.syncStepVisual(stepIndex);
  }, [packVersion, reducedMotion, stepIndex, onHotspotTap]);

  useEffect(() => {
    if (happySignal > 0) {
      sceneRef.current?.playHappy();
    }
  }, [happySignal]);

  useEffect(() => {
    const game = gameRef.current;
    if (!game) return;
    if (paused) {
      game.loop.sleep();
    } else {
      game.loop.wake();
    }
  }, [paused]);

  useEffect(() => {
    let mounted = true;
    let visibilityHandler: (() => void) | null = null;
    let contextLostHandler: ((e: Event) => void) | null = null;

    async function bootPhaser() {
      const container = containerRef.current;
      if (!container) return;
      const [PhaserLib, { M09Scene: M09SceneClass }] = await Promise.all([
        import('phaser'),
        import('@/game/M09Scene'),
      ]);
      if (!mounted || !containerRef.current) return;

      const scene = new M09SceneClass({
        packVersion: bridgeRef.current.packVersion,
        reducedMotion: bridgeRef.current.reducedMotion,
        stepIndex: bridgeRef.current.stepIndex,
        onHotspotTap: (target) => bridgeRef.current.onHotspotTap(target),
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

      if (game.canvas) {
        contextLostHandler = (e: Event) => {
          e.preventDefault();
          if (mounted) setContextLost(true);
        };
        game.canvas.addEventListener('webglcontextlost', contextLostHandler);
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

    bootPhaser();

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
    <div className="relative w-full aspect-[4/3] max-h-[520px] rounded-2xl border-2 border-[#895447]/30 bg-[#FFF8EE] overflow-hidden shadow-sm">
      <div
        ref={containerRef}
        data-testid="m09-phaser-stage"
        className="w-full h-full"
        aria-label="Cozinha da missão M09 — Water for the kitten"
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
            Recarregar cozinha
          </button>
        </div>
      )}
    </div>
  );
}
