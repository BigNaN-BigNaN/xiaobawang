let context: AudioContext | undefined;
export const audioStats = {
  get state() {
    return context?.state ?? "uninitialized";
  },
  get sampleRate() {
    return context?.sampleRate ?? 0;
  },
  mode: "uninitialized" as "uninitialized" | "worklet" | "fallback",
  underrun: 0,
  overrun: 0,
};
class Ring {
  underrun = 0;
  overrun = 0;
  data = new Float32Array(16384);
  read = 0;
  write = 0;
  level = 0;
  last = 0;
  ready = false;
  push(a: Float32Array) {
    if (!a.length) {
      this.read = this.write;
      this.ready = false;
      return;
    }
    for (const x of a) this.data[this.write++ & 16383] = x;
    if (this.write - this.read > 8192) {
      this.overrun++;
      this.read = this.write - 3072;
      this.level = 0;
    }
  }
  pull(out: Float32Array) {
    if (this.write - this.read >= 2048) this.ready = true;
    const rate =
      1 +
      Math.max(
        -0.006,
        Math.min(0.006, (this.write - this.read - 2600) / 300000),
      );
    for (let i = 0; i < out.length; i++) {
      const n = this.write - this.read;
      if (n < 2 && this.ready) {
        this.underrun++;
        this.ready = false;
      }
      if (this.ready) {
        const k = Math.floor(this.read),
          a = this.data[k & 16383];
        this.last = a + (this.data[(k + 1) & 16383] - a) * (this.read - k);
        this.read += rate;
      }
      this.level += Math.max(
        -0.012,
        Math.min(0.012, (this.ready ? Math.min(1, n / 160) : 0) - this.level),
      );
      out[i] = this.last * this.level;
    }
  }
}
export async function connect(ctx: AudioContext, gain: GainNode) {
  context = ctx;
  try {
    const blob = new Blob(
      [
        // A keepNames transform may reference this helper outside the class.
        "const __name = value => value; const RingClass = " +
          Ring.toString() +
          `;registerProcessor("fc",class extends AudioWorkletProcessor {
            constructor() {
              super();
              this.r = new RingClass();
              this.port.onmessage = e => {
                const prev = this.r.overrun;
                this.r.push(e.data);
                if (prev !== this.r.overrun) this.port.postMessage("overrun");
              };
            }
            process(_, outputs) {
              const prev = this.r.underrun;
              this.r.pull(outputs[0][0]);
              if (prev !== this.r.underrun) this.port.postMessage("underrun");
              return true;
            }
          })`,
      ],
      { type: "text/javascript" },
    );
    const url =
      location.protocol === "file:"
        ? "data:text/javascript;charset=utf-8," +
          encodeURIComponent(await blob.text())
        : URL.createObjectURL(blob);
    try {
      await ctx.audioWorklet.addModule(url);
    } finally {
      URL.revokeObjectURL(url);
    }
    const node = new AudioWorkletNode(ctx, "fc", {
      numberOfInputs: 0,
      outputChannelCount: [1],
    });
    node.port.onmessage = ({ data }: MessageEvent<"underrun" | "overrun">) => {
      audioStats[data]++;
    };
    audioStats.mode = "worklet";
    node.connect(gain);
    document.body.dataset.audio = "worklet";
    return (a: Float32Array) => node.port.postMessage(a);
  } catch (e) {
    document.body.dataset.reason = String(e);
    const node = ctx.createScriptProcessor(1024, 0, 1),
      ring = new Ring();
    audioStats.mode = "fallback";
    node.onaudioprocess = (e) => {
      ring.pull(e.outputBuffer.getChannelData(0));
      audioStats.underrun = ring.underrun;
    };
    node.connect(gain);
    document.body.dataset.audio = "processor";
    return (a: Float32Array) => {
      ring.push(a);
      audioStats.overrun = ring.overrun;
    };
  }
}
