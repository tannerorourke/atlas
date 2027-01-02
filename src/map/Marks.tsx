/**
 * What a snap point draws over the map: its line, a dot for each place, and a label
 * beside each dot. The page draws it, so it shows with no map background.
 *
 * Run: npm run dev, then open '?demo'
 */

import { useMemo, useState, type HTMLAttributes, type Ref } from "react";
import { clockOf } from "../trip/clock.ts";
import type { Stay } from "../trip/days.ts";
import { boxBeside, groupOverlaps, sidesOf, type Point } from "./labels.ts";
import * as styles from "./marks.css.ts";
import { clearWidth, fit, screenAt, type Camera, type Pane, type Size, type SnapPoint } from "./snap.ts";

type Mark = SnapPoint["marks"][number];

interface Words {
  // -- the time, the day or the days that come before the name
  lead?: string;
  name: string;
}

const daysOf = ({ firstDay, lastDay }: Stay) => {
  if (firstDay === lastDay) return `Day ${firstDay + 1}`;
  return `Days ${firstDay + 1} ${lastDay - firstDay === 1 ? "and" : "to"} ${lastDay + 1}`;
};

function wordsOf(mark: Mark, level: SnapPoint["level"]): Words {
  if (mark.kind === "city") return { lead: mark.stays.map(daysOf).join(", "), name: mark.name };
  if (level !== "day") return { lead: `Day ${mark.dayIndex + 1}`, name: mark.name };
  return { lead: mark.start === null ? undefined : clockOf(mark.start), name: mark.name };
}

const spoken = ({ lead, name }: Words) => (lead ? `${lead}, ${name}` : name);

const placed = ({ x, y }: Point) => ({ transform: `translate(${Math.round(x)}px, ${Math.round(y)}px)` });

// -- a curve keeps the way there and the way back apart, and its arrow tells one from the other
function Leg({ from, to }: { from: Point; to: Point }) {
  const across = { x: to.x - from.x, y: to.y - from.y };
  const middle = { x: from.x + across.x / 2 + across.y * 0.07, y: from.y + across.y / 2 - across.x * 0.07 };
  const bend = { x: middle.x + across.y * 0.07, y: middle.y - across.x * 0.07 };
  const path = `M${from.x} ${from.y}Q${bend.x} ${bend.y} ${to.x} ${to.y}`;
  const turn = (Math.atan2(across.y, across.x) * 180) / Math.PI;
  return (
    <>
      <path className={styles.casing} d={path} />
      <path className={styles.line} d={path} />
      <path
        className={styles.arrow}
        d="M-8 -6L6 0L-8 6Z"
        transform={`translate(${middle.x} ${middle.y}) rotate(${turn})`}
      />
    </>
  );
}

function DayLine({ places }: { places: Point[] }) {
  const points = places.map(({ x, y }) => `${x},${y}`).join(" ");
  return (
    <>
      <polyline className={styles.casing} points={points} />
      <polyline className={styles.line} points={points} />
    </>
  );
}

interface LabelProps extends HTMLAttributes<HTMLDivElement> {
  ref: Ref<HTMLDivElement>;
  kind: "city" | "pill" | "tag";
  shade: number;
  words: Words;
}

function Label({ kind, shade, words, ...rest }: LabelProps) {
  const { lead, name } = words;
  return (
    <div className={styles[kind]} role="img" aria-label={spoken(words)} {...rest}>
      {kind === "city" && <span className={styles.cityName}>{name}</span>}
      {kind === "city" && <span className={styles.cityDays}>{lead}</span>}
      {kind === "tag" && <span className={styles.badge[shade]}>{lead}</span>}
      {kind === "tag" && <span className={styles.words}>{name}</span>}
      {kind === "pill" && <span className={styles.words}>{lead ?? name}</span>}
    </div>
  );
}

// -- measured as drawn, since a label's width follows its text, the font and the screen, and at rest: a label that grew
// under focus and was measured here would send the others to new sides
function useSizes() {
  const [sizes, setSizes] = useState<Record<string, Size>>({});
  // -- made once: a ref that changed with each render would measure again, and render again, without end
  const [measure] = useState(() => {
    const observer = new ResizeObserver((entries) => {
      const measured = entries.map(({ target, borderBoxSize: [{ inlineSize, blockSize }] }) => [
        // -- only the labels below are observed, and each is an HTML element
        (target as HTMLElement).dataset.label,
        { width: inlineSize, height: blockSize },
      ]);
      setSizes((known) => ({ ...known, ...Object.fromEntries(measured) }));
    });
    return (label: HTMLDivElement) => {
      observer.observe(label);
      return () => observer.unobserve(label);
    };
  });
  return { sizes, measure };
}

interface Props {
  point: SnapPoint;
  camera: Camera;
  pane: Pane;
}

export function Marks({ point, camera, pane }: Props) {
  const { level, marks, route, bounds, firstDay } = point;
  const { sizes, measure } = useSizes();
  const keyOf = ({ id }: Mark) => `${level}/${id}`;
  const shadeOf = (mark: Mark) => (mark.kind === "activity" && level !== "day" ? (mark.dayIndex - firstDay) % 3 : 0);

  // -- sides are chosen once, for the view that fits, so a label never jumps across its dot mid-gesture
  const sides = useMemo(() => {
    const labels = marks.map((mark) => sizes[keyOf(mark)]);
    if (!labels.every(Boolean)) return [];
    const fitted = fit(bounds, pane);
    return sidesOf(marks.map((mark) => screenAt(mark, fitted, pane)), labels, pane, level !== "day");
  }, [point, sizes, pane.width, pane.height, pane.insets]);

  // -- narrower than half of what is uncovered, so one side of any dot has room for it
  const maxWidth = Math.min(level === "day" ? 150 : 240, clearWidth(pane) / 2 - 14);
  const dots = marks.map((mark) => screenAt(mark, camera, pane));
  const corners = route.map((place) => screenAt(place, camera, pane));
  const boxes = sides.map((side, index) => boxBeside(dots[index], sizes[keyOf(marks[index])], side));
  // -- no side is chosen until every label is measured
  const groups = boxes.length ? groupOverlaps(dots, boxes) : [];
  const shared = groups.filter(({ members }) => members.length > 1);
  const boxAlone = (index: number) => groups.find(({ members }) => members.length === 1 && members[0] === index)?.box;

  return (
    <div className={styles.layer}>
      <svg className={styles.drawing} aria-hidden="true">
        {level === "day" && <DayLine places={corners} />}
        {level === "trip" && corners.slice(1).map((to, index) => <Leg key={index} from={corners[index]} to={to} />)}
        {marks.map((mark, index) => (
          <circle key={mark.id} className={styles.dot[shadeOf(mark)]} cx={dots[index].x} cy={dots[index].y} r={6} />
        ))}
      </svg>
      {marks.map((mark, index) => {
        const box = boxAlone(index);
        return (
          <Label
            key={keyOf(mark)}
            ref={measure}
            data-label={keyOf(mark)}
            kind={mark.kind === "city" ? "city" : level === "day" ? "pill" : "tag"}
            shade={shadeOf(mark)}
            words={wordsOf(mark, level)}
            style={{ maxWidth, ...(box ? placed(box) : { visibility: "hidden" }) }}
          />
        );
      })}
      {shared.map(({ members, box }) => {
        const count = `${members.length} ${marks[members[0]].kind === "city" ? "cities" : "activities"}`;
        const names = members.map((member) => spoken(wordsOf(marks[member], level)));
        return (
          <div
            key={members.join()}
            className={styles.shared}
            role="img"
            aria-label={`${count}: ${names.join("; ")}`}
            style={{ ...placed(box), width: box.width }}
          >
            {count}
          </div>
        );
      })}
    </div>
  );
}
