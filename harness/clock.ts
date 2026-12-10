export const HARNESS_NOW = new Date(2026, 11, 10, 12, 30, 0);

export function fixClock(start: Date): () => void {
  const RealDate = Date;
  const base = start.getTime();
  const realStart = RealDate.now();
  const now = () => base + (RealDate.now() - realStart);

  class FixedDate extends RealDate {
    constructor(...args: unknown[]) {
      if (args.length === 0) super(now());
      else super(...(args as [number]));
    }

    static now(): number {
      return now();
    }
  }

  globalThis.Date = FixedDate as DateConstructor;
  return () => {
    globalThis.Date = RealDate;
  };
}
