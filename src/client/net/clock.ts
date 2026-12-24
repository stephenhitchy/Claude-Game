/**
 * Estimates the server's clock from ping round trips. The quickest recent
 * trip is the most trustworthy, because delay is what blurs the estimate.
 */
export class ServerClock {
  private samples: Array<{ rtt: number; offset: number }> = [];
  offset = 0;
  rtt = 0;

  /** A first guess before any ping returns: assume the message was instant. */
  seed(serverNow: number, now = Date.now()): void {
    if (!this.samples.length) this.offset = serverNow - now;
  }
  sample(sentAt: number, serverNow: number, now = Date.now()): void {
    const rtt = Math.max(0, now - sentAt);
    this.samples.push({ rtt, offset: serverNow + rtt / 2 - now });
    if (this.samples.length > 8) this.samples.shift();
    const best = this.samples.reduce((a, b) => (b.rtt < a.rtt ? b : a));
    this.offset = best.offset;
    this.rtt = rtt;
  }
  reset(): void {
    this.samples = [];
  }
  now(local = Date.now()): number {
    return local + this.offset;
  }
}
