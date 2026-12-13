import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { TrackScene, type TrackSnapshot } from '../game/TrackScene';

interface GameCanvasProps {
  snapshot: TrackSnapshot;
  className?: string;
}

export function GameCanvas({ snapshot, className }: GameCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<TrackScene | null>(null);

  useEffect(() => {
    if (!hostRef.current) return;
    const scene = new TrackScene();
    sceneRef.current = scene;
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      width: 1000,
      height: 320,
      parent: hostRef.current,
      transparent: true,
      scene: [scene],
      scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
      render: { antialias: true, pixelArt: false, roundPixels: true },
      banner: false,
    });
    return () => {
      sceneRef.current = null;
      game.destroy(true);
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setSnapshot(snapshot);
  }, [snapshot]);

  return <div ref={hostRef} className={className ?? 'game-canvas'} aria-label="Live racing track" />;
}
