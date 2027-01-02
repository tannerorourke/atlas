/**
 * The trip on one map. It eases to the view's snap point, and reports the one that a
 * gesture leaves it close to.
 *
 * Run: npm run dev, then open '?demo'
 */

import { Button } from "@base-ui/react/button";
import { useEffect, useEffectEvent, useRef, type MouseEvent } from "react";
import type { View } from "../app/view.ts";
import { Marks } from "./Marks.tsx";
import * as styles from "./tripMap.css.ts";
import { fit, pointAt, settle, viewOf, type Pane, type Size, type SnapPoint } from "./snap.ts";
import { sizeOf, useMap } from "./useMap.ts";

const EASE_MS = 600;
// -- long enough for the next turn of a wheel or press of a button to join the gesture
const GESTURE_PAUSE_MS = 150;
// -- the zoom buttons' column, and the map's credit along the bottom
const INSETS: Pane["insets"] = { top: 0, right: 56, bottom: 24, left: 0 };

const paneOf = (size: Size): Pane => ({ ...size, insets: INSETS });

interface Props {
  points: SnapPoint[];
  view: View;
  onSettle: (view: View) => void;
}

export function TripMap({ points, view, onSettle }: Props) {
  const holder = useRef<HTMLDivElement>(null);
  // -- the page only holds a view that has a snap point
  const point = pointAt(points, view)!;
  const { map, sight, isUnloaded } = useMap(holder, (size) => fit(point.bounds, paneOf(size)));
  const isAtPoint = useRef(true);

  const cameraAtPoint = useEffectEvent(() => {
    // -- asked for only once a map stands in the element
    const { zoom, ...center } = fit(point.bounds, paneOf(sizeOf(holder.current!)));
    return { center, zoom };
  });

  // -- keyed by the view alone: a changed trip leaves the map where it is, and choosing the same entry returns to it
  useEffect(() => {
    isAtPoint.current = true;
    map?.easeTo({ ...cameraAtPoint(), duration: EASE_MS });
  }, [map, view]);

  const endGesture = useEffectEvent(() => {
    if (!sight) return;
    const settled = settle(points, sight.camera, paneOf(sight.size), point);
    if (settled) onSettle(viewOf(settled, view.dayIndex));
    else isAtPoint.current = false;
  });

  useEffect(() => {
    if (!map) return;
    let pause: ReturnType<typeof setTimeout>;
    map.on("moveend", ({ originalEvent }) => {
      clearTimeout(pause);
      // -- only a person's movement carries the event behind it
      if (originalEvent) pause = setTimeout(() => map.isMoving() || endGesture(), GESTURE_PAUSE_MS);
    });
    map.on("resize", () => {
      if (isAtPoint.current) map.jumpTo(cameraAtPoint());
    });
    // -- the map's own listeners go with it when it is removed
    return () => clearTimeout(pause);
  }, [map]);

  return (
    <>
      <div ref={holder} className={styles.background} />
      {sight && <Marks point={point} camera={sight.camera} pane={paneOf(sight.size)} />}
      {isUnloaded && (
        <p className={styles.notice} role="status">
          The map background could not be loaded.
        </p>
      )}
      {map && (
        <div className={styles.zoom}>
          <Button
            className={styles.zoomButton}
            aria-label="Zoom in"
            onClick={({ nativeEvent }: MouseEvent) => map.zoomIn({}, { originalEvent: nativeEvent })}
          >
            +
          </Button>
          <Button
            className={styles.zoomButton}
            aria-label="Zoom out"
            onClick={({ nativeEvent }: MouseEvent) => map.zoomOut({}, { originalEvent: nativeEvent })}
          >
            −
          </Button>
        </div>
      )}
    </>
  );
}
