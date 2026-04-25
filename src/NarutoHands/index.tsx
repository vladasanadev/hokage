import { useEffect, useRef } from 'react';

function checkOpen(pts: { x: number; y: number }[]): boolean {
  let count = 0;
  const wrist = pts[0];
  const tips = [8, 12, 16, 20];
  const pips = [6, 10, 14, 18];
  for (let i = 0; i < tips.length; i++) {
    const tip = pts[tips[i]];
    const pip = pts[pips[i]];
    if (
      Math.hypot(tip.x - wrist.x, tip.y - wrist.y) >
      Math.hypot(pip.x - wrist.x, pip.y - wrist.y)
    ) {
      count++;
    }
  }
  return count >= 3;
}

export function NarutoHands() {
  const vRef = useRef<HTMLVideoElement>(null);
  const cRef = useRef<HTMLCanvasElement>(null);
  const nRef = useRef<HTMLVideoElement>(null);
  const sRef = useRef<HTMLVideoElement>(null);
  const pwrRef = useRef<[number, number]>([0, 0]);
  const wasOpenRef = useRef<[boolean, boolean]>([false, false]);

  useEffect(() => {
    const vElement = vRef.current;
    const cElement = cRef.current;
    const n = nRef.current;
    const s = sRef.current;
    if (!vElement || !cElement || !n || !s) return;

    const maybeCtx = cElement.getContext('2d');
    if (!maybeCtx) return;
    const ctx = maybeCtx;

    const video = vElement;
    const canvas = cElement;
    const narutoVid = n;
    const sasukeVid = s;

    const pwr = pwrRef.current;
    const wasOpen = wasOpenRef.current;

    function onResults(res: {
      multiHandLandmarks?: { x: number; y: number }[][];
      multiHandedness?: { label: string }[];
    }) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let fL = false;
      let fR = false;

      narutoVid.style.display = 'none';
      sasukeVid.style.display = 'none';

      if (res.multiHandLandmarks && res.multiHandedness) {
        res.multiHandLandmarks.forEach((pts, i) => {
          const label = res.multiHandedness![i].label;
          const isR = label === 'Right';
          const idx = isR ? 1 : 0;

          ctx.save();
          ctx.shadowBlur = 10;
          ctx.shadowColor = '#00fbff';
          drawConnectors(ctx, pts, HAND_CONNECTIONS, {
            color: '#00d4ff',
            lineWidth: 3,
          });
          drawLandmarks(ctx, pts, {
            color: '#ffffff',
            lineWidth: 1,
            radius: 2,
          });
          ctx.restore();

          const open = checkOpen(pts);
          pwr[idx] += open ? 0.05 : -0.15;
          pwr[idx] = Math.max(0, Math.min(1, pwr[idx]));

          if (open && !wasOpen[idx]) {
            const vid = isR ? sasukeVid : narutoVid;
            vid.currentTime = 0;
            void vid.play();
          }
          wasOpen[idx] = open;

          const wrist = pts[0];
          const knk = pts[9];

          if (pwr[idx] > 0.01) {
            if (isR) {
              fR = true;
              const tx = (wrist.x + knk.x) / 2;
              const ty = (wrist.y + knk.y) / 2;
              sasukeVid.style.left = `${(1 - tx) * window.innerWidth}px`;
              sasukeVid.style.top = `${ty * window.innerHeight}px`;
              sasukeVid.style.display = 'block';
              sasukeVid.style.opacity = String(pwr[idx]);
            } else {
              fL = true;
              const dx = knk.x - wrist.x;
              const dy = knk.y - wrist.y;
              const tx = knk.x + dx * 0.8;
              const ty = knk.y + dy * 0.8;
              narutoVid.style.left = `${(1 - tx) * window.innerWidth}px`;
              narutoVid.style.top = `${ty * window.innerHeight - 120}px`;
              narutoVid.style.display = 'block';
              narutoVid.style.opacity = String(pwr[idx]);
            }
          }
        });
      }

      if (!fL) {
        pwr[0] = Math.max(0, pwr[0] - 0.15);
        if (pwr[0] > 0.01) {
          narutoVid.style.display = 'block';
          narutoVid.style.opacity = String(pwr[0]);
        }
        wasOpen[0] = false;
      }
      if (!fR) {
        pwr[1] = Math.max(0, pwr[1] - 0.15);
        if (pwr[1] > 0.01) {
          sasukeVid.style.display = 'block';
          sasukeVid.style.opacity = String(pwr[1]);
        }
        wasOpen[1] = false;
      }
      ctx.restore();
    }

    const h = new Hands({
      locateFile: (f) =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}`,
    });

    h.setOptions({
      maxNumHands: 2,
      modelComplexity: 1,
      minDetectionConfidence: 0.65,
      minTrackingConfidence: 0.65,
    });

    h.onResults(onResults);

    const cam = new Camera(video, {
      onFrame: async () => {
        await h.send({ image: video });
      },
      width: 1280,
      height: 720,
    });
    cam.start();

    return () => {
      cam.stop();
      void h.close();
    };
  }, []);

  return (
    <>
      <video
        ref={vRef}
        className="naruto-hands__video"
        autoPlay
        playsInline
      />
      <canvas ref={cRef} className="naruto-hands__canvas" />
      <div className="naruto-hands__darkness" aria-hidden />
      <video
        ref={nRef}
        className="naruto-hands__fx naruto-hands__fx--naruto"
        src="/assets/naruto.mp4"
        muted
        autoPlay
        loop
        playsInline
      />
      <video
        ref={sRef}
        className="naruto-hands__fx naruto-hands__fx--sasuke"
        src="/assets/sasuke.mp4"
        muted
        autoPlay
        loop
        playsInline
      />
    </>
  );
}
