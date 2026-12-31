// How the pet walks beside the pointer: the rules of the Mac app, in short. No page in here, only numbers.
const HEIGHT = 72, UNIT = HEIGHT / 0.96;                                     // height of the pet in points; the drawing code counts in units of 0.96 pets
const SIDE = 1.18, STAND = 0.7, SPRING = 13, TURN = 12.5, BLEND = 0.18;      // directions in radians, how hard it follows, how fast it turns
export const RESTS = { sit: 2, loaf: 9, sleep: 16 };                         // seconds without the pointer; in the app it takes its time
const turn = v => v - Math.round(v / (2 * Math.PI)) * 2 * Math.PI;
/// The direction of a pet that goes this way. Sideways it is seen at three quarters, so that its face stays visible.
export const bearing = (vx, vy) => { const a = Math.atan2(vx, vy), b = Math.abs(a); return b > 0.9 && b < 2.1 ? Math.sign(a) * SIDE : a; };

export class Walker {
  constructor([x, y]) { Object.assign(this, { x, y, vx: 0, vy: 0, heading: 0.4, feet: 0, ball: 0, gallops: false, side: 1, move: null, since: 0, began: -1, restedFrom: 0, rollsUntil: -1, tapped: null, isNew: false }); }
  tap(now) { const twice = this.tapped && now - this.tapped.at < 0.35; this.tapped = { at: now, move: twice ? 'doubleTap' : 'tap', until: now + (twice ? 0.5 : 0.4) }; this.restedFrom = now; }
  scroll(points, now) { this.ball += points / 45; this.rollsUntil = now + 0.28; this.restedFrom = now; }
  /// Goes on by `dt` seconds. `pointer`: where it is, and whether it lies on something to click.
  step(now, dt, { x: px, y: py, isOnLink }) {
    if (px < UNIT * 1.5) this.side = -1; else if (px > UNIT * 1.5 + 24) this.side = 1;
    const tx = px - this.side * (8 + 0.6 * UNIT), ty = py + 0.14 * UNIT;
    for (let left = Math.min(dt, 0.05); left > 0; left -= 1 / 240) { const h = Math.min(left, 1 / 240); this.vx += (SPRING * SPRING * (tx - this.x) - 2 * SPRING * this.vx) * h; this.vy += (SPRING * SPRING * (ty - this.y) - 2 * SPRING * this.vy) * h; this.x += this.vx * h; this.y += this.vy * h; }
    const speed = Math.hypot(this.vx, this.vy), goes = speed > 14 || Math.hypot(tx - this.x, ty - this.y) > 8;
    this.gallops = goes && speed > (this.gallops ? 200 : 320); if (goes) this.restedFrom = now;
    this.feet += dt * (this.gallops ? Math.min(3, 2.2 + (speed - 320) / 900) : Math.min(1.2, speed / UNIT + 0.25));
    const rest = now - this.restedFrom;
    const wanted = this.tapped && now < this.tapped.until ? this.tapped.move : now < this.rollsUntil ? 'roll' : goes ? (this.gallops ? 'gallop' : 'walk') : isOnLink && rest > 0.12 ? 'link' : rest > RESTS.sleep ? 'sleep' : rest > RESTS.loaf ? 'loaf' : rest > RESTS.sit ? 'sit' : 'stand';
    if (wanted !== this.move) { this.isNew = this.move !== null; this.move = wanted; this.since = this.began = now; }
    const goal = goes && speed > 14 ? bearing(this.vx, this.vy) : this.side * STAND, gap = turn(goal - this.heading), most = TURN * dt; this.heading = turn(this.heading + Math.max(-most, Math.min(most, gap)));
  }
  get isResting() { return ['sit', 'loaf', 'sleep'].includes(this.move) && this.restsLong; }
  /// What the drawing code has to know for this moment.
  picture(now, sizes, moves) {
    const t = now - this.since, k = Math.min(1, (now - this.began) / BLEND); this.restsLong = t > 1; const half = this.isResting ? Math.max(sizes.sitting, 0.72) : sizes.room;
    return { half, move: this.move === 'stand' ? -1 : moves[this.move], t, amount: this.move === 'roll' ? this.ball : this.feet, blend: k * k * (3 - 2 * k), life: now % 6283, heading: this.heading };
  }
  /// Width of a picture on the page.
  static width(half) { return Math.ceil(2 * half * UNIT); }
}
