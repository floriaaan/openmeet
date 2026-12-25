import type { RealtimeClient } from "@supabase/realtime-js";

type Access = { key: string; token: string; expiresAt: number };
type Table = { table: "messages" | "notifications"; filter: string };

let current: { viewer: string; client: Promise<RealtimeClient> } | undefined;

async function connect(): Promise<RealtimeClient> {
  let access: Access | null = null;
  const load = async () => {
    // Renouvelé une minute avant la fin ; le client redemande le jeton toutes les 25 secondes.
    if (!access || access.expiresAt * 1000 < Date.now() + 60_000) {
      const response = await fetch("/api/realtime-token");
      access = response.ok ? await response.json() : null;
    }
    return access;
  };
  const [{ RealtimeClient }, first] = await Promise.all([import("@supabase/realtime-js"), load()]);
  return new RealtimeClient(`${window.location.origin.replace(/^http/, "ws")}/realtime/v1`, {
    params: { apikey: first?.key ?? "" },
    accessToken: async () => (await load())?.token ?? null,
  });
}

/** Écoute une table en direct. La base n'envoie que les lignes que cette personne a le droit de lire. */
export function listen(
  viewer: string,
  { table, filter }: Table,
  on: { insert?: (row: Record<string, unknown>) => void; remove?: (id: number) => void; ready: (ready: boolean) => void },
): () => void {
  // Un autre compte dans le même onglet : jamais la connexion du précédent.
  if (current?.viewer !== viewer) {
    void current?.client.then((client) => client.disconnect());
    current = { viewer, client: connect() };
  }
  const { client } = current;
  let stopped = false;
  let stop = () => {};
  void client.then(async (realtime) => {
    await realtime.setAuth();
    if (stopped) return;
    const channel = realtime.channel(`${table}:${filter}:${Math.random()}`);
    if (on.insert) {
      channel.on("postgres_changes", { event: "INSERT", schema: "public", table, filter }, (change) => on.insert?.(change.new));
    }
    if (on.remove) {
      channel.on("postgres_changes", { event: "DELETE", schema: "public", table }, (change) => on.remove?.(Number(change.old.id)));
    }
    // « SUBSCRIBED » arrive avant que le service n'écoute vraiment la base : seul ce second message le confirme.
    channel.on("system", {}, ({ extension, status }) => {
      if (extension === "postgres_changes") on.ready(status === "ok");
    });
    channel.subscribe((status) => {
      if (status !== "SUBSCRIBED") on.ready(false);
    });
    stop = () => void realtime.removeChannel(channel);
  }, () => on.ready(false));
  return () => {
    stopped = true;
    stop();
  };
}
