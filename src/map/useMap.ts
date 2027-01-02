/**
 * The map background: MapLibre GL JS drawing OpenFreeMap's 'positron' style, and what
 * the page reads from it, its camera and whether its tiles arrive.
 *
 * Run: npm run dev, then open '?demo'
 */

import { Map as Background, setWorkerUrl, type MapOptions } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";
import type { Camera, Size } from "./snap.ts";

// -- the library looks for its worker beside its own file, which the build renames
setWorkerUrl(workerUrl);

const OPTIONS = {
  style: "https://tiles.openfreemap.org/styles/positron",
  maxZoom: 19,
  // -- the marks are drawn over a map that stays flat with north up
  dragRotate: false,
  touchPitch: false,
  attributionControl: { compact: false },
  locale: { "Map.Title": "Arrow keys pan, plus and minus zoom" },
} satisfies Partial<MapOptions>;

export interface Sight {
  camera: Camera;
  size: Size;
}

export const sizeOf = ({ clientWidth, clientHeight }: HTMLElement): Size => ({
  width: clientWidth,
  height: clientHeight,
});

// -- one object per camera, which 'useSyncExternalStore' compares by identity
function watchSight(map: Background) {
  const read = (): Sight => {
    const { lat, lng } = map.getCenter();
    return { camera: { lat, lon: lng, zoom: map.getZoom() }, size: sizeOf(map.getContainer()) };
  };
  let sight = read();
  return {
    get: () => sight,
    onChange: (listener: () => void) => {
      const follow = () => {
        sight = read();
        listener();
      };
      map.on("move", follow);
      return () => void map.off("move", follow);
    },
  };
}

interface Opened {
  map: Background;
  sight: ReturnType<typeof watchSight>;
}

const nothing = { get: () => undefined, onChange: () => () => {} };

export function useMap(holder: RefObject<HTMLDivElement | null>, cameraFor: (size: Size) => Camera) {
  const [opened, setOpened] = useState<Opened>();
  const [isUnloaded, setUnloaded] = useState(false);
  // -- the map's size where there is no background to ask for it
  const [bareSize, setBareSize] = useState<Size>();

  useEffect(() => {
    // -- the element is drawn before any effect runs
    const container = holder.current!;
    const { zoom, ...center } = cameraFor(sizeOf(container));
    let map: Background;
    try {
      map = new Background({ ...OPTIONS, container, center, zoom });
    } catch (error) {
      // -- a browser with no WebGL refuses here, and the marks still draw over the plain ground
      console.error(error);
      setUnloaded(true);
      const observer = new ResizeObserver(() => setBareSize(sizeOf(container)));
      observer.observe(container);
      return () => observer.disconnect();
    }
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();
    // -- one tile on the screen is a background; a later one that fails leaves a gap, not a blank
    let hasTile = false;
    map.on("error", ({ error }) => {
      console.error(error);
      if (!hasTile) setUnloaded(true);
    });
    map.on("sourcedata", ({ tile }) => {
      if (tile?.state !== "loaded") return;
      hasTile = true;
      setUnloaded(false);
    });
    setOpened({ map, sight: watchSight(map) });
    return () => {
      setOpened(undefined);
      map.remove();
    };
  }, []);

  // -- a store read in the frame that moves the map, so the marks never trail it
  const { get, onChange } = opened?.sight ?? nothing;
  const sight = useSyncExternalStore<Sight | undefined>(onChange, get);
  const bareSight = bareSize && { camera: cameraFor(bareSize), size: bareSize };
  return { map: opened?.map, sight: sight ?? bareSight, isUnloaded };
}
