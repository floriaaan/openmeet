"use client";

import { useLocale } from "next-intl";
import { useRef, useState } from "react";
import type { Place } from "@/app/api/places/route";
import { useFieldState } from "@/components/ui/action-form";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";

type Labels = Record<"address" | "addressHint" | "search" | "results" | "none" | "unavailable" | "chosen", string>;
type Props = { labels: Labels; label?: string | null; latitude?: number | null; longitude?: number | null };

/** Adresse libre, placée sur la carte quand la personne choisit un résultat. */
export function PlaceField({ labels, label, latitude, longitude }: Props) {
  const locale = useLocale();
  const input = useRef<HTMLInputElement>(null);
  const lat = useFieldState("latitude", latitude ?? "").value;
  const lon = useFieldState("longitude", longitude ?? "").value;
  const [position, setPosition] = useState({ lat: String(lat), lon: String(lon) });
  const [places, setPlaces] = useState<Place[] | "waiting" | "unavailable" | null>(null);

  const search = async () => {
    const query = input.current?.value.trim();
    if (!query) return input.current?.focus();
    setPlaces("waiting");
    const response = await fetch(`/api/places?${new URLSearchParams({ q: query, lang: locale })}`).catch(() => null);
    setPlaces(response?.ok ? await response.json() : "unavailable");
  };
  const choose = (place: Place) => {
    if (input.current) input.current.value = place.label;
    setPosition({ lat: String(place.lat), lon: String(place.lon) });
    setPlaces(null);
    input.current?.focus();
  };

  return (
    <div className="flex flex-col gap-3">
      <TextField
        ref={input}
        label={labels.address}
        hint={labels.addressHint}
        name="location_label"
        maxLength={200}
        defaultValue={label ?? ""}
        onChange={() => setPosition({ lat: "", lon: "" })}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          void search();
        }}
      />
      <input type="hidden" name="latitude" value={position.lat} />
      <input type="hidden" name="longitude" value={position.lon} />
      <Button tone="outline" className="self-start" onClick={search} disabled={places === "waiting"}>
        <Icon name="search" size={20} />
        {labels.search}
      </Button>
      <div role="status">
        {places === "unavailable" && labels.unavailable}
        {Array.isArray(places) && (places.length === 0 ? labels.none : labels.results)}
        {places === null && position.lat !== "" && (
          <span className="flex items-center gap-2 font-semibold text-group">
            <Icon name="pin" size={20} />
            {labels.chosen}
          </span>
        )}
      </div>
      {Array.isArray(places) && places.length > 0 && (
        <ul className="border-2 border-line">
          {places.map((place) => (
            <li key={`${place.lat},${place.lon}`} className="border-line not-first:border-t-2">
              <button type="button" onClick={() => choose(place)} className="min-h-12 w-full px-4 py-2 text-left hover:bg-panel">
                {place.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
