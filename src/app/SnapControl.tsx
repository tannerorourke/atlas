/**
 * The snap-point control: the trip, the stay in view and the day, each named by
 * where it goes. A trip with one stay has no stay entry, since it would repeat the
 * trip.
 *
 * Run: npm run dev, then open '?demo'
 */

import { Button } from "@base-ui/react/button";
import { dateOf, type Stay } from "../trip/days.ts";
import type { Trip } from "../trip/types.ts";
import * as styles from "./snapControl.css.ts";
import type { View } from "./view.ts";

interface Entry {
  level: View["level"];
  label: string;
  name?: string;
}

interface Props {
  trip: Trip;
  stay?: Stay;
  view: View;
  onGo: (level: View["level"]) => void;
}

export function SnapControl({ trip, stay, view, onGo }: Props) {
  const entries: Entry[] = [
    { level: "trip", label: "Whole trip", name: trip.destination },
    ...(stay ? [{ level: "stay" as const, label: "City", name: stay.city.name }] : []),
    { level: "day", label: `Day ${view.dayIndex + 1}`, name: dateOf(trip, view.dayIndex) },
  ];

  return (
    <nav className={styles.control} aria-label="Go to">
      {entries.map(({ level, label, name }) => (
        <Button
          key={level}
          className={styles.entry}
          aria-current={level === view.level ? "true" : undefined}
          onClick={() => onGo(level)}
        >
          {name && <span className={styles.label}>{label}</span>}
          <span className={styles.name}>{name || label}</span>
        </Button>
      ))}
    </nav>
  );
}
