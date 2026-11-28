"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CLOUD_EDIT_LIMIT_MESSAGE, MAX_CLOUD_EDIT_BYTES, RESOURCE_VERSION_HEADER, resourceExtension, type Resource, type WordParagraph } from "@/lib/resource-formats";

type Props = {
  resource: Resource;
  cloud: boolean;
  onCancel: () => void;
  onSaved: (resource: Resource) => void;
};

type Snapshot = { version: string } & ({ text: string } | { paragraphs: WordParagraph[] });

export default function ResourceTextEditor({ resource, cloud, onCancel, onSaved }: Props) {
  const url = `/api/recursos/${resource.id}/texto`;
  const fieldId = `resource-text-${resource.id}`;
  const isWord = resourceExtension(resource.name) === "doc";
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const paragraphs = snapshot && "paragraphs" in snapshot ? snapshot.paragraphs : null;
  const firstEditable = paragraphs?.find((paragraph) => paragraph.editable)?.index;
  const canSave = snapshot && (!paragraphs || firstEditable !== undefined);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) {
          const result = await response.json().catch(() => null);
          setError(result?.error ?? "No se pudo abrir el archivo.");
          return;
        }
        const version = response.headers.get(RESOURCE_VERSION_HEADER);
        if (!version) throw new Error("Falta la versión del archivo.");
        if (isWord) {
          setSnapshot({ paragraphs: await response.json() as WordParagraph[], version });
        } else {
          const text = new TextDecoder("utf-8", { ignoreBOM: true }).decode(await response.arrayBuffer());
          setSnapshot({ text, version });
        }
      } catch {
        if (!controller.signal.aborted) setError("No se pudo abrir el archivo.");
      }
    }
    void load();
    return () => controller.abort();
  }, [isWord, url]);

  useEffect(() => {
    if (snapshot) textareaRef.current?.focus();
  }, [snapshot]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!snapshot || !textareaRef.current || saving) return;
    let body = textareaRef.current.value;
    if (paragraphs) {
      const fields = new FormData(event.currentTarget);
      const changes = paragraphs.flatMap(({ index, text, editable }) => {
        const updated = fields.get(String(index));
        return editable && typeof updated === "string" && updated !== text ? [{ index, text: updated }] : [];
      });
      body = JSON.stringify(changes);
    }
    if (cloud && new Blob([body]).size > MAX_CLOUD_EDIT_BYTES) {
      setError(CLOUD_EDIT_LIMIT_MESSAGE);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await fetch(url, {
        method: "PUT",
        headers: { [RESOURCE_VERSION_HEADER]: snapshot.version, "Content-Type": isWord ? "application/json" : "text/plain; charset=utf-8" },
        body,
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        setError(result?.error ?? "No se pudieron guardar los cambios.");
        return;
      }
      onSaved(await response.json() as Resource);
    } catch {
      setError("No se pudieron guardar los cambios. Inténtalo de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="mt-4 rounded-control border border-line bg-base/50 p-3 sm:p-4">
      {snapshot && "text" in snapshot && (
        <>
          <label htmlFor={fieldId} className="font-medium">Contenido del archivo</label>
          <textarea
            id={fieldId}
            ref={textareaRef}
            className="field mt-2 block min-h-48 w-full resize-y px-3 py-2 font-mono text-sm leading-relaxed"
            rows={10}
            defaultValue={snapshot.text}
            readOnly={saving}
          />
        </>
      )}
      {paragraphs && (
        <fieldset className="space-y-3">
          <legend className="mb-2 font-medium">Texto del documento</legend>
          {paragraphs.map(({ index, text, editable }) => (
            <div key={index}>
              <label htmlFor={`${fieldId}-${index}`} className="text-sm text-ink-2">
                Párrafo {index}{!editable && " · Solo lectura"}
              </label>
              <textarea
                id={`${fieldId}-${index}`}
                name={String(index)}
                ref={index === firstEditable ? textareaRef : undefined}
                className="field mt-1 block w-full resize-y px-3 py-2 text-sm leading-relaxed"
                rows={Math.min(6, Math.max(2, text.split("\n").length))}
                defaultValue={text}
                readOnly={!editable || saving}
              />
            </div>
          ))}
        </fieldset>
      )}
      {!snapshot && !error && <p role="status" className="text-sm text-ink-2">Abriendo archivo…</p>}
      {error && <p role="alert" className="mt-2 text-sm text-ink">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {canSave && (
          <button type="submit" className="btn-cta" disabled={saving}>
            {saving ? "Guardando…" : "Guardar cambios"}
          </button>
        )}
        <button type="button" className="btn-ghost disabled:opacity-40" disabled={saving} onClick={onCancel}>
          {canSave ? "Cancelar" : "Cerrar"}
        </button>
      </div>
    </form>
  );
}
