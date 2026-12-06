// Debounced autosave with retry: each change bumps a version; a save sends the latest draft and records the
// version it carried, so edits made while a save is in flight are saved next. Failures back off 2s, 4s ... 30s.
export type SaveState = { kind: "saved"; at: Date | null } | { kind: "dirty" } | { kind: "saving" } | { kind: "error"; message: string };

export class Autosave {
  private version = 0;
  private saved = 0;
  private retries = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private inFlight: Promise<boolean> | null = null;

  constructor(
    private readonly send: () => Promise<{ ok: true } | { ok: false; message: string }>,
    private readonly onState: (s: SaveState) => void,
    private readonly delay = 1000,
  ) {}

  /** Something changed: save shortly. */
  touch() {
    this.version += 1;
    this.onState({ kind: "dirty" });
    this.later(this.delay);
  }

  get dirty() {
    return this.saved !== this.version;
  }

  /** Treat everything as saved (before leaving on purpose). */
  forget() {
    this.saved = this.version;
    this.stop();
  }

  stop() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  /** Save now if anything is unsaved; resolves to whether everything is saved. */
  async flush(): Promise<boolean> {
    this.stop();
    if (this.inFlight) await this.inFlight;
    if (!this.dirty) return true;
    const v = this.version;
    this.onState({ kind: "saving" });
    this.inFlight = this.send()
      .then((r) => (r.ok ? r : Promise.reject(new Error(r.message))))
      .then(
        () => {
          this.saved = v;
          this.retries = 0;
          this.onState(this.dirty ? { kind: "dirty" } : { kind: "saved", at: new Date() });
          if (this.dirty) this.later(this.delay);
          return true;
        },
        (e: unknown) => {
          this.retries += 1;
          this.onState({ kind: "error", message: e instanceof Error ? e.message : "Couldn't save." });
          this.later(Math.min(30_000, 1000 * 2 ** this.retries));
          return false;
        },
      );
    const ok = await this.inFlight;
    this.inFlight = null;
    return ok && !this.dirty;
  }

  private later(ms: number) {
    this.stop();
    this.timer = setTimeout(() => void this.flush(), ms);
  }
}
