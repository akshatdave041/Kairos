export function playSingleDingDong(volume: number = 0.5): void {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    
    const playStrike = (timeOffset: number, baseFreq: number, duration: number, strikeVol: number) => {
      const startTime = ctx.currentTime + timeOffset;
      const strikeGain = ctx.createGain();
      strikeGain.connect(ctx.destination);
      strikeGain.gain.setValueAtTime(0, startTime);
      strikeGain.gain.linearRampToValueAtTime(strikeVol * volume, startTime + 0.01);
      strikeGain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      const partials = [
        { ratio: 1.0, vol: 0.6, type: "sine" as OscillatorType },
        { ratio: 2.0, vol: 0.3, type: "sine" as OscillatorType },
        { ratio: 3.0, vol: 0.15, type: "sine" as OscillatorType },
        { ratio: 4.2, vol: 0.12, type: "triangle" as OscillatorType },
        { ratio: 5.4, vol: 0.06, type: "triangle" as OscillatorType }
      ];

      partials.forEach(partial => {
        const osc = ctx.createOscillator();
        const partialGain = ctx.createGain();
        osc.type = partial.type;
        osc.frequency.setValueAtTime(baseFreq * partial.ratio, startTime);
        osc.frequency.linearRampToValueAtTime(baseFreq * partial.ratio - 3, startTime + duration);
        partialGain.gain.setValueAtTime(partial.vol, startTime);
        osc.connect(partialGain);
        partialGain.connect(strikeGain);
        osc.start(startTime);
        osc.stop(startTime + duration + 0.1);
      });
    };

    // Single ding dong
    playStrike(0, 880, 1.2, 0.65);
    playStrike(0.35, 587.33, 1.8, 0.8);
  } catch (err) {
    console.error("Audio trigger failed:", err);
  }
}

export function startContinuousAlarm(volume: number = 0.8): () => void {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return () => {};
    const ctx = new AudioCtx();
    
    let activeOscillators: OscillatorNode[] = [];
    let isStopped = false;

    const playStrike = (timeOffset: number, baseFreq: number, duration: number, strikeVol: number) => {
      if (isStopped) return;
      const startTime = ctx.currentTime + timeOffset;
      const strikeGain = ctx.createGain();
      strikeGain.connect(ctx.destination);
      strikeGain.gain.setValueAtTime(0, startTime);
      strikeGain.gain.linearRampToValueAtTime(strikeVol * volume, startTime + 0.01);
      strikeGain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      const partials = [
        { ratio: 1.0, vol: 0.6, type: "sine" as OscillatorType },
        { ratio: 2.0, vol: 0.3, type: "sine" as OscillatorType },
        { ratio: 3.0, vol: 0.15, type: "sine" as OscillatorType },
        { ratio: 4.2, vol: 0.12, type: "triangle" as OscillatorType },
        { ratio: 5.4, vol: 0.06, type: "triangle" as OscillatorType }
      ];

      partials.forEach(partial => {
        const osc = ctx.createOscillator();
        const partialGain = ctx.createGain();
        osc.type = partial.type;
        osc.frequency.setValueAtTime(baseFreq * partial.ratio, startTime);
        osc.frequency.linearRampToValueAtTime(baseFreq * partial.ratio - 3, startTime + duration);
        partialGain.gain.setValueAtTime(partial.vol, startTime);
        osc.connect(partialGain);
        partialGain.connect(strikeGain);
        osc.start(startTime);
        osc.stop(startTime + duration + 0.1);
        activeOscillators.push(osc);
      });
    };

    const triggerCycle = (cycleDelay: number) => {
      playStrike(cycleDelay, 880, 1.2, 0.7);
      playStrike(cycleDelay + 0.35, 587.33, 1.8, 0.85);
    };

    // Trigger initial Ding-Dong
    triggerCycle(0);

    // Repetitive cycles every 1.8 seconds (giving 10+ seconds easily if left running)
    const intervalId = setInterval(() => {
      if (!isStopped) {
        triggerCycle(0);
      }
    }, 1800);

    return () => {
      isStopped = true;
      clearInterval(intervalId);
      activeOscillators.forEach(osc => {
        try {
          osc.stop();
        } catch (e) {}
      });
      ctx.close().catch(() => {});
    };
  } catch (err) {
    console.error("Continuous alarm initialization failed:", err);
    return () => {};
  }
}
