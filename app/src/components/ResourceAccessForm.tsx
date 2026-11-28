"use client";

import { useState, type FormEvent } from "react";

export default function ResourceAccessForm({ onAccess }: { onAccess: () => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get("password");
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/recursos/acceso", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error ?? "No se pudo abrir Recursos.");
      }
      onAccess();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo abrir Recursos.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="card mt-7 max-w-md p-5">
      <label htmlFor="resource-password" className="block font-medium">Clave de Recursos</label>
      <input id="resource-password" name="password" type="password" autoComplete="current-password"
        className="field mt-2 w-full px-3 py-2.5 text-sm" required maxLength={512} />
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
      <button type="submit" disabled={loading} className="btn-cta mt-4">
        {loading ? "Abriendo…" : "Abrir Recursos"}
      </button>
    </form>
  );
}
