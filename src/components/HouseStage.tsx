'use client';

import { useEffect, useRef, useState } from 'react';
import type * as Phaser from 'phaser';
import type { HouseScene, HouseSceneKey } from '@/game/HouseScene';

interface HouseStageProps {
  packVersion: string;
  sceneId: HouseSceneKey;
  avatarId?: string;
  bannerText: string;
  reducedMotion: boolean;
  paused: boolean;
  happySignal: number;
  onHotspotTap: (target: 'kitten' | 'water-bowl' | 'table' | 'window') => void;
}

export function HouseStage({
  packVersion,
  sceneId,
  avatarId,
  bannerText,
  reducedMotion,
  paused,
  happySignal,
  onHotspotTap,
}: HouseStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<HouseScene | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const bridgeRef = useRef({ packVersion, sceneId, avatarId, bannerText, reducedMotion, onHotspotTap });
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    bridgeRef.current = { packVersion, sceneId, avatarId, bannerText, reducedMotion, onHotspotTap };
  }, [packVersion, sceneId, avatarId, bannerText, reducedMotion, onHotspotTap]);

  useEffect(() => {
    sceneRef.current?.syncView(sceneId, bannerText, reducedMotion);
  }, [sceneId, bannerText, reducedMotion]);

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
      const [PhaserLib, { HouseScene: HouseSceneClass }] = await Promise.all([
        import('phaser'),
        import('@/game/HouseScene'),
      ]);
      if (!mounted || !containerRef.current) return;

      const scene = new HouseSceneClass({
        packVersion: bridgeRef.current.packVersion,
        sceneId: bridgeRef.current.sceneId,
        avatarId: bridgeRef.current.avatarId,
        bannerText: bridgeRef.current.bannerText,
        reducedMotion: bridgeRef.current.reducedMotion,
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
    <div className="relative w-full aspect-[4/3] max-h-[600px] rounded-3xl border-4 border-[#4A3728]/20 bg-[#FFF8EE] overflow-hidden shadow-md">
      <div
        ref={containerRef}
        data-testid="m09-phaser-stage"
        className="w-full h-full"
        aria-label={`Cena ${sceneId} da aventura da gatinha`}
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
