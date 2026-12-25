"use client";

import type { Participant, Room, Track } from "livekit-client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

type Labels = Record<
  "join" | "joining" | "intro" | "mic" | "camera" | "screen" | "leave" | "you" | "sharing" | "muted" | "people" | "denied" | "lost" | "failed",
  string
>;
type Props = { join: () => Promise<{ token?: string; error?: string }>; labels: Labels };

/** L'appel, chargé seulement au clic : la page reste légère pour les autres. */
export function CallRoom({ join, labels }: Props) {
  const [room, setRoom] = useState<Room>();
  const [joining, setJoining] = useState(false);
  const [message, setMessage] = useState<string>();
  const [, redraw] = useState(0);
  const [canShare, setCanShare] = useState(false);

  // Quitter la page coupe la caméra et le micro.
  useEffect(() => () => void room?.disconnect(), [room]);

  const device = async (change: () => Promise<unknown>) => {
    setMessage(undefined);
    await change().catch(() => setMessage(labels.denied));
    redraw((n) => n + 1);
  };

  const start = async () => {
    setJoining(true);
    setMessage(undefined);
    try {
      const [{ Room, RoomEvent }, { token, error }] = await Promise.all([import("livekit-client"), join()]);
      if (!token) {
        setMessage(error);
        return;
      }
      const next = new Room({ adaptiveStream: true, dynacast: true });
      const changed = () => redraw((n) => n + 1);
      for (const event of [
        RoomEvent.ParticipantConnected, RoomEvent.ParticipantDisconnected, RoomEvent.TrackSubscribed, RoomEvent.TrackUnsubscribed,
        RoomEvent.TrackMuted, RoomEvent.TrackUnmuted, RoomEvent.LocalTrackPublished, RoomEvent.LocalTrackUnpublished,
      ] as const) {
        next.on(event, changed);
      }
      let leaving = false;
      next.on(RoomEvent.Disconnected, () => {
        if (!leaving) setMessage(labels.lost);
        setRoom(undefined);
      });
      const disconnect = next.disconnect.bind(next);
      next.disconnect = (...args) => {
        leaving = true;
        return disconnect(...args);
      };
      await next.connect(`${window.location.origin.replace(/^http/, "ws")}/livekit`, token);
      setCanShare("getDisplayMedia" in navigator.mediaDevices);
      setRoom(next);
      // Un appareil absent ou refusé n'empêche pas d'écouter et de regarder.
      await device(() => next.localParticipant.setMicrophoneEnabled(true));
      await device(() => next.localParticipant.setCameraEnabled(true));
    } catch {
      setMessage(labels.failed);
    } finally {
      setJoining(false);
    }
  };

  const notice = message && <p role="alert" className="font-semibold text-danger">{message}</p>;
  if (!room) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="text-lg">{labels.intro}</p>
        {notice}
        <Button tone="event" disabled={joining} onClick={start}>{joining ? labels.joining : labels.join}</Button>
      </div>
    );
  }
  const me = room.localParticipant;
  const people: Participant[] = [me, ...room.remoteParticipants.values()];
  return (
    <div className="flex flex-col gap-4">
      <ul aria-label={labels.people} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {people.flatMap((person) => {
          const name = person === me ? labels.you.replace("{name}", person.name ?? "") : (person.name ?? "");
          const tracks = person.getTrackPublications();
          const track = (source: string) => tracks.find((item) => item.source === source && !item.isMuted)?.track;
          const screen = track("screen_share");
          return [
            <Tile key={person.identity} name={name} video={track("camera")} audio={person === me ? undefined : track("microphone")} note={person.isMicrophoneEnabled ? undefined : labels.muted} mirrored={person === me} />,
            screen && <Tile key={`${person.identity}-screen`} name={labels.sharing.replace("{name}", person.name ?? "")} video={screen} audio={person === me ? undefined : track("screen_share_audio")} whole />,
          ];
        })}
      </ul>
      {notice}
      <div className="flex flex-wrap gap-3">
        <Toggle on={me.isMicrophoneEnabled} label={labels.mic} onClick={() => device(() => me.setMicrophoneEnabled(!me.isMicrophoneEnabled))} />
        <Toggle on={me.isCameraEnabled} label={labels.camera} onClick={() => device(() => me.setCameraEnabled(!me.isCameraEnabled))} />
        {canShare && (
          <Toggle on={me.isScreenShareEnabled} label={labels.screen} onClick={() => device(() => me.setScreenShareEnabled(!me.isScreenShareEnabled))} />
        )}
        <Button tone="danger" onClick={() => room.disconnect()}>{labels.leave}</Button>
      </div>
    </div>
  );
}

const Toggle = ({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) => (
  <Button tone={on ? "solid" : "outline"} aria-pressed={on} onClick={onClick}>{label}</Button>
);

type TileProps = { name: string; note?: string; video?: Track; audio?: Track; mirrored?: boolean; whole?: boolean };

function Tile({ name, note, video, audio, mirrored, whole }: TileProps) {
  return (
    <li className="relative flex aspect-video items-center justify-center bg-event-deep text-white">
      {video ? (
        <Media key={video.sid} track={video} className={`size-full ${whole ? "object-contain" : "object-cover"} ${mirrored ? "-scale-x-100" : ""}`} />
      ) : (
        <span aria-hidden="true" className="text-6xl font-extrabold">{name.slice(0, 1).toUpperCase()}</span>
      )}
      {audio && <Media key={audio.sid} track={audio} />}
      <span className="absolute bottom-0 left-0 max-w-full bg-event-ink px-3 py-1.5 font-semibold wrap-anywhere">
        {name}
        {note && <span className="block text-base font-normal">{note}</span>}
      </span>
    </li>
  );
}

function Media({ track, className }: { track: Track; className?: string }) {
  const ref = useRef<HTMLVideoElement & HTMLAudioElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    track.attach(element);
    return () => void track.detach(element);
  }, [track]);
  return track.kind === "video" ? <video ref={ref} playsInline muted className={className} /> : <audio ref={ref} />;
}
