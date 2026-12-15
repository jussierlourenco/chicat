'use client';

import { useEffect, useRef, useState } from 'react';
import type * as Phaser from 'phaser';
import type { DecorScene } from '@/game/DecorScene';

interface DecorStageProps {
  equippedIds: string[];
  avatarId: string;
  reducedMotion: boolean;
  onSpeakWord?: (word: string, kind: 'prop' | 'kitten' | 'girl') => void;
}

export function DecorStage({
  equippedIds,
  avatarId,
  reducedMotion,
  onSpeakWord,
}: DecorStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<DecorScene | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const bridgeRef = useRef({ equippedIds, avatarId, reducedMotion, onSpeakWord });
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    bridgeRef.current = { equippedIds, avatarId, reducedMotion, onSpeakWord };
    sceneRef.current?.syncEquipped(equippedIds, avatarId, reducedMotion);
  }, [equippedIds, avatarId, reducedMotion, onSpeakWord]);

  useEffect(() => {
    let mounted = true;
    let contextLostHandler: ((e: Event) => void) | null = null;

    async function bootPhaser() {
      const container = containerRef.current;
      if (!container) return;
      const [PhaserLib, { DecorScene: DecorSceneClass }] = await Promise.all([
        import('phaser'),
        import('@/game/DecorScene'),
      ]);
      if (!mounted || !containerRef.current) return;

      const scene = new DecorSceneClass({
        equippedIds: bridgeRef.current.equippedIds,
        avatarId: bridgeRef.current.avatarId,
        reducedMotion: bridgeRef.current.reducedMotion,
        onSpeakWord: (word, kind) => bridgeRef.current.onSpeakWord?.(word, kind),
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
    }

    bootPhaser();

    return () => {
      mounted = false;
      const game = gameRef.current;
      if (game?.canvas && contextLostHandler) {
        game.canvas.removeEventListener('webglcontextlost', contextLostHandler);
      }
      if (game) {
        game.destroy(true);
        gameRef.current = null;
      }
      sceneRef.current = null;
    };
  }, []);

  if (contextLost) {
    return (
      <div className="rounded-2xl bg-[#FFF8EE] p-6 text-center border border-[#895447]/30">
        <p className="font-bold text-base">Cantinho pausado pelo navegador.</p>
        <p className="text-sm text-[#3C3433]/80 mt-1">Recarregue a página para continuar decorando.</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      data-testid="decor-stage-canvas-wrap"
      className="w-full aspect-[4/3] max-h-[520px] rounded-2xl overflow-hidden border-2 border-[#895447]/25 bg-[#FFF8EE]"
    />
  );
}
