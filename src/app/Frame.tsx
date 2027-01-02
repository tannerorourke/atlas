/**
 * The page's frame: the snap-point control and a heading over the list, beside the
 * map on a laptop and around it on a phone.
 *
 * Run: npm run dev, then open '?demo'
 */

import { useState } from "react";
import { staysOf } from "../trip/days.ts";
import type { OpenTrip } from "../trip/open.ts";
import { useTrip } from "../trip/useTrip.ts";
import * as styles from "./frame.css.ts";
import { SnapControl } from "./SnapControl.tsx";
import type { View } from "./view.ts";

export function Frame({ open }: { open: OpenTrip }) {
  const trip = useTrip(open);
  const [view, setView] = useState<View>({ level: "trip", dayIndex: 0 });
  const stays = staysOf(trip);
  // -- the stays cover every day, so the day in view is in one of them
  const stay = stays.find(({ lastDay }) => view.dayIndex <= lastDay)!;
  const heading = { trip: trip.title, stay: stay.city.name, day: `Day ${view.dayIndex + 1}` }[view.level];

  return (
    <main className={styles.frame}>
      <header className={styles.top}>
        <SnapControl
          trip={trip}
          stay={stays.length > 1 ? stay : undefined}
          view={view}
          onGo={(level) => setView({ ...view, level })}
        />
        <h1 className={styles.heading}>{heading}</h1>
      </header>
      <section className={styles.map} aria-label="Map" />
      <section className={styles.list} aria-label="List" />
    </main>
  );
}
