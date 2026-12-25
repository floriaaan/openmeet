import { beforeAll, describe, expect, it } from "vitest";
import { createUser, denied, ok, service, visitor, type TestUser } from "./helpers";

let owner: TestUser, member: TestUser, outsider: TestUser, admin: TestUser;
let publicGroup: { id: string; slug: string };
let privateGroup: { id: string; slug: string };
let publicEvent: { id: string; slug: string };
let privateEvent: { id: string; slug: string; is_private: boolean };

const soon = () => new Date(Date.now() + 86_400_000).toISOString();

beforeAll(async () => {
  [owner, member, outsider, admin] = await Promise.all([
    createUser("Olive Organisatrice"),
    createUser("Max Membre"),
    createUser("Eli Extérieur"),
    createUser("Ada Admin"),
  ]);
  await ok(service.from("app_admins").insert({ user_id: admin.id }).select());
  publicGroup = await ok(owner.client.from("groups").insert({ name: "Café des Amis" }).select("id, slug").single());
  privateGroup = await ok(
    owner.client.from("groups").insert({ name: "Cercle secret", is_private: true }).select("id, slug").single(),
  );
  await ok(member.client.rpc("join_group", { group_slug: publicGroup.slug }));
  await ok(member.client.rpc("join_group", { group_slug: privateGroup.slug }));
  const accept = await owner.client.rpc("accept_member", { target_group: privateGroup.id, target_user: member.id });
  expect(accept.error).toBeNull();
  publicEvent = await ok(
    owner.client.from("events").insert({ group_id: publicGroup.id, name: "Goûter", starts_at: soon() }).select("id, slug").single(),
  );
  privateEvent = await ok(
    owner.client
      .from("events")
      .insert({ group_id: privateGroup.id, name: "Réunion", starts_at: soon(), is_private: false })
      .select("id, slug, is_private")
      .single(),
  );
});

describe("ensemble des tables", () => {
  it("un visiteur ne lit que les tables publiques", async () => {
    const readable = ["categories", "profiles", "groups", "events", "alerts"];
    const tables = [
      ...readable, "profile_private", "app_admins", "group_members", "group_invites", "event_participants",
      "favorite_groups", "favorite_events", "conversations", "conversation_members", "messages", "notifications",
      "reports", "newsletter_subscriptions", "audit_log",
    ];
    // La liste ci-dessus doit rester complète : elle est comparée à ce que l'API connaît.
    const api = await fetch("http://127.0.0.1:8001/rest/v1/", {
      headers: { authorization: `Bearer ${process.env.SERVICE_ROLE_KEY}` },
    }).then((response) => response.json() as Promise<{ definitions: object }>);
    expect(Object.keys(api.definitions).sort()).toEqual([...tables].sort());
    for (const table of tables) {
      const { error } = await visitor.from(table).select("*").limit(1);
      expect(error === null, table).toBe(readable.includes(table));
    }
  });

  it("personne n'atteint les tables réservées au serveur", async () => {
    for (const { client } of [owner, admin]) {
      expect((await client.from("newsletter_subscriptions").select("*")).error).not.toBeNull();
      expect((await client.from("group_invites").select("*")).error).not.toBeNull();
      expect((await client.rpc("hit_rate_limit", { limit_key: "x", max_hits: 1, per_seconds: 1 })).error).not.toBeNull();
    }
  });
});

describe("profils", () => {
  it("un profil public ne contient ni e-mail ni téléphone", async () => {
    const profile = await ok(visitor.from("profiles").select("*").eq("id", owner.id).single());
    expect(Object.keys(profile).sort()).toEqual(["avatar_path", "bio", "created_at", "full_name", "id"]);
  });

  it("le téléphone n'est lu et modifié que par son titulaire", async () => {
    await ok(owner.client.from("profile_private").update({ phone: "+33 6 12 34 56 78" }).eq("user_id", owner.id).select());
    for (const { client } of [member, admin]) {
      expect(await denied(client.from("profile_private").select("*").eq("user_id", owner.id))).toBe(true);
      expect(await denied(client.from("profile_private").update({ phone: "0123456789" }).eq("user_id", owner.id).select())).toBe(true);
    }
  });

  it("on ne modifie pas le profil d'un autre, ni son image directement", async () => {
    expect(await denied(member.client.from("profiles").update({ full_name: "Pirate" }).eq("id", owner.id).select())).toBe(true);
    expect((await owner.client.from("profiles").update({ avatar_path: "x" }).eq("id", owner.id)).error).not.toBeNull();
  });
});

describe("admins", () => {
  it("personne ne se nomme admin", async () => {
    for (const { client, id } of [outsider, admin]) {
      expect((await client.from("app_admins").insert({ user_id: id })).error).not.toBeNull();
    }
    expect(await denied(outsider.client.from("app_admins").select("*"))).toBe(true);
    expect((await outsider.client.rpc("admin_stats")).error?.code).toBe("PT403");
    expect((await outsider.client.rpc("admin_open_group", { target_group: privateGroup.id })).error?.code).toBe("PT403");
  });

  it("l'admin lit un groupe privé seulement après une ouverture tracée", async () => {
    expect(await denied(admin.client.from("groups").select("*").eq("id", privateGroup.id))).toBe(true);
    expect(await ok(admin.client.rpc("admin_open_group", { target_group: privateGroup.id }))).toBe(privateGroup.slug);
    expect(await ok(admin.client.from("groups").select("id").eq("id", privateGroup.id))).toHaveLength(1);
    const log = await ok(admin.client.from("audit_log").select("*").eq("target_id", privateGroup.id));
    expect(log).toMatchObject([{ actor_id: admin.id, action: "open", target_table: "groups" }]);
    expect(await denied(outsider.client.from("audit_log").select("*"))).toBe(true);
  });

  it("une modération laisse une trace", async () => {
    await ok(admin.client.from("events").update({ description: "modéré" }).eq("id", publicEvent.id).select("id"));
    const log = await ok(admin.client.from("audit_log").select("*").eq("target_id", publicEvent.id));
    expect(log).toMatchObject([{ actor_id: admin.id, action: "update", target_table: "events" }]);
  });

  it("participer comme tout le monde ne remplit pas le journal", async () => {
    await ok(admin.client.rpc("join_group", { group_slug: publicGroup.slug }));
    const count = async () =>
      (await ok(service.from("audit_log").select("id").eq("actor_id", admin.id).in("target_id", [publicGroup.id, publicEvent.id]))).length;
    const before = await count();
    expect((await admin.client.from("event_participants").insert({ event_id: publicEvent.id })).error).toBeNull();
    await ok(admin.client.from("event_participants").delete().eq("event_id", publicEvent.id).eq("user_id", admin.id).select());
    expect((await admin.client.rpc("leave_group", { target_group: publicGroup.id })).error).toBeNull();
    expect(await count()).toBe(before);
  });

  it("les chiffres viennent de la base", async () => {
    const stats = (await ok(admin.client.rpc("admin_stats"))) as { users: number; signups_by_week: unknown[] };
    expect(stats.users).toBeGreaterThanOrEqual(4);
    expect(stats.signups_by_week).toHaveLength(12);
  });

  it("le dernier admin ne peut pas disparaître", async () => {
    const { count } = await service.from("app_admins").select("*", { count: "exact", head: true });
    if (count === 1) expect((await admin.client.rpc("delete_my_account")).error?.code).toBe("PT409");
  });
});

describe("groupes", () => {
  it("les adresses gardent les lettres accentuées et évitent les pages du site", async () => {
    expect(publicGroup.slug).toMatch(/^cafe-des-amis(-[0-9a-f]{6})?$/);
    const reserved = await ok(owner.client.from("groups").insert({ name: "Create" }).select("slug").single());
    expect(reserved.slug).toMatch(/^create-[0-9a-f]{6}$/);
    const nonLatin = await ok(owner.client.from("groups").insert({ name: "日本語" }).select("slug").single());
    expect(nonLatin.slug.length).toBeGreaterThan(3);
    expect(privateGroup.slug).toMatch(/^[0-9a-f]{32}$/);
  });

  it("la personne qui crée un groupe privé en est membre", async () => {
    const mine = await ok(owner.client.from("group_members").select("role, status").eq("group_id", privateGroup.id).eq("user_id", owner.id));
    expect(mine).toEqual([{ role: "organizer", status: "active" }]);
  });

  it("un groupe privé est invisible hors de ses membres, sauf son nom par son lien", async () => {
    expect(await denied(visitor.from("groups").select("*").eq("id", privateGroup.id))).toBe(true);
    expect(await denied(outsider.client.from("groups").select("*").eq("id", privateGroup.id))).toBe(true);
    expect(await ok(member.client.from("groups").select("id").eq("id", privateGroup.id))).toHaveLength(1);
    expect(await ok(visitor.rpc("group_teaser", { group_slug: privateGroup.slug }))).toEqual([{ name: "Cercle secret", my_status: null }]);
    expect(await ok(visitor.rpc("groups_nearby", { lat: 0, lon: 0, radius_km: 30000 }))).not.toContainEqual(
      expect.objectContaining({ id: privateGroup.id }),
    );
  });

  it("seul un organisateur modifie, seul le propriétaire supprime", async () => {
    for (const { client } of [member, outsider]) {
      expect(await denied(client.from("groups").update({ name: "Pris" }).eq("id", publicGroup.id).select())).toBe(true);
      expect(await denied(client.from("groups").delete().eq("id", publicGroup.id).select())).toBe(true);
    }
    await ok(owner.client.from("groups").update({ description: "Bienvenue" }).eq("id", publicGroup.id).select());
  });

  it("le propriétaire, l'adresse et les compteurs ne se modifient pas", async () => {
    for (const change of [{ owner_id: member.id }, { slug: "vole" }, { member_count: 999 }]) {
      expect((await owner.client.from("groups").update(change).eq("id", publicGroup.id)).error).not.toBeNull();
    }
    expect((await outsider.client.from("groups").insert({ name: "Faux", owner_id: owner.id })).error).not.toBeNull();
  });

  it("rejoindre un groupe privé demande un accord", async () => {
    expect(await ok(outsider.client.rpc("join_group", { group_slug: privateGroup.slug }))).toBe("pending");
    expect(await denied(outsider.client.from("groups").select("*").eq("id", privateGroup.id))).toBe(true);
    expect((await outsider.client.rpc("accept_member", { target_group: privateGroup.id, target_user: outsider.id })).error?.code).toBe("PT403");
    expect((await member.client.rpc("accept_member", { target_group: privateGroup.id, target_user: outsider.id })).error?.code).toBe("PT403");
    expect(await denied(member.client.from("group_members").select("*").eq("user_id", outsider.id).eq("group_id", privateGroup.id))).toBe(true);
    await owner.client.rpc("remove_member", { target_group: privateGroup.id, target_user: outsider.id });
  });

  it("un lien d'invitation donne l'accès, un faux non", async () => {
    const guest = await createUser("Ines Invitée");
    expect((await member.client.rpc("create_invite", { target_group: privateGroup.id })).error?.code).toBe("PT403");
    const token = await ok(owner.client.rpc("create_invite", { target_group: privateGroup.id }));
    expect((await guest.client.rpc("accept_invite", { token: "faux" })).error?.code).toBe("PT404");
    expect(await ok(guest.client.rpc("accept_invite", { token }))).toBe(privateGroup.slug);
    expect(await ok(guest.client.from("groups").select("id").eq("id", privateGroup.id))).toHaveLength(1);
    await service.from("group_invites").update({ expires_at: new Date(0).toISOString() }).eq("group_id", privateGroup.id);
    expect((await outsider.client.rpc("accept_invite", { token })).error?.code).toBe("PT404");
  });

  it("retirer quelqu'un, ou annuler les liens, ferme les invitations", async () => {
    const [guest, second] = await Promise.all([createUser("Gil Retiré"), createUser("Sam Second")]);
    const invite = () => ok(owner.client.rpc("create_invite", { target_group: privateGroup.id }));
    const token = await invite();
    await ok(guest.client.rpc("accept_invite", { token }));
    // Un organisateur rétrogradé, puis parti, ne laisse aucun lien actif.
    const role = (new_role: string) => owner.client.rpc("set_member_role", { target_group: privateGroup.id, target_user: guest.id, new_role });
    expect((await role("organizer")).error).toBeNull();
    const own = await ok(guest.client.rpc("create_invite", { target_group: privateGroup.id }));
    expect((await role("member")).error).toBeNull();
    expect((await second.client.rpc("accept_invite", { token: own })).error?.code).toBe("PT404");
    expect((await owner.client.rpc("remove_member", { target_group: privateGroup.id, target_user: guest.id })).error).toBeNull();
    expect((await guest.client.rpc("accept_invite", { token })).error?.code).toBe("PT404");
    const other = await invite();
    expect((await member.client.rpc("revoke_invites", { target_group: privateGroup.id })).error?.code).toBe("PT403");
    expect((await owner.client.rpc("revoke_invites", { target_group: privateGroup.id })).error).toBeNull();
    expect((await second.client.rpc("accept_invite", { token: other })).error?.code).toBe("PT404");
  });

  it("personne n'écrit directement dans la liste des membres", async () => {
    expect((await outsider.client.from("group_members").insert({ group_id: privateGroup.id, user_id: outsider.id })).error).not.toBeNull();
    expect((await member.client.from("group_members").update({ role: "organizer" }).eq("user_id", member.id)).error).not.toBeNull();
    expect((await member.client.rpc("set_member_role", { target_group: publicGroup.id, target_user: member.id, new_role: "organizer" })).error?.code).toBe("PT403");
  });

  it("le propriétaire ne peut ni partir ni être exclu", async () => {
    expect((await owner.client.rpc("leave_group", { target_group: publicGroup.id })).error?.code).toBe("PT409");
    expect((await owner.client.rpc("remove_member", { target_group: publicGroup.id, target_user: owner.id })).error?.code).toBe("PT409");
  });
});

describe("événements", () => {
  it("un événement de groupe privé est toujours privé", async () => {
    expect(privateEvent.is_private).toBe(true);
    const forced = await ok(owner.client.from("events").update({ is_private: false }).eq("id", privateEvent.id).select("is_private").single());
    expect(forced.is_private).toBe(true);
  });

  it("rendre un groupe privé rend ses événements privés", async () => {
    const group = await ok(owner.client.from("groups").insert({ name: "Bascule" }).select("id").single());
    const event = await ok(owner.client.from("events").insert({ group_id: group.id, name: "Avant", starts_at: soon() }).select("id").single());
    await ok(owner.client.from("groups").update({ is_private: true }).eq("id", group.id).select());
    expect(await denied(visitor.from("events").select("*").eq("id", event.id))).toBe(true);
  });

  it("un événement devenu privé ne garde que les inscrits du groupe", async () => {
    const group = await ok(owner.client.from("groups").insert({ name: "Fermeture" }).select("id, slug").single());
    const event = await ok(owner.client.from("events").insert({ group_id: group.id, name: "Avant", starts_at: soon() }).select("id").single());
    await ok(member.client.rpc("join_group", { group_slug: group.slug }));
    for (const { client } of [member, outsider]) expect((await client.from("event_participants").insert({ event_id: event.id })).error).toBeNull();
    await ok(owner.client.from("groups").update({ is_private: true }).eq("id", group.id).select());
    expect(await ok(service.from("event_participants").select("user_id").eq("event_id", event.id).neq("user_id", owner.id))).toEqual([{ user_id: member.id }]);
  });

  it("un événement créé pendant que le groupe devient privé est privé lui aussi", async () => {
    const group = await ok(owner.client.from("groups").insert({ name: "Course" }).select("id").single());
    await Promise.all([
      ...Array.from({ length: 6 }, (_, n) =>
        ok(owner.client.from("events").insert({ group_id: group.id, name: `Pendant ${n}`, starts_at: soon() }).select("id"))),
      ok(owner.client.from("groups").update({ is_private: true }).eq("id", group.id).select()),
    ]);
    expect(await ok(service.from("events").select("id").eq("group_id", group.id).eq("is_private", false))).toEqual([]);
  });

  it("un événement privé n'est lu que par les membres du groupe", async () => {
    for (const client of [visitor, outsider.client]) {
      expect(await denied(client.from("events").select("*").eq("id", privateEvent.id))).toBe(true);
    }
    expect(await ok(member.client.from("events").select("id").eq("id", privateEvent.id))).toHaveLength(1);
  });

  it("seul un organisateur crée, modifie et supprime", async () => {
    expect((await member.client.from("events").insert({ group_id: publicGroup.id, name: "Intrus", starts_at: soon() })).error).not.toBeNull();
    expect(await denied(member.client.from("events").update({ name: "Pris" }).eq("id", publicEvent.id).select())).toBe(true);
    expect(await denied(member.client.from("events").delete().eq("id", publicEvent.id).select())).toBe(true);
    expect((await owner.client.from("events").update({ group_id: privateGroup.id }).eq("id", publicEvent.id)).error).not.toBeNull();
  });

  it("les valeurs dangereuses ou absurdes sont refusées", async () => {
    const base = { group_id: publicGroup.id, name: "Test", starts_at: soon() };
    for (const bad of [
      { external_url: "javascript:alert(1)" }, { external_url: "http://exemple.fr" }, { time_zone: "Mars/Olympus" },
      { ends_at: new Date(0).toISOString() }, { name: "x" }, { latitude: 200, longitude: 0 }, { latitude: 10 },
      { attachment_path: "../secret" },
    ]) {
      expect((await owner.client.from("events").insert({ ...base, ...bad })).error, JSON.stringify(bad)).not.toBeNull();
    }
  });

  it("participer prévient l'hôte, se retirer efface l'avis", async () => {
    await ok(outsider.client.from("event_participants").insert({ event_id: publicEvent.id }).select());
    const seen = () => ok(owner.client.from("notifications").select("kind, actor_id").eq("event_id", publicEvent.id));
    expect(await seen()).toEqual([{ kind: "event_participation", actor_id: outsider.id }]);
    expect((await ok(visitor.from("events").select("participant_count").eq("id", publicEvent.id).single())).participant_count).toBe(1);
    expect((await visitor.from("event_participants").select("*")).error).not.toBeNull();
    await ok(outsider.client.from("event_participants").delete().eq("event_id", publicEvent.id).select());
    expect(await seen()).toEqual([]);
  });

  it("on ne participe ni à la place d'un autre, ni à un événement privé inaccessible", async () => {
    expect((await outsider.client.from("event_participants").insert({ event_id: publicEvent.id, user_id: member.id })).error).not.toBeNull();
    expect((await outsider.client.from("event_participants").insert({ event_id: privateEvent.id })).error).not.toBeNull();
    expect((await outsider.client.from("favorite_events").insert({ event_id: privateEvent.id })).error).not.toBeNull();
  });

  it("quitter un groupe privé retire de ses événements", async () => {
    const guest = await createUser("Pat Passage");
    const token = await ok(owner.client.rpc("create_invite", { target_group: privateGroup.id }));
    await ok(guest.client.rpc("accept_invite", { token }));
    await ok(guest.client.from("event_participants").insert({ event_id: privateEvent.id }).select());
    await guest.client.rpc("leave_group", { target_group: privateGroup.id });
    expect(await ok(service.from("event_participants").select("*").eq("user_id", guest.id))).toEqual([]);
  });
});

describe("favoris", () => {
  it("chacun les siens", async () => {
    await ok(member.client.from("favorite_groups").insert({ group_id: publicGroup.id }).select());
    expect(await denied(owner.client.from("favorite_groups").select("*").eq("user_id", member.id))).toBe(true);
    expect((await outsider.client.from("favorite_groups").insert({ group_id: privateGroup.id })).error).not.toBeNull();
  });
});

describe("discussion", () => {
  let conversation: string;

  beforeAll(async () => {
    conversation = await ok(owner.client.rpc("start_conversation", { member_ids: [member.id], first_message: "Bonjour" }));
  });

  it("on n'écrit qu'aux personnes d'un groupe commun", async () => {
    const stranger = await createUser("Sam Solitaire");
    const refused = await stranger.client.rpc("start_conversation", { member_ids: [owner.id], first_message: "Pub" });
    expect(refused.error?.code).toBe("PT403");
    expect(await ok(stranger.client.rpc("search_contacts", { search: "olive" }))).toEqual([]);
    expect(await ok(member.client.rpc("search_contacts", { search: "olive" }))).toContainEqual(expect.objectContaining({ id: owner.id }));
    expect(await ok(member.client.rpc("search_contacts", { search: "%%" }))).toEqual([]);
  });

  it("seuls les participants lisent, admin compris", async () => {
    expect(await ok(member.client.from("messages").select("content").eq("conversation_id", conversation))).toEqual([{ content: "Bonjour" }]);
    for (const { client } of [outsider, admin]) {
      expect(await denied(client.from("messages").select("*").eq("conversation_id", conversation))).toBe(true);
      expect(await denied(client.from("conversations").select("*").eq("id", conversation))).toBe(true);
      expect(await denied(client.from("conversation_members").select("*").eq("conversation_id", conversation))).toBe(true);
      expect((await client.from("messages").insert({ conversation_id: conversation, content: "Coucou" })).error).not.toBeNull();
    }
  });

  it("on n'écrit pas au nom d'un autre, on ne réécrit pas l'historique", async () => {
    expect((await member.client.from("messages").insert({ conversation_id: conversation, content: "x", sender_id: owner.id })).error).not.toBeNull();
    expect((await owner.client.from("messages").update({ content: "x" }).eq("conversation_id", conversation)).error).not.toBeNull();
    expect(await denied(member.client.from("messages").delete().eq("sender_id", owner.id).select())).toBe(true);
  });

  it("deux envois simultanés sont tous les deux gardés", async () => {
    await Promise.all(
      [owner, member].flatMap(({ client }) =>
        [1, 2, 3].map((n) => ok(client.from("messages").insert({ conversation_id: conversation, content: `n°${n}` }).select())),
      ),
    );
    expect(await ok(owner.client.from("messages").select("id").eq("conversation_id", conversation))).toHaveLength(7);
    const unread = await ok(member.client.from("notifications").select("id").eq("conversation_id", conversation));
    expect(unread).toHaveLength(1);
  });

  it("seul le créateur ajoute, et l'ancien historique reste caché au nouveau", async () => {
    await ok(outsider.client.rpc("join_group", { group_slug: publicGroup.slug }));
    const add = (client: TestUser["client"]) => client.rpc("add_conversation_member", { target_conversation: conversation, target_user: outsider.id });
    expect((await add(member.client)).error?.code).toBe("PT403");
    expect((await add(owner.client)).error).toBeNull();
    expect(await ok(outsider.client.from("messages").select("*").eq("conversation_id", conversation))).toEqual([]);
    await outsider.client.rpc("leave_conversation", { target_conversation: conversation });
    expect((await outsider.client.from("messages").insert({ conversation_id: conversation, content: "encore" })).error).not.toBeNull();
  });

  it("un message signalé est visible de l'admin, et lui seul", async () => {
    const [message] = await ok(member.client.from("messages").select("id").eq("conversation_id", conversation).order("id").limit(1));
    const signal = { message_id: message!.id, reason: "harassment" };
    expect((await outsider.client.from("reports").insert(signal)).error).not.toBeNull();
    expect((await member.client.from("reports").insert(signal)).error).toBeNull();
    expect(await ok(admin.client.from("reports").select("message_excerpt, reported_user_id").eq("message_id", message!.id))).toEqual([
      { message_excerpt: "Bonjour", reported_user_id: owner.id },
    ]);
    for (const { client } of [owner, member]) expect(await denied(client.from("reports").select("*"))).toBe(true);
  });

  it("sans groupe commun, on n'écrit plus ; une discussion vide est effacée", async () => {
    const friend = await createUser("Zoé Partie");
    await ok(friend.client.rpc("join_group", { group_slug: publicGroup.slug }));
    const id = await ok(friend.client.rpc("start_conversation", { member_ids: [member.id], first_message: "Salut" }));
    const write = () => friend.client.from("messages").insert({ conversation_id: id, content: "encore" });
    expect((await write()).error).toBeNull();
    await friend.client.rpc("leave_group", { target_group: publicGroup.id });
    expect((await write()).error?.code).toBe("42501");
    const left = () => ok(service.from("messages").select("id").eq("conversation_id", id));
    await friend.client.rpc("leave_conversation", { target_conversation: id });
    expect(await left()).toHaveLength(2);
    const waiting = () => ok(service.from("notifications").select("id").eq("conversation_id", id));
    expect(await waiting()).toHaveLength(1);
    await member.client.rpc("leave_conversation", { target_conversation: id });
    expect(await left()).toEqual([]);
    expect(await waiting()).toEqual([]);
  });

  it("trop de messages d'un coup sont refusés", async () => {
    const results = await Promise.all(
      Array.from({ length: 45 }, () => owner.client.from("messages").insert({ conversation_id: conversation, content: "spam" })),
    );
    expect(results.some(({ error }) => error?.code === "PT429")).toBe(true);
  });
});

describe("notifications et annonces", () => {
  it("personne ne fabrique une notification", async () => {
    expect((await outsider.client.from("notifications").insert({ user_id: owner.id, kind: "message" })).error).not.toBeNull();
    expect(await denied(outsider.client.from("notifications").select("*").eq("user_id", owner.id))).toBe(true);
    expect((await owner.client.from("notifications").update({ user_id: member.id }).eq("user_id", owner.id)).error).not.toBeNull();
  });

  it("seuls les admins publient une annonce, une annonce inactive est cachée", async () => {
    expect((await owner.client.from("alerts").insert({ title: "Faux" })).error).not.toBeNull();
    const alert = await ok(admin.client.from("alerts").insert({ title: "Travaux", is_active: false }).select("id").single());
    expect(await denied(visitor.from("alerts").select("*").eq("id", alert.id))).toBe(true);
  });
});

describe("fichiers", () => {
  it("un utilisateur n'écrit ni ne lit directement dans le stockage", async () => {
    for (const bucket of ["avatars", "events"]) {
      const upload = await owner.client.storage.from(bucket).upload(`${owner.id}/x.webp`, new Blob(["x"], { type: "image/webp" }));
      expect(upload.error, bucket).not.toBeNull();
    }
    const path = `${privateEvent.id}/doc.pdf`;
    expect((await service.storage.from("events").upload(path, new Blob(["pdf"], { type: "application/pdf" }))).error).toBeNull();
    expect((await owner.client.storage.from("events").download(path)).error).not.toBeNull();
  });
});

describe("suppression de compte", () => {
  it("un groupe avec un autre organisateur survit, les autres disparaissent", async () => {
    const leaving = await createUser("Lou Partante");
    const kept = await ok(leaving.client.from("groups").insert({ name: "Transmis" }).select("id, slug").single());
    const lost = await ok(leaving.client.from("groups").insert({ name: "Seul" }).select("id").single());
    await ok(member.client.rpc("join_group", { group_slug: kept.slug }));
    await leaving.client.rpc("set_member_role", { target_group: kept.id, target_user: member.id, new_role: "organizer" });
    expect((await leaving.client.rpc("delete_my_account")).error).toBeNull();
    expect(await ok(service.from("groups").select("owner_id").eq("id", kept.id))).toEqual([{ owner_id: member.id }]);
    expect(await ok(service.from("groups").select("id").eq("id", lost.id))).toEqual([]);
    expect(await ok(service.from("profiles").select("id").eq("id", leaving.id))).toEqual([]);
  });
});

describe("liste des discussions", () => {
  it("ne montre que les siennes, et le dernier message depuis son arrivée", async () => {
    const [a, b, c] = await Promise.all([createUser("Ada"), createUser("Bob"), createUser("Cléo")]);
    const group = await ok(a.client.from("groups").insert({ name: "Discussion" }).select("id, slug").single());
    await ok(b.client.rpc("join_group", { group_slug: group.slug }));
    const id = await ok(a.client.rpc("start_conversation", { member_ids: [b.id], first_message: "Bonjour" }));
    const again = await ok(b.client.rpc("start_conversation", { member_ids: [a.id], first_message: "Re" }));
    expect(again).toBe(id);
    const list = (await ok(b.client.rpc("my_conversations"))) as { last_message: string; members: { id: string }[] }[];
    expect(list).toHaveLength(1);
    expect(list[0]!.last_message).toBe("Re");
    expect(list[0]!.members.map((person) => person.id)).toEqual([a.id]);
    expect(await ok(c.client.rpc("my_conversations"))).toEqual([]);
    expect(await denied(visitor.rpc("my_conversations"))).toBe(true);
  });
});

describe("file d'attente de la recherche", () => {
  it("est réservée au serveur du site", async () => {
    for (const client of [visitor, owner.client]) {
      expect(await denied(client.rpc("search_changes", { max_items: 1 }))).toBe(true);
      expect(await denied(client.rpc("search_done", { done: [1] }))).toBe(true);
      expect(await denied(client.rpc("search_queue_everything"))).toBe(true);
    }
  });
});

describe("fonctions d'administration", () => {
  it("refusent toute personne qui n'est pas admin", async () => {
    for (const { rpc } of [visitor, member.client].map((client) => ({ rpc: client.rpc.bind(client) }))) {
      expect(await denied(rpc("admin_reports"))).toBe(true);
      expect(await denied(rpc("admin_open_report", { report: 1 }))).toBe(true);
      expect((await rpc("admin_add", { email: member.email })).error).not.toBeNull();
      expect((await rpc("admin_remove", { target: admin.id })).error).not.toBeNull();
      expect((await rpc("admin_delete_user", { target: owner.id })).error).not.toBeNull();
    }
    expect((await service.from("app_admins").select().eq("user_id", member.id)).data).toEqual([]);
    expect((await service.from("profiles").select("id").eq("id", owner.id)).data).toHaveLength(1);
  });

  it("nomment, retirent et effacent, avec une trace", async () => {
    const [second, target] = await Promise.all([createUser("Ève"), createUser("Spam")]);
    expect((await admin.client.rpc("admin_add", { email: second.email.toUpperCase() })).error).toBeNull();
    expect(await ok(second.client.from("app_admins").select("user_id").eq("user_id", second.id))).toHaveLength(1);
    // Un admin ne peut pas effacer un autre admin d'un seul geste.
    expect((await admin.client.rpc("admin_delete_user", { target: second.id })).error).not.toBeNull();
    expect((await admin.client.rpc("admin_remove", { target: second.id })).error).toBeNull();
    expect(await denied(second.client.rpc("admin_reports"))).toBe(true);
    expect((await admin.client.rpc("admin_delete_user", { target: target.id })).error).toBeNull();
    expect((await service.from("profiles").select("id").eq("id", target.id)).data).toEqual([]);
    const trace = await ok(service.from("audit_log").select("action").eq("actor_id", admin.id).in("target_id", [second.id, target.id]).order("id"));
    expect(trace.map(({ action }) => action)).toEqual(["add", "remove", "delete"]);
  });
});
