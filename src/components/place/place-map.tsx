"use client";

import { useState } from "react";
import { Button, linkClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

const TILE = 256;
const RADIUS = [-2, -1, 0, 1, 2];

type Labels = Record<"showMap" | "mapNotice" | "mapOf" | "openMap" | "zoomIn" | "zoomOut", string>;

/** Carte affichée seulement sur demande : aucune image extérieure n'est chargée avant le clic. */
export function PlaceMap({ latitude, longitude, labels }: { latitude: number; longitude: number; labels: Labels }) {
  const [zoom, setZoom] = useState(0);
  const openMap = (
    <a
      href={`https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`}
      target="_blank"
      rel="noreferrer"
      className={linkClass}
    >
      {labels.openMap}
    </a>
  );
  if (zoom === 0) {
    return (
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Button tone="outline" onClick={() => setZoom(15)}>
          <Icon name="pin" size={20} />
          {labels.showMap}
        </Button>
        {openMap}
        <p className="basis-full text-muted">{labels.mapNotice}</p>
      </div>
    );
  }
  // Position du lieu en tuiles (projection web de Mercator).
  const size = 2 ** zoom;
  const x = ((longitude + 180) / 360) * size;
  const radians = (latitude * Math.PI) / 180;
  const y = ((1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2) * size;
  const [column, row] = [Math.floor(x), Math.floor(y)];
  return (
    <div>
      <div role="img" aria-label={labels.mapOf} className="relative h-80 overflow-hidden bg-panel">
        {RADIUS.flatMap((dy) =>
          RADIUS.map((dx) => {
            if (row + dy < 0 || row + dy >= size) return null;
            return (
              // eslint-disable-next-line @next/next/no-img-element -- morceaux de carte venus de CARTO
              <img
                key={`${zoom}/${dx}/${dy}`}
                src={`https://a.basemaps.cartocdn.com/rastertiles/voyager/${zoom}/${(column + dx + size) % size}/${row + dy}.png`}
                alt=""
                width={TILE}
                height={TILE}
                referrerPolicy="no-referrer"
                className="absolute max-w-none"
                style={{
                  left: `calc(50% + ${Math.round((column + dx - x) * TILE)}px)`,
                  top: `calc(50% + ${Math.round((row + dy - y) * TILE)}px)`,
                }}
              />
            );
          }),
        )}
        <Icon name="pin" size={48} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[88%] fill-white text-event-fill" />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <Button tone="outline" onClick={() => setZoom(Math.min(18, zoom + 1))}>{labels.zoomIn}</Button>
        <Button tone="outline" onClick={() => setZoom(Math.max(3, zoom - 1))}>{labels.zoomOut}</Button>
        {openMap}
        <small className="text-base text-muted">© OpenStreetMap, © CARTO</small>
      </div>
    </div>
  );
}
