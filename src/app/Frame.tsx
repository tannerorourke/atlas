/**
 * The page's frame: the snap-point control and a heading over the list, beside the
 * map on a laptop and around it on a phone.
 *
 * Run: npm run dev, then open '?demo'
 */

import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { snapPointsOf } from "../map/snap.ts";
import { TripMap } from "../map/TripMap.tsx";
import { staysOf } from "../trip/days.ts";
import type { OpenTrip } from "../trip/open.ts";
import { useTrip } from "../trip/useTrip.ts";
import { addressOf, viewFrom } from "./address.ts";
import * as styles from "./frame.css.ts";
import { SnapControl } from "./SnapControl.tsx";

export function Frame({ open }: { open: OpenTrip }) {
  const trip = useTrip(open);
  const points = useMemo(() => snapPointsOf(trip), [trip]);
  const [view, setView] = useState(() => viewFrom(location.hash, points));
  const stays = staysOf(trip);
  // -- the stays cover every day, so the day in view is in one of them
  const stay = stays.find(({ lastDay }) => view.dayIndex <= lastDay)!;
  const heading = { trip: trip.title, stay: stay.city.name, day: `Day ${view.dayIndex + 1}` }[view.level];

  useEffect(() => history.replaceState(history.state, "", addressOf(view)), [view]);

  // -- an address typed or pasted over this one changes the hash alone, and loads nothing
  const followAddress = useEffectEvent(() => setView(viewFrom(location.hash, points)));
  useEffect(() => {
    const follow = () => followAddress();
    addEventListener("hashchange", follow);
    return () => removeEventListener("hashchange", follow);
  }, []);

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
      <section className={styles.map} aria-label="Map">
        <TripMap points={points} view={view} onSettle={setView} />
      </section>
      <section className={styles.list} aria-label="List" />
    </main>
  );
}
