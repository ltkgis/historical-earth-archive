"use client";

import { useState } from "react";
import type { MediaItem } from "@/lib/types";

type QueueRow = {
  id: string;
  media_item_id: string | null;
  kind: string;
  reason: string | null;
  reporter_note: string | null;
  title?: string;
  contributor_name?: string;
  image_url?: string;
};

export default function AdminPage() {
  const [key, setKey] = useState("");
  const [authed, setAuthed] = useState(false);
  const [error, setError] = useState("");
  const [queue, setQueue] = useState<QueueRow[]>([]);
  const [pending, setPending] = useState<MediaItem[]>([]);

  async function loadQueue() {
    const res = await fetch("/api/admin/queue");
    if (!res.ok) {
      setAuthed(false);
      return;
    }
    const data = await res.json();
    setQueue(data.queue ?? []);
    setPending(data.pending_items ?? []);
    setAuthed(true);
  }

  async function login(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ key }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Login failed");
      return;
    }
    setKey("");
    await loadQueue();
  }

  async function decide(queueId: string, decision: string) {
    const res = await fetch("/api/admin/decide", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ queue_id: queueId, decision }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Decision failed");
      return;
    }
    await loadQueue();
  }

  return (
    <main className="admin-page">
      <p><a href="/">← Back to map</a></p>
      <h1>Moderation queue</h1>
      <p className="help">The public map and contribution form stay open. Admin actions require the archive admin key.</p>
      {!authed ? (
        <form onSubmit={login}>
          <div className="field">
            <label>Admin key</label>
            <input type="password" value={key} onChange={(e) => setKey(e.target.value)} />
          </div>
          <button className="primary" type="submit">Unlock moderation</button>
          {error && <p className="error">{error}</p>}
        </form>
      ) : (
        <>
          <p className="help">{pending.length} pending submissions · {queue.length} open queue records</p>
          {error && <p className="error">{error}</p>}
          <table>
            <thead>
              <tr><th>Kind</th><th>Item</th><th>Notes</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {queue.map((row) => (
                <tr key={row.id}>
                  <td>{row.kind}</td>
                  <td>
                    {row.title || row.media_item_id}
                    <div className="help">{row.contributor_name}</div>
                    {row.image_url && <img src={row.image_url} alt="" style={{ width: 140, marginTop: 6 }} />}
                  </td>
                  <td>{row.reporter_note || row.reason}</td>
                  <td>
                    {row.kind === "submission" ? (
                      <div className="row">
                        <button className="primary" onClick={() => decide(row.id, "approve")}>Approve</button>
                        <button onClick={() => decide(row.id, "reject")}>Reject</button>
                      </div>
                    ) : (
                      <div className="row">
                        <button className="danger" onClick={() => decide(row.id, "remove")}>Remove pin</button>
                        <button onClick={() => decide(row.id, "resolve")}>Dismiss report</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </main>
  );
}
