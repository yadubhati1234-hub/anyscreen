type Point = readonly [x: number, y: number, z: number];
type Block = { x: number; bottom: number; top: number; back: number; front: number };
type Side = 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom';

export type Pose = {
  /** How far the lid is open, in degrees. */
  lid: number;
  /** How far the box is turned, in degrees. */
  yaw: number;
};

/** The box: half its width, its height and half its depth. Its walls are `WALL` thick. */
const X = 0.82;
const Y = 0.72;
const Z = 0.6;
const WALL = 0.05;
/** The lid is a shallower box of the same size, upside down on the first one. This high. */
const LID = 0.24;
const BODY: Block = { x: X, bottom: 0, top: Y, back: -Z, front: Z };
const HOLLOW: Block = { x: X - WALL, bottom: WALL, top: Y, back: WALL - Z, front: Z - WALL };
const COVER: Block = { x: X, bottom: Y, top: Y + LID, back: -Z, front: Z };
const LINING: Block = { x: X - WALL, bottom: Y, top: Y + LID - WALL, back: WALL - Z, front: Z - WALL };
/** Seen from this far above, in radians, and from this far away. */
const PITCH = 0.44;
const AWAY = 6.5;
const SCALE = 68;
/** What it stands on, on a field of 200 by 200: a rectangle around `x, y` that is turned with the box, then seen `flat`. */
export const FOOT = { x: 96, y: 156, width: 2 * X * SCALE, height: 2 * Z * SCALE, flat: Math.sin(PITCH) };

/** The corners of a side, anticlockwise for somebody who looks at it from outside. */
function side({ x, bottom, top, back, front }: Block, which: Side): Point[] {
  'worklet';
  if (which === 'front') return [[-x, bottom, front], [x, bottom, front], [x, top, front], [-x, top, front]];
  if (which === 'back') return [[x, bottom, back], [-x, bottom, back], [-x, top, back], [x, top, back]];
  if (which === 'right') return [[x, bottom, front], [x, bottom, back], [x, top, back], [x, top, front]];
  if (which === 'left') return [[-x, bottom, back], [-x, bottom, front], [-x, top, front], [-x, top, back]];
  if (which === 'top') return [[-x, top, front], [x, top, front], [x, top, back], [-x, top, back]];
  return [[-x, bottom, back], [x, bottom, back], [x, bottom, front], [-x, bottom, front]];
}

/** Turns a point of the lid around the hinge along the top of the back wall. */
function hinged([x, y, z]: Point, lid: number): Point {
  'worklet';
  const a = (lid * Math.PI) / 180;
  const up = y - Y;
  const out = z + Z;
  return [x, Y + out * Math.sin(a) + up * Math.cos(a), -Z + out * Math.cos(a) - up * Math.sin(a)];
}

function seen([x, y, z]: Point, yaw: number) {
  'worklet';
  const a = (yaw * Math.PI) / 180;
  const across = x * Math.cos(a) + z * Math.sin(a);
  const near = z * Math.cos(a) - x * Math.sin(a);
  const up = y * Math.cos(PITCH) - near * Math.sin(PITCH);
  const close = AWAY / (AWAY - near * Math.cos(PITCH) - y * Math.sin(PITCH));
  return [96 + SCALE * across * close, 156 - SCALE * up * close] as const;
}

/** A path through the points, or nothing if they are seen from behind. */
function face(points: Point[], yaw: number, anyway = false) {
  'worklet';
  const flat = points.map((point) => seen(point, yaw));
  let area = 0;
  flat.forEach(([x, y], i) => {
    const [x2, y2] = flat[(i + 1) % flat.length];
    area += x * y2 - x2 * y;
  });
  if (area >= 0 && !anyway) return '';
  return `M${flat.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`;
}

function line(points: Point[], yaw: number) {
  'worklet';
  return `M${points
    .map((point) => seen(point, yaw))
    .map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`)
    .join('L')}`;
}

/**
 * Whether the lid lies in front of the box for whoever looks. While it is less than upright they are parted by the plane
 * the lid stands on, and after that by the plane of the back wall. The nearer one is drawn last.
 */
function lidIsNearer(lid: number, yaw: number) {
  'worklet';
  const a = (yaw * Math.PI) / 180;
  const eye = { y: AWAY * Math.sin(PITCH) - Y, z: AWAY * Math.cos(PITCH) * Math.cos(a) + Z };
  const open = (Math.min(lid, 90) * Math.PI) / 180;
  return eye.y * Math.cos(open) - eye.z * Math.sin(open) > 0;
}

/** Every visible face of the box and of its lid as a path on a field of 200 by 200, from the farthest to the nearest. */
export function facesOf({ lid, yaw }: Pose) {
  'worklet';
  const still = (point: Point) => {
    'worklet';
    return point;
  };
  const swung = (point: Point) => {
    'worklet';
    return hinged(point, lid);
  };
  /** One half, seen from outside and into. Its rim is the side it is open on. */
  const half = (outer: Block, inner: Block, rim: 'top' | 'bottom', move: (point: Point) => Point) => {
    'worklet';
    const out = (which: Side) => {
      'worklet';
      return face(side(outer, which).map(move), yaw);
    };
    const into = (which: Side) => {
      'worklet';
      return face(side(inner, which).reverse().map(move), yaw);
    };
    const y = rim === 'top' ? outer.top : outer.bottom;
    const frame = out(rim);
    const front = out('front');
    const right = out('right');
    const edge = (x1: number, y1: number, x2: number, y2: number) => {
      'worklet';
      return line([[x1, y1, outer.front] as const, [x2, y2, outer.front] as const].map(move), yaw);
    };
    return {
      floor: into(rim === 'top' ? 'bottom' : 'top'),
      wall: into('back') + into('front'),
      flank: into('left') + into('right'),
      rim: frame && frame + face(side(inner, rim).map(move), yaw),
      side: out('left') + right,
      front: front + out('back'),
      cover: out(rim === 'top' ? 'bottom' : 'top'),
      // Light on the edges, where lacquer always has some.
      edge:
        (front || frame ? edge(-outer.x, y, outer.x, y) : '') +
        (front && right ? edge(outer.x, outer.bottom, outer.x, outer.top) : '') +
        (rim === 'bottom' && (front || out('top')) ? edge(-outer.x, outer.top, outer.x, outer.top) : ''),
      strip: front && face(side({ x: X * 0.9, bottom: Y * 0.865, top: Y * 0.9, back: 0, front: Z }, 'front').map(move), yaw),
      // The window across the room, reflected from top to bottom.
      window: front && face([[-X * 0.3, 0, Z] as const, [X * 0.22, 0, Z] as const, [X * 0.62, Y, Z] as const, [X * 0.1, Y, Z] as const].map(move), yaw),
    };
  };
  return {
    body: half(BODY, HOLLOW, 'top', still),
    lid: half(COVER, LINING, 'bottom', swung),
    near: lidIsNearer(lid, yaw),
  };
}

export type Faces = ReturnType<typeof facesOf>;
