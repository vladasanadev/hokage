export {};

type Landmark = { x: number; y: number; z?: number };

interface HandsResult {
  multiHandLandmarks?: Landmark[][];
  multiHandedness?: { label: string }[];
}

declare global {
  class Hands {
    constructor(config: { locateFile: (file: string) => string });
    setOptions(options: Record<string, unknown>): void;
    onResults(callback: (results: HandsResult) => void): void;
    send(input: { image: HTMLVideoElement }): Promise<void>;
    close(): void;
  }

  class Camera {
    constructor(
      video: HTMLVideoElement,
      config: {
        onFrame: () => Promise<void>;
        width: number;
        height: number;
      }
    );
    start(): void;
    stop(): void;
  }

  function drawConnectors(
    ctx: CanvasRenderingContext2D,
    landmarks: Landmark[],
    connections: unknown,
    style: { color?: string; lineWidth?: number }
  ): void;

  function drawLandmarks(
    ctx: CanvasRenderingContext2D,
    landmarks: Landmark[],
    style: { color?: string; lineWidth?: number; radius?: number }
  ): void;

  const HAND_CONNECTIONS: unknown;
}
