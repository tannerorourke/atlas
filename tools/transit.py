#!/usr/bin/env python3
"""Ask Transitous how to get between two points by public transport.

Sends the two coordinates and the departure time, and nothing else, and prints
the itineraries as JSON. An empty list means Transitous found none. A failure
to reach Transitous exits with a status above 0 and prints no list.

Run, with Python 3.11 or later:
    python3 tools/transit.py --from 34.7021,135.49395 --to 34.98675,135.75915
    python3 tools/transit.py --from LAT,LON --to LAT,LON --depart 2027-01-12T09:00:00+09:00
"""

import argparse
import json
import re
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone

VERSION = "0.1.0"
USER_AGENT = f"Atlas/{VERSION} (+https://github.com/tannerorourke/atlas)"
ENDPOINT = "https://api.transitous.org/api/v1/plan"

RAIL = [
    "RAIL",
    "HIGHSPEED_RAIL",
    "LONG_DISTANCE",
    "NIGHT_RAIL",
    "REGIONAL_RAIL",
    "REGIONAL_FAST_RAIL",
    "SUBURBAN",
    "SUBWAY",
    "METRO",
    "TRAM",
    "FUNICULAR",
    "CABLE_CAR",
]
# -- Transitous's leg modes in the words of a trip's move; any other has none
MODES = dict.fromkeys(RAIL, "train") | {
    "BUS": "bus",
    "COACH": "bus",
    "FERRY": "ferry",
    "AIRPLANE": "flight",
    "ODM": "car",
    "RIDE_SHARING": "car",
    "FLEX": "car",
}


def fetch(origin: str, destination: str, depart: str) -> dict:
    query = urllib.parse.urlencode({"fromPlace": origin, "toPlace": destination, "time": depart})
    request = urllib.request.Request(f"{ENDPOINT}?{query}", headers={"User-Agent": USER_AGENT})
    # -- one request a run, after a second's wait, keeps runs in a row under 1 a second
    time.sleep(1)
    with urllib.request.urlopen(request, timeout=60) as response:
        return json.load(response)


def read(answer: dict) -> list[dict]:
    # -- timed from first boarding to last arrival: the walk at each end is left out
    found = []
    for itinerary in answer["itineraries"]:
        rides = [leg for leg in itinerary["legs"] if leg["mode"] != "WALK"]
        if not rides:
            continue
        start = datetime.fromisoformat(rides[0]["startTime"])
        end = datetime.fromisoformat(rides[-1]["endTime"])
        longest = max(rides, key=lambda leg: leg["duration"])
        found.append(
            {
                "minutes": round((end - start).total_seconds() / 60),
                "mode": MODES.get(longest["mode"]),
                "changes": len(rides) - 1,
                "legs": [
                    {
                        "mode": leg["mode"],
                        "line": leg.get("routeShortName"),
                        "from": leg["from"]["name"],
                        "to": leg["to"]["name"],
                        "minutes": round(leg["duration"] / 60),
                    }
                    for leg in rides
                ],
            }
        )
    return found


def main() -> None:
    parser = argparse.ArgumentParser(description="Public transport between two points.")
    # -- a southern latitude opens on '-' and is a value, never an option
    parser._negative_number_matcher = re.compile(r"-\d")
    parser.add_argument("--from", dest="origin", required=True, metavar="LAT,LON")
    parser.add_argument("--to", dest="destination", required=True, metavar="LAT,LON")
    parser.add_argument("--depart", metavar="TIME", help="ISO 8601 with its offset; default now")
    args = parser.parse_args()
    depart = args.depart or datetime.now(timezone.utc).isoformat(timespec="seconds")
    answer = fetch(args.origin, args.destination, depart)
    print(json.dumps(read(answer), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
