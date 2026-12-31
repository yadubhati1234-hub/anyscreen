/**
 * The skin of a liquid between two bodies, made of circle arcs only.
 *
 * Where a ball hangs from something, surface tension fills the corner between them with a curve that touches both.
 * Here that curve is a circle outside the two, one on each side of the line through their centres. Draw the ball, go
 * over to that circle where it touches, and leave it where it touches the other body: there are no corners anywhere.
 *
 * `along` runs down the line from the first body to the ball. `out` is the distance from that line.
 */
export type Skin = {
  /** Radius of the circle that fills the corner. */
  bend: number;
  /** Where its centre is. */
  along: number;
  out: number;
};

const root = (v: number) => {
  'worklet';
  return Math.sqrt(Math.max(0, v));
};

/** `apart` is from centre to centre. A flat edge is a body with an infinite radius, measured from the edge itself. */
export function skin(body: number, ball: number, apart: number, bend: number): Skin {
  'worklet';
  if (body === Infinity) return { bend, along: bend, out: root((ball + bend) ** 2 - (apart - bend) ** 2) };
  const along = ((body + bend) ** 2 - (ball + bend) ** 2 + apart * apart) / (2 * apart);
  return { bend, along, out: root((body + bend) ** 2 - along * along) };
}

/** Half the thickness of the neck where it is thinnest. */
export function waist({ out, bend }: Skin) {
  'worklet';
  return out - bend;
}

/** The skin between two balls whose neck is `half` as thick as asked for. `half` has to be less than both radii. */
export function skinWithWaist(body: number, ball: number, apart: number, half: number): Skin {
  'worklet';
  const a = body - half;
  const b = ball - half;
  const q = (b - a) / a;
  const c = b * (b - a) - apart * apart;
  // The usual formula for a quadratic, turned over, so that it also holds when the two are the same size.
  const along = -c / (apart + root(apart * apart - q * c));
  const bend = Math.max(0, (along * along) / a - body - half) / 2;
  return { bend, along, out: half + bend };
}

/**
 * What is left on a ball when the neck breaks: a point, `reach` from its centre. The same circles as before, now meeting
 * on the line, so the picture just after the break is the picture just before it.
 */
export function tail(ball: number, reach: number): Skin {
  'worklet';
  const bend = Math.max(0, reach * reach - ball * ball) / (2 * ball);
  return { bend, along: reach, out: bend };
}

/** Where a skin touches the ball at `centre` along the line. */
export function touch(at: Skin, ball: number, centre: number) {
  'worklet';
  const t = ball / (ball + at.bend);
  return { along: centre + (at.along - centre) * t, out: at.out * t };
}
