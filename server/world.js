// The Last Expedition — world server (v2.66; v2.69 larger messages for animals). A Cloudflare Worker with one Durable Object per world.
// The Durable Object is the world's record: every change a player makes to the world (a shelter built,
// a fire lit, a tree felled, something dropped) is stored in its SQLite database and sent to everyone,
// and a newcomer gets the whole record when they join. Positions and chat are passed on, not stored.
// It also picks the world keeper: the player who has been in longest, whose game runs the shared things
// (the clock now, the animals later). If the keeper leaves, the next-longest takes over.
// Deployed from the chat through the Cloudflare API; GET /world/<name>?info gives who is in a world.
import { DurableObject } from "cloudflare:workers";

const MAX_PLAYERS = 5, MAX_EDITS = 20000;
const CORS = { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json" };

export class World extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS edits (k TEXT PRIMARY KEY, kind TEXT NOT NULL, data TEXT NOT NULL, t INTEGER NOT NULL)`);
    });
    // Keep-alive pings are answered without waking the object.
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }
  players(except) {
    const out = [];
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except) continue;
      const a = ws.deserializeAttachment();
      if (a && a.id && !a.gone) out.push({ ws, ...a });
    }
    return out;
  }
  keeper(except) {
    let best = null;
    for (const p of this.players(except)) if (!best || p.since < best.since || (p.since === best.since && p.id < best.id)) best = p;
    return best ? best.id : null;
  }
  cast(text, except) {
    for (const ws of this.ctx.getWebSockets()) if (ws !== except) try { ws.send(text); } catch (e) {}
  }
  info() {
    const ps = this.players();
    return { count: ps.length, max: MAX_PLAYERS, players: ps.map(p => p.n), keeper: this.keeper() };
  }
  async fetch(request) {
    const url = new URL(request.url);
    if (url.searchParams.has("info")) return new Response(JSON.stringify(this.info()), { headers: CORS });
    if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected a WebSocket", { status: 426 });
    const id = (url.searchParams.get("id") || "").replace(/[^\w-]/g, "").slice(0, 24);
    const n = (url.searchParams.get("name") || "Explorer").slice(0, 16);
    const ver = (url.searchParams.get("ver") || "").slice(0, 12);
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    const others = this.players(server);
    if (!id || others.length >= MAX_PLAYERS) {
      server.send(JSON.stringify({ t: "nope", why: !id ? "Bad request." : "World is full (" + MAX_PLAYERS + " players)." }));
      server.close(1008, "full");
      return new Response(null, { status: 101, webSocket: client });
    }
    // The same player reconnecting replaces their old link.
    for (const p of others) if (p.id === id) try { p.ws.close(1000, "replaced"); } catch (e) {}
    server.serializeAttachment({ id, n, ver, since: Date.now() });
    const edits = this.ctx.storage.sql.exec("SELECT k, kind, data, t FROM edits").toArray().map(r => ({ k: r.k, kind: r.kind, d: JSON.parse(r.data), t: r.t }));
    server.send(JSON.stringify({ t: "welcome", you: id, keeper: this.keeper(), players: this.players(server).filter(p => p.id !== id).map(p => ({ id: p.id, n: p.n })), edits }));
    this.cast(JSON.stringify({ t: "join", id, n }), server);
    this.cast(JSON.stringify({ t: "keeper", id: this.keeper() }));
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, message) {
    if (typeof message !== "string" || message.length > 60000) return;
    const a = ws.deserializeAttachment();
    if (!a) return;
    let d;
    try { d = JSON.parse(message); } catch (e) { return; }
    if (!d || typeof d !== "object") return;
    d.id = a.id;
    // Positions, chat and (from the keeper) shared things: passed on to everyone else.
    if (d.t === "s" || d.t === "c" || d.t === "a" || d.t === "x") return this.cast(JSON.stringify(d), ws);
    // A change to the world: stored, then sent to everyone else. d.d === null removes it.
    if (d.t === "e" && typeof d.k === "string" && d.k.length <= 80 && typeof d.kind === "string" && d.kind.length <= 24) {
      const t = Date.now();
      if (d.d == null) this.ctx.storage.sql.exec("DELETE FROM edits WHERE k = ?", d.k);
      else {
        const data = JSON.stringify(d.d);
        if (data.length > 8000) return;
        this.ctx.storage.sql.exec("INSERT INTO edits (k, kind, data, t) VALUES (?, ?, ?, ?) ON CONFLICT(k) DO UPDATE SET kind = excluded.kind, data = excluded.data, t = excluded.t", d.k, d.kind, data, t);
        const n = this.ctx.storage.sql.exec("SELECT count(*) AS n FROM edits").one().n;
        if (n > MAX_EDITS) this.ctx.storage.sql.exec("DELETE FROM edits WHERE k IN (SELECT k FROM edits ORDER BY t LIMIT ?)", n - MAX_EDITS);
      }
      return this.cast(JSON.stringify({ t: "e", id: a.id, k: d.k, kind: d.kind, d: d.d ?? null }), ws);
    }
    // The world can be wiped from a developer's console: {t:'wipe'} clears every stored change.
    if (d.t === "wipe") {
      this.ctx.storage.sql.exec("DELETE FROM edits");
      return this.cast(JSON.stringify({ t: "wipe", id: a.id }));
    }
  }
  async webSocketClose(ws) { this.gone(ws); try { ws.close(1000, "bye"); } catch (e) {} }
  async webSocketError(ws) { this.gone(ws); }
  gone(ws) {
    const a = ws.deserializeAttachment();
    if (!a || !a.id || a.gone) return;
    ws.serializeAttachment({ ...a, gone: true });
    this.cast(JSON.stringify({ t: "bye", id: a.id }), ws);
    this.cast(JSON.stringify({ t: "keeper", id: this.keeper(ws) }), ws);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers: { ...CORS, "Access-Control-Allow-Methods": "GET", "Access-Control-Allow-Headers": "*" } });
    const m = url.pathname.match(/^\/world\/(\w{1,24})$/);
    if (!m) return new Response("The Last Expedition world server", { headers: { "Content-Type": "text/plain" } });
    return env.WORLD.getByName(m[1]).fetch(request);
  },
};
