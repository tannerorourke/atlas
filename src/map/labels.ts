/**
 * Where the labels of a map's marks go: each beside its dot, and one shared pill for
 * those that would overlap.
 *
 * Test: npm test
 */

import { clearWidth, type Pane, type Size } from "./snap.ts";

export interface Point {
  x: number;
  y: number;
}

export interface Box extends Point, Size {}

export type Side = "above" | "below" | "left" | "right";

// -- the marks one label stands for, by their index
export interface Group {
  members: number[];
  box: Box;
}

const DOT_GAP = 12;
const DOT_PX = 14;
// -- two labels closer than this read as one
const LABEL_GAP = 2;
const SHARED: Size = { width: 104, height: 26 };
const CUT_COST = 100;
// -- above what a pill for two costs, since a hidden dot is missed and a count is not
const COVERED_COST = 4;
const ROUNDS = 3;
// -- past this many marks, moving labels in pairs takes long enough to hold up the page
const PAIRS_UP_TO = 24;

export function boxBeside({ x, y }: Point, { width, height }: Size, side: Side): Box {
  if (side === "above") return { x: x - width / 2, y: y - DOT_GAP - height, width, height };
  if (side === "below") return { x: x - width / 2, y: y + DOT_GAP, width, height };
  return { x: side === "right" ? x + DOT_GAP : x - DOT_GAP - width, y: y - height / 2, width, height };
}

const overlap = (a: Box, b: Box) =>
  a.x < b.x + b.width + LABEL_GAP &&
  b.x < a.x + a.width + LABEL_GAP &&
  a.y < b.y + b.height + LABEL_GAP &&
  b.y < a.y + a.height + LABEL_GAP;

const extent = (values: number[]) => ({ least: Math.min(...values), most: Math.max(...values) });

// -- over the topmost dot, in the middle of all of them
function sharedBox(dots: Point[]): Box {
  const { least, most } = extent(dots.map(({ x }) => x));
  return boxBeside({ x: (least + most) / 2, y: extent(dots.map(({ y }) => y)).least }, SHARED, "above");
}

const isNear = (a: Point, b: Point) => Math.abs(a.x - b.x) < DOT_PX && Math.abs(a.y - b.y) < DOT_PX;

// -- dots that touch share a label whatever its side, since no label could then say which dot it names
const clustersOf = (dots: Point[]): number[][] =>
  dots.reduce<number[][]>((clusters, dot, index) => {
    const touching = clusters.filter((cluster) => cluster.some((member) => isNear(dots[member], dot)));
    return [...clusters.filter((cluster) => !touching.includes(cluster)), [...touching.flat(), index]];
  }, []);

// -- the pinned mark keeps its own label whatever it overlaps, and the others group as if it were not there
export function groupOverlaps(
  dots: Point[],
  boxes: Box[],
  { clusters = clustersOf(dots), pinned = -1 }: { clusters?: number[][]; pinned?: number } = {},
): Group[] {
  const groupOf = (members: number[]): Group => ({
    members,
    box: members.length > 1 ? sharedBox(members.map((member) => dots[member])) : boxes[members[0]],
  });
  const free = clusters.map((cluster) => cluster.filter((member) => member !== pinned));
  const groups = free.filter(({ length }) => length).map(groupOf);
  for (let at = 0; at < groups.length; at++) {
    const touching = () => groups.findIndex(({ box }, index) => index !== at && overlap(box, groups[at].box));
    for (let other = touching(); other >= 0; other = touching()) {
      groups[at] = groupOf([...groups[at].members, ...groups[other].members].sort((a, b) => a - b));
      groups.splice(other, 1);
      if (other < at) at--;
    }
  }
  return pinned < 0 ? groups : [...groups, groupOf([pinned])];
}

const isCut = ({ x, y, width, height }: Box, { insets, ...size }: Pane) =>
  x < insets.left ||
  y < insets.top ||
  x + width > size.width - insets.right ||
  y + height > size.height - insets.bottom;

const coversDot = (box: Box, { x, y }: Point) =>
  overlap(box, { x: x - DOT_PX / 2, y: y - DOT_PX / 2, width: DOT_PX, height: DOT_PX });

// -- Weighed by what a reader loses: most by a label cut short, then by a dot under another's label, then by each name
// a shared pill hides, more when its dots lie far apart and it points at none of them.
function costOf({ members, box }: Group, dots: Point[], pane: Pane): number {
  const own = members.map((member) => dots[member]);
  const [xs, ys] = [extent(own.map(({ x }) => x)), extent(own.map(({ y }) => y))];
  const spread = Math.hypot(xs.most - xs.least, ys.most - ys.least) / SHARED.width;
  const hidden = members.length > 1 ? members.length + 2 * spread : 0;
  const covered = dots.filter((dot, index) => !members.includes(index) && coversDot(box, dot)).length;
  return (isCut(box, pane) ? CUT_COST : 0) + COVERED_COST * covered + hidden;
}

const ABOVE_FIRST: Side[] = ["above", "below", "right", "left"];

// -- outward from the middle first, which keeps labels off the line between the dots
const besideFirst = ({ x }: Point, pane: Pane): Side[] => {
  const isOnLeft = x < pane.insets.left + clearWidth(pane) / 2;
  return isOnLeft ? ["left", "right", "above", "below"] : ["right", "left", "above", "below"];
};

// -- Each label in turn takes the side that costs the map least. That settles on a good layout near its start, not the
// best there is, so it runs from several, with every label on one side, and moves a label along with its neighbour's.
export function sidesOf(dots: Point[], sizes: Size[], pane: Pane, isBeside: boolean): Side[] {
  const choices = dots.map((dot) => (isBeside ? besideFirst(dot, pane) : ABOVE_FIRST));
  const clusters = clustersOf(dots);
  const costOfSides = (sides: Side[]) => {
    const boxes = sides.map((side, index) => boxBeside(dots[index], sizes[index], side));
    return groupOverlaps(dots, boxes, { clusters }).reduce((sum, group) => sum + costOf(group, dots, pane), 0);
  };
  const cheapest = (options: Side[][]) => {
    const costs = options.map(costOfSides);
    return options[costs.indexOf(Math.min(...costs))];
  };
  const neighbourOf = (index: number) => {
    const gaps = dots.map(({ x, y }, other) =>
      other === index ? Infinity : Math.hypot(x - dots[index].x, y - dots[index].y),
    );
    return gaps.indexOf(Math.min(...gaps));
  };
  const optionsFor = (index: number, sides: Side[]) => {
    const alone = choices[index].map((side) => sides.with(index, side));
    if (dots.length > PAIRS_UP_TO) return alone;
    const other = neighbourOf(index);
    return [...alone, ...alone.flatMap((next) => choices[other].map((side) => next.with(other, side)))];
  };
  const improved = (start: Side[]) => {
    let sides = start;
    for (let round = 0; round < ROUNDS; round++) {
      const before = sides;
      for (const index of dots.keys()) sides = cheapest(optionsFor(index, sides));
      if (sides.every((side, index) => side === before[index])) break;
    }
    return sides;
  };
  const starts = [0, 1, 2, 3].map((rank) => choices.map((sides) => sides[rank]));
  return cheapest(starts.map(improved));
}
