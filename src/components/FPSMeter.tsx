import React, { useState, useEffect } from 'react';


export function FPSMeter() {
  const [metrics, setMetrics] = useState({
    fps: 0,
    renderTime: 0,
    logicTime: 0,
    reactRenders: 0,
    activeBlobs: 0,
    dyingTiles: 0,
    jumpAnims: 0
  });

  useEffect(() => {
    let frameCount = 0;
    let lastTime = performance.now();
    let animationFrameId: number;

    const tick = () => {
      const now = performance.now();
      frameCount++;
      
      const frameTime = now - lastTime;

      // Frame Drop Detection (If a single frame takes longer than 33ms i.e. < 30 FPS)
      // We don't check frameTime on the 1-second boundary tick to avoid false positives
      if (frameCount > 1 && frameTime > 33) {
         
      }
      
      if (now - lastTime >= 1000) {
        setMetrics({
          fps: frameCount,
          renderTime: 0,
          logicTime: 0,
          reactRenders: 0,
          activeBlobs: 0,
          dyingTiles: 0,
          jumpAnims: 0
        });
        
        frameCount = 0;
         // Reset counter every second
        lastTime = now;
      } else {
        // We only update lastTime if we haven't crossed the 1 second boundary
        // Because on the boundary, we want to measure the full second.
        // Wait, no. We need to update lastTime EVERY frame to measure frameTime properly.
        // Let's separate "fpsLastTime" from "frameLastTime"
      }
    };

    // Corrected timer logic
    let fpsLastTime = performance.now();
    let frameLastTime = performance.now();

    const correctTick = () => {
      const now = performance.now();
      frameCount++;
      
      const frameTime = now - frameLastTime;
      frameLastTime = now;

      if (frameTime > 33) {
         
      }
      
      if (now - fpsLastTime >= 1000) {
        setMetrics({
          fps: frameCount,
          renderTime: 0,
          logicTime: 0,
          reactRenders: 0,
          activeBlobs: 0,
          dyingTiles: 0,
          jumpAnims: 0
        });
        
        frameCount = 0;
         
        fpsLastTime = now;
      }
      animationFrameId = requestAnimationFrame(correctTick);
    }

    animationFrameId = requestAnimationFrame(correctTick);

    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  return (
    <div className="fixed top-2 right-2 bg-black/80 text-green-400 font-mono text-[10px] p-2 rounded z-50 pointer-events-none flex flex-col gap-1 w-36 shadow-lg backdrop-blur-sm border border-slate-700">
      <div className="flex justify-between font-bold border-b border-slate-700 pb-1 mb-1">
        <span>FPS</span>
        <span className={metrics.fps < 30 ? 'text-red-400' : metrics.fps < 50 ? 'text-yellow-400' : 'text-green-400'}>
          {metrics.fps}
        </span>
      </div>
      <div className="flex justify-between">
        <span className="text-slate-400">Render</span>
        <span className={metrics.renderTime > 10 ? 'text-red-400' : 'text-green-400'}>{metrics.renderTime.toFixed(1)}ms</span>
      </div>
      <div className="flex justify-between">
        <span className="text-slate-400">Logic</span>
        <span className={metrics.logicTime > 5 ? 'text-red-400' : 'text-green-400'}>{metrics.logicTime.toFixed(1)}ms</span>
      </div>
      <div className="flex justify-between">
        <span className="text-slate-400">Renders/s</span>
        <span className={metrics.reactRenders > 10 ? 'text-yellow-400' : 'text-green-400'}>{metrics.reactRenders}</span>
      </div>
      <div className="flex justify-between">
        <span className="text-slate-400">Active</span>
        <span>{metrics.activeBlobs} ants</span>
      </div>
    </div>
  );
}