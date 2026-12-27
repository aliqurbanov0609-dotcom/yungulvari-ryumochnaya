import { describe, expect, it, vi } from "vitest";
import { SESSION_MUSIC_VOLUME, SessionMusicOwner } from "@/lib/console-audio";

function createFakeAudioContext(initialState: AudioContextState = "running") {
  const startSpy = vi.fn();
  const stopSpy = vi.fn();
  const sourceConnectSpy = vi.fn();
  const sourceDisconnectSpy = vi.fn();
  const gainConnectSpy = vi.fn();
  const gainDisconnectSpy = vi.fn();
  const createdSources: Array<{
    buffer: AudioBuffer | null;
    loop: boolean;
    connect: typeof sourceConnectSpy;
    disconnect: typeof sourceDisconnectSpy;
    start: typeof startSpy;
    stop: typeof stopSpy;
  }> = [];

  const gainNode = {
    gain: { value: 1 },
    connect: gainConnectSpy,
    disconnect: gainDisconnectSpy,
  };

  const ctx = {
    state: initialState,
    destination: {} as AudioDestinationNode,
    onstatechange: null as (() => void) | null,
    createGain: vi.fn(() => gainNode),
    createBufferSource: vi.fn(() => {
      const source = {
        buffer: null as AudioBuffer | null,
        loop: false,
        connect: sourceConnectSpy,
        disconnect: sourceDisconnectSpy,
        start: startSpy,
        stop: stopSpy,
      };
      createdSources.push(source);
      return source;
    }),
    decodeAudioData: vi.fn(async () => ({ duration: 6.5165 }) as AudioBuffer),
    resume: vi.fn(async () => {
      ctx.state = "running";
      ctx.onstatechange?.();
    }),
    close: vi.fn(async () => {
      ctx.state = "closed";
    }),
  };

  return {
    ctx: ctx as unknown as AudioContext,
    rawCtx: ctx,
    gainNode,
    createdSources,
    startSpy,
    stopSpy,
  };
}

function createFakeFetch() {
  return vi.fn(async () => ({
    ok: true,
    status: 200,
    arrayBuffer: async () => new ArrayBuffer(16),
  })) as unknown as typeof fetch;
}

describe("SessionMusicOwner", () => {
  it("loops continuously at 25% volume without restarting or overlapping", async () => {
    const fake = createFakeAudioContext("running");
    const fetchMock = createFakeFetch();
    const owner = new SessionMusicOwner({
      createContext: () => fake.ctx,
      fetchImpl: fetchMock,
    });

    owner.start();
    await new Promise((r) => setTimeout(r, 0));

    expect(fake.gainNode.gain.value).toBe(SESSION_MUSIC_VOLUME);
    expect(fake.gainNode.gain.value).toBe(0.25);
    expect(fake.createdSources).toHaveLength(1);
    expect(fake.createdSources[0]?.loop).toBe(true);
    expect(fake.startSpy).toHaveBeenCalledTimes(1);
    expect(owner.isPlaying).toBe(true);

    // Simulates repeated screen transitions and B reset unlocks
    owner.start();
    owner.unlock();
    owner.unlock();
    await new Promise((r) => setTimeout(r, 0));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fake.createdSources).toHaveLength(1);
    expect(fake.startSpy).toHaveBeenCalledTimes(1);
    expect(fake.stopSpy).not.toHaveBeenCalled();

    owner.dispose();
  });

  it("resumes suspended context on first gesture unlock and starts once", async () => {
    const fake = createFakeAudioContext("suspended");
    const fetchMock = createFakeFetch();
    const owner = new SessionMusicOwner({
      createContext: () => fake.ctx,
      fetchImpl: fetchMock,
    });

    // Simulate autoplay blocked before user gesture
    fake.rawCtx.resume = vi.fn(async () => {});
    owner.start();
    await new Promise((r) => setTimeout(r, 0));
    expect(fake.createdSources).toHaveLength(0);
    expect(owner.isPlaying).toBe(false);

    // User gesture arrives
    fake.rawCtx.resume = vi.fn(async () => {
      fake.rawCtx.state = "running";
    });
    owner.unlock();
    await new Promise((r) => setTimeout(r, 0));

    expect(fake.createdSources).toHaveLength(1);
    expect(fake.createdSources[0]?.loop).toBe(true);
    expect(fake.startSpy).toHaveBeenCalledTimes(1);
    expect(owner.isPlaying).toBe(true);

    owner.dispose();
  });
});
