"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { MotionPreferencesProvider } from "@/components/motion/motion-preferences";
import { cn } from "@/lib/utils";

export type SoundEvent = "click" | "transition" | "mission" | "star" | "stamp";

interface SoundContextValue {
  enabled: boolean;
  toggle: () => void;
  play: (event: SoundEvent) => void;
}

const SoundContext = createContext<SoundContextValue>({
  enabled: false,
  toggle: () => {},
  play: () => {},
});

interface AudioGraph {
  context: AudioContext;
  master: GainNode;
  sources: AudioScheduledSourceNode[];
}

function buildNoiseBuffer(context: AudioContext, seconds = 4): AudioBuffer {
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let index = 0; index < length; index += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[index] = last * 3.2 + white * 0.18;
  }
  return buffer;
}

/**
 * Original, synthesised audio only. Nothing is loaded from files and no
 * copyrighted music or game sound effects are used. Audio stays off until the
 * visitor presses the sound control.
 */
export function SoundProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  const graphRef = useRef<AudioGraph | null>(null);

  const stopGraph = useCallback(() => {
    const graph = graphRef.current;
    if (!graph) return;
    graphRef.current = null;
    try {
      for (const source of graph.sources) {
        try {
          source.stop();
        } catch {
          // A source that already ended can throw on stop().
        }
      }
      void graph.context.close();
    } catch {
      // The browser may have closed the context already.
    }
  }, []);

  const tone = useCallback(
    (
      context: AudioContext,
      destination: AudioNode,
      options: {
        freq: number;
        endFreq?: number;
        start: number;
        duration: number;
        type?: OscillatorType;
        volume?: number;
      },
    ) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = options.type ?? "sine";
      oscillator.frequency.setValueAtTime(options.freq, options.start);
      if (options.endFreq) {
        oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, options.endFreq), options.start + options.duration);
      }
      const peak = options.volume ?? 0.05;
      gain.gain.setValueAtTime(0.0001, options.start);
      gain.gain.exponentialRampToValueAtTime(peak, options.start + Math.min(0.02, options.duration * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, options.start + options.duration);
      oscillator.connect(gain).connect(destination);
      oscillator.start(options.start);
      oscillator.stop(options.start + options.duration + 0.03);
    },
    [],
  );

  const playWith = useCallback(
    (graph: AudioGraph | null, event: SoundEvent) => {
      if (!graph) return;
      const { context, master } = graph;
      if (context.state === "suspended") void context.resume();
      const now = context.currentTime + 0.01;

      switch (event) {
        case "click":
          tone(context, master, { freq: 740, start: now, duration: 0.055, type: "square", volume: 0.022 });
          tone(context, master, { freq: 1110, start: now + 0.035, duration: 0.06, type: "square", volume: 0.016 });
          break;
        case "transition":
          tone(context, master, { freq: 150, endFreq: 720, start: now, duration: 0.5, type: "sawtooth", volume: 0.035 });
          tone(context, master, { freq: 300, endFreq: 1440, start: now + 0.08, duration: 0.42, type: "triangle", volume: 0.025 });
          break;
        case "mission":
          [523.25, 659.25, 783.99, 1046.5].forEach((freq, index) => {
            tone(context, master, { freq, start: now + index * 0.095, duration: 0.24, type: "triangle", volume: 0.075 });
            tone(context, master, { freq: freq / 2, start: now + index * 0.095, duration: 0.22, type: "sine", volume: 0.04 });
          });
          tone(context, master, { freq: 1567.98, start: now + 0.42, duration: 0.7, type: "sine", volume: 0.055 });
          break;
        case "star":
          tone(context, master, { freq: 880, start: now, duration: 0.11, type: "triangle", volume: 0.05 });
          tone(context, master, { freq: 1318.5, start: now + 0.07, duration: 0.16, type: "sine", volume: 0.04 });
          break;
        case "stamp":
          tone(context, master, { freq: 180, endFreq: 70, start: now, duration: 0.14, type: "sine", volume: 0.09 });
          tone(context, master, { freq: 1180, start: now + 0.01, duration: 0.045, type: "square", volume: 0.015 });
          break;
      }
    },
    [tone],
  );

  const startGraph = useCallback((): AudioGraph | null => {
    if (graphRef.current) return graphRef.current;
    try {
      const AudioCtor = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      const context = new AudioCtor();
      const master = context.createGain();
      master.gain.value = 0.8;
      master.connect(context.destination);

      const sources: AudioScheduledSourceNode[] = [];
      const noise = buildNoiseBuffer(context);

      // Ocean wash: filtered noise with a slow swell.
      const ocean = context.createBufferSource();
      ocean.buffer = noise;
      ocean.loop = true;
      const oceanFilter = context.createBiquadFilter();
      oceanFilter.type = "lowpass";
      oceanFilter.frequency.value = 520;
      const oceanGain = context.createGain();
      oceanGain.gain.value = 0.05;
      const oceanLfo = context.createOscillator();
      oceanLfo.frequency.value = 0.11;
      const oceanLfoGain = context.createGain();
      oceanLfoGain.gain.value = 0.025;
      oceanLfo.connect(oceanLfoGain).connect(oceanGain.gain);
      ocean.connect(oceanFilter).connect(oceanGain).connect(master);
      ocean.start();
      oceanLfo.start();
      sources.push(ocean, oceanLfo);

      // Distant city hum.
      const city = context.createBufferSource();
      city.buffer = noise;
      city.loop = true;
      const cityFilter = context.createBiquadFilter();
      cityFilter.type = "bandpass";
      cityFilter.frequency.value = 140;
      cityFilter.Q.value = 0.7;
      const cityGain = context.createGain();
      cityGain.gain.value = 0.035;
      city.connect(cityFilter).connect(cityGain).connect(master);
      city.start();
      sources.push(city);

      // Slow synth pad: A minor 7, kept low under the interface sounds.
      const padFilter = context.createBiquadFilter();
      padFilter.type = "lowpass";
      padFilter.frequency.value = 640;
      padFilter.Q.value = 0.5;
      const padGain = context.createGain();
      padGain.gain.value = 0.032;
      const padLfo = context.createOscillator();
      padLfo.frequency.value = 0.07;
      const padLfoGain = context.createGain();
      padLfoGain.gain.value = 0.012;
      padLfo.connect(padLfoGain).connect(padGain.gain);
      padFilter.connect(padGain).connect(master);
      padLfo.start();
      sources.push(padLfo);

      [110, 164.81, 196, 261.63].forEach((freq, index) => {
        const osc = context.createOscillator();
        osc.type = index % 2 === 0 ? "triangle" : "sawtooth";
        osc.frequency.value = freq;
        osc.detune.value = index % 2 === 0 ? -4 : 5;
        const voiceGain = context.createGain();
        voiceGain.gain.value = index % 2 === 0 ? 0.32 : 0.12;
        osc.connect(voiceGain).connect(padFilter);
        osc.start();
        sources.push(osc);
      });

      const graph: AudioGraph = { context, master, sources };
      graphRef.current = graph;
      return graph;
    } catch {
      return null;
    }
  }, []);

  const toggle = useCallback(() => {
    if (enabled) {
      stopGraph();
      setEnabled(false);
      return;
    }
    const graph = startGraph();
    if (!graph) return;
    void graph.context.resume();
    setEnabled(true);
    playWith(graph, "star");
  }, [enabled, playWith, startGraph, stopGraph]);

  const play = useCallback(
    (event: SoundEvent) => {
      if (!enabled) return;
      playWith(graphRef.current, event);
    },
    [enabled, playWith],
  );

  useEffect(() => stopGraph, [stopGraph]);

  return (
    <SoundContext.Provider value={{ enabled, toggle, play }}>
      <MotionPreferencesProvider>
        {children}
      </MotionPreferencesProvider>
    </SoundContext.Provider>
  );
}

export function useSound(): SoundContextValue {
  return useContext(SoundContext);
}

export function SoundToggle({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  const { enabled, toggle } = useSound();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      aria-label={enabled ? "Turn sound off" : "Turn sound on"}
      title={enabled ? "Sound on — click to mute" : "Sound off — click to enable ambient audio"}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors",
        "border-[#0f0f0e]/12 bg-[#f5f4ef] text-[#62615d] hover:border-[#0f0f0e]/30 hover:text-[#0f0f0e]",
        enabled && "border-[#0f0f0e] bg-[#0f0f0e] text-[#ffffff] hover:bg-[#151515] hover:text-white",
        tone === "dark" && !enabled && "border-black/15 text-black/70",
        className,
      )}
    >
      {enabled ? <Volume2 className="size-3.5" aria-hidden="true" /> : <VolumeX className="size-3.5" aria-hidden="true" />}
      <span className="hidden sm:inline">{enabled ? "Sound on" : "Sound off"}</span>
    </button>
  );
}
