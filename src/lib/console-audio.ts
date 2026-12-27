export const SESSION_MUSIC_URL = "/audio/console-theme.wav";
export const SESSION_MUSIC_VOLUME = 0.25;

type AudioContextConstructor = typeof AudioContext;

function getAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as Window & { webkitAudioContext?: AudioContextConstructor };
  return window.AudioContext ?? win.webkitAudioContext ?? null;
}

export interface SessionMusicOptions {
  url?: string;
  volume?: number;
  createContext?: () => AudioContext | null;
  fetchImpl?: typeof fetch;
}

export class SessionMusicOwner {
  private readonly url: string;
  private readonly volume: number;
  private readonly createContext: () => AudioContext | null;
  private readonly fetchImpl: typeof fetch;

  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private source: AudioBufferSourceNode | null = null;
  private buffer: AudioBuffer | null = null;
  private bufferPromise: Promise<AudioBuffer | null> | null = null;
  private disposed = false;
  private startingSource = false;

  constructor(options: SessionMusicOptions = {}) {
    this.url = options.url ?? SESSION_MUSIC_URL;
    this.volume = options.volume ?? SESSION_MUSIC_VOLUME;
    this.createContext =
      options.createContext ??
      (() => {
        const Ctor = getAudioContextConstructor();
        return Ctor ? new Ctor() : null;
      });
    this.fetchImpl = options.fetchImpl ?? ((...args) => fetch(...args));
  }

  private ensureContext(): AudioContext | null {
    if (this.disposed) return null;
    if (this.ctx) return this.ctx;
    const ctx = this.createContext();
    if (!ctx) return null;
    const gain = ctx.createGain();
    gain.gain.value = this.volume;
    gain.connect(ctx.destination);
    ctx.onstatechange = () => {
      if (!this.disposed && ctx.state === "running" && this.buffer && !this.source) {
        this.startLoopIfReady();
      }
    };
    this.ctx = ctx;
    this.gainNode = gain;
    return ctx;
  }

  private loadBuffer(ctx: AudioContext): Promise<AudioBuffer | null> {
    if (this.buffer) return Promise.resolve(this.buffer);
    if (this.bufferPromise) return this.bufferPromise;

    this.bufferPromise = this.fetchImpl(this.url)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to fetch audio: ${res.status}`);
        return res.arrayBuffer();
      })
      .then((bytes) => ctx.decodeAudioData(bytes))
      .then((decoded) => {
        if (this.disposed) return null;
        this.buffer = decoded;
        return decoded;
      })
      .catch(() => {
        this.bufferPromise = null;
        return null;
      });

    return this.bufferPromise;
  }

  private startLoopIfReady(): void {
    if (this.disposed || this.source || this.startingSource) return;
    if (!this.ctx || !this.gainNode || !this.buffer) return;
    if (this.ctx.state !== "running") return;

    this.startingSource = true;
    try {
      const source = this.ctx.createBufferSource();
      source.buffer = this.buffer;
      source.loop = true;
      source.connect(this.gainNode);
      source.start(0);
      this.source = source;
    } finally {
      this.startingSource = false;
    }
  }

  start(): void {
    if (this.disposed) return;
    // Never restart or overlap if the continuous loop is already active.
    if (this.source && this.ctx?.state === "running") return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const loading = this.loadBuffer(ctx);
    if (ctx.state === "suspended") {
      void ctx
        .resume()
        .then(() => loading)
        .then(() => {
          this.startLoopIfReady();
        })
        .catch(() => {});
    } else {
      void loading.then(() => {
        this.startLoopIfReady();
      });
    }
  }

  unlock(): void {
    if (this.disposed) return;
    if (this.source && this.ctx?.state === "running") return;
    this.start();
  }

  get isPlaying(): boolean {
    return !this.disposed && this.source !== null && this.ctx?.state === "running";
  }

  dispose(): void {
    this.disposed = true;
    if (this.source) {
      try {
        this.source.stop();
      } catch {
        // Ignore if already stopped.
      }
      this.source.disconnect();
      this.source = null;
    }
    if (this.gainNode) {
      this.gainNode.disconnect();
      this.gainNode = null;
    }
    if (this.ctx) {
      this.ctx.onstatechange = null;
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.buffer = null;
    this.bufferPromise = null;
  }
}

let sharedOwner: SessionMusicOwner | null = null;

export function getSessionMusic(): SessionMusicOwner {
  if (!sharedOwner) {
    sharedOwner = new SessionMusicOwner();
  }
  return sharedOwner;
}

export function resetSessionMusic(): void {
  if (sharedOwner) {
    sharedOwner.dispose();
    sharedOwner = null;
  }
}
