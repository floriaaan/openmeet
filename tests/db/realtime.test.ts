import type { RealtimeChannel } from "@supabase/supabase-js";
import { beforeAll, expect, it } from "vitest";
import { createUser, ok, service, type TestUser } from "./helpers";

let user: TestUser;
beforeAll(async () => {
  user = await createUser("Direct");
  const { data } = await user.client.auth.getSession();
  await user.client.realtime.setAuth(data.session!.access_token);
});

/** Crée une notification dès que le service se dit prêt ; vrai si elle arrive en direct. */
function arrives(whenReady: (channel: RealtimeChannel, ready: () => void) => void) {
  return new Promise<boolean>((resolve) => {
    const channel = user.client.channel(`test:${Math.random()}`);
    const end = (result: boolean) => {
      void user.client.removeChannel(channel);
      resolve(result);
    };
    channel.on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` }, () => end(true));
    whenReady(channel, async () => {
      await ok(service.from("notifications").insert({ user_id: user.id, kind: "group_accepted" }).select());
      setTimeout(() => end(false), 4_000);
    });
  });
}

// Le site attend ce message, et non « SUBSCRIBED », avant de relire ce qu'il a pu manquer (src/lib/realtime.ts).
it("rien ne se perd une fois l'écoute de la base confirmée", async () => {
  for (let i = 0; i < 5; i++) {
    const received = await arrives((channel, ready) => {
      channel.on("system", {}, ({ extension, status }) => {
        if (extension === "postgres_changes" && status === "ok") ready();
      });
      channel.subscribe();
    });
    expect(received).toBe(true);
  }
}, 40_000);
