"use client";

import { useEffect, useRef, useState } from "react";
import { IconDownload, IconEdit, IconFile, IconUpload } from "@/components/icons";
import ResourceTextEditor from "@/components/ResourceTextEditor";
import ResourceUploadForm from "@/components/ResourceUploadForm";
import ResourceAccessForm from "@/components/ResourceAccessForm";
import { uploadResourceFile } from "@/lib/resource-upload";
import {
  MAX_RESOURCE_BYTES,
  MAX_RESOURCE_MB,
  RESOURCE_ACCEPT,
  isEditableResource,
  resourceExtension,
  type Resource,
  type ResourceDetails,
} from "@/lib/resource-formats";

const dateFormat = new Intl.DateTimeFormat("es", { day: "numeric", month: "short", year: "numeric" });
const sizeFormat = new Intl.NumberFormat("es", { maximumFractionDigits: 1 });

function formatSize(size: number) {
  if (size < 1_000) return `${size} B`;
  if (size < 1_000_000) return `${sizeFormat.format(size / 1_000)} KB`;
  return `${sizeFormat.format(size / 1_000_000)} MB`;
}

export default function Recursos() {
  const inputRef = useRef<HTMLInputElement>(null);
  const uploadIds = useRef(new WeakMap<File, string>());
  const [resources, setResources] = useState<Resource[]>([]);
  const [listStatus, setListStatus] = useState<"loading" | "ready" | "locked" | "error">("loading");
  const [listError, setListError] = useState("");
  const [cloud, setCloud] = useState(false);
  const [listAttempt, setListAttempt] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [batch, setBatch] = useState<{ files: File[]; index: number } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editMessage, setEditMessage] = useState("");
  const canSelect = !batch && listStatus === "ready";

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/recursos", { signal: controller.signal })
      .then(async (response) => {
        if (response.status === 401) {
          setResources([]);
          setListStatus("locked");
          return;
        }
        if (!response.ok) {
          const data = await response.json().catch(() => null);
          throw new Error(data?.error ?? "No se pudo cargar la lista de archivos.");
        }
        const items: Resource[] = await response.json();
        setResources(items);
        setCloud(response.headers.get("X-Resource-Storage") === "supabase");
        setListStatus("ready");
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setListError(error instanceof Error ? error.message : "No se pudo cargar la lista de archivos.");
        setListStatus("error");
      });
    return () => controller.abort();
  }, [listAttempt]);

  function reloadList() {
    setListStatus("loading");
    setListAttempt((attempt) => attempt + 1);
  }

  async function signOut() {
    try {
      const response = await fetch("/api/recursos/acceso", { method: "DELETE" });
      if (!response.ok) throw new Error();
      setResources([]);
      setMessage("");
      setEditMessage("");
      setErrors([]);
      setListStatus("locked");
    } catch {
      setEditMessage("No se pudo cerrar el acceso. Inténtalo de nuevo.");
    }
  }

  function selectFiles(files: FileList | null) {
    if (!files?.length || !canSelect) return;
    const failures: string[] = [];
    const accepted: File[] = [];
    for (const file of Array.from(files)) {
      if (!resourceExtension(file.name)) {
        failures.push(`${file.name}: Formato no compatible.`);
      } else if (file.size > MAX_RESOURCE_BYTES) {
        failures.push(`${file.name}: Supera el límite de ${MAX_RESOURCE_MB} MB.`);
      } else {
        accepted.push(file);
      }
    }
    setMessage("");
    setErrors(failures);
    if (accepted.length) setBatch({ files: accepted, index: 0 });
  }

  function advance() {
    setUploadError("");
    setBatch((current) => current && current.index + 1 < current.files.length
      ? { ...current, index: current.index + 1 }
      : null);
  }

  async function upload(details: ResourceDetails) {
    if (!batch || uploading) return;
    const file = batch.files[batch.index];
    setUploading(true);
    setUploadProgress(null);
    setMessage("");
    setUploadError("");
    try {
      let connection = null;
      if (cloud) {
        const id = uploadIds.current.get(file) ?? crypto.randomUUID();
        uploadIds.current.set(file, id);
        connection = { id, progress: setUploadProgress };
      }
      const resource = await uploadResourceFile(file, details, connection);
      setResources((current) => [resource, ...current.filter((item) => item.id !== resource.id)]);
      setMessage(`Se subió «${details.title}».`);
      advance();
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "No se pudo guardar el archivo. Inténtalo de nuevo.");
    } finally {
      setUploading(false);
    }
  }

  function closeEditor(id: string) {
    setEditingId(null);
    requestAnimationFrame(() => document.getElementById(`edit-resource-${id}`)?.focus());
  }

  function saveEditedResource(updated: Resource) {
    setResources((current) => current.map((resource) => resource.id === updated.id ? updated : resource));
    setEditMessage(`Se guardaron los cambios de «${updated.details?.title ?? updated.name}».`);
    closeEditor(updated.id);
  }

  if (listStatus === "locked") {
    return (
      <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
        <h1 className="serif text-[40px] leading-tight sm:text-5xl">Recursos</h1>
        <p className="mt-2 text-ink-2">Ingresa la clave del equipo para subir y consultar documentos.</p>
        <ResourceAccessForm onAccess={reloadList} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
      <h1 className="serif text-[40px] leading-tight sm:text-5xl">Recursos</h1>
      <p className="mt-2 text-ink-2">El asistente puede consultar los archivos relevantes para una pregunta y citarlos en el chat.</p>
      {cloud && listStatus === "ready" && (
        <button type="button" className="btn-ghost mt-4 text-sm" disabled={!!batch || !!editingId} onClick={() => void signOut()}>
          Cerrar acceso a Recursos
        </button>
      )}

      <section className="card mt-7 p-4 sm:p-6" aria-label="Subir archivos">
        {batch ? (
          <ResourceUploadForm
            key={batch.index}
            file={batch.files[batch.index]}
            position={batch.index + 1}
            total={batch.files.length}
            uploading={uploading}
            progress={uploadProgress}
            error={uploadError}
            onSubmit={(details) => void upload(details)}
            onSkip={advance}
          />
        ) : (
          <div
            className={`rounded-card border border-dashed px-4 py-8 text-center transition-colors sm:py-10 ${dragging && canSelect ? "border-cta bg-cta/10" : "border-cta/30 bg-base/40"}`}
            onDragOver={(event) => {
              if (!event.dataTransfer.types.includes("Files")) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = canSelect ? "copy" : "none";
              setDragging(true);
            }}
            onDragLeave={(event) => {
              if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
                setDragging(false);
              }
            }}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              selectFiles(event.dataTransfer.files);
            }}
          >
            <span aria-hidden="true" className="mx-auto grid h-11 w-11 place-items-center rounded-control bg-cta/10 text-cta">
              <IconUpload className="h-6 w-6" />
            </span>
            <h2 className="serif mt-4 text-2xl">Subir archivos</h2>
            <p className="mt-1 text-sm text-ink-2">PDF, Markdown, TXT, PowerPoint y Word. Hasta {MAX_RESOURCE_MB} MB por archivo.</p>
            <input
              ref={inputRef}
              type="file"
              accept={RESOURCE_ACCEPT}
              multiple
              hidden
              onChange={(event) => {
                selectFiles(event.currentTarget.files);
                event.currentTarget.value = "";
              }}
            />
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button type="button" onClick={() => inputRef.current?.click()} disabled={!canSelect} className="btn-cta">
                Seleccionar archivos
              </button>
              <span className="hidden text-xs text-ink-2 sm:inline">o arrástralos aquí</span>
            </div>
          </div>
        )}

        <div role="status" className={message ? "mt-3 text-sm text-ink" : "sr-only"}>{message}</div>
        {errors.length > 0 && (
          <ul role="alert" className="mt-3 space-y-1 rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-sm wrap-anywhere text-ink">
            {errors.map((error, index) => <li key={index}>{error}</li>)}
          </ul>
        )}
      </section>

      <section className="card mt-6" aria-labelledby="uploaded-title" aria-busy={listStatus === "loading"}>
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <h2 id="uploaded-title" className="serif text-2xl">Archivos subidos</h2>
          {listStatus === "ready" && (
            <span className="text-xs text-ink-2">{resources.length} {resources.length === 1 ? "archivo" : "archivos"}</span>
          )}
        </div>

        {listStatus === "loading" && <p className="px-5 py-6 text-sm text-ink-2 sm:px-6">Cargando archivos…</p>}
        {listStatus === "error" && (
          <div className="flex flex-wrap items-center gap-3 px-5 py-4 text-sm sm:px-6">
            <p role="alert">{listError}</p>
            <button type="button" className="btn-ghost" disabled={!!batch || !!editingId} onClick={reloadList}>Reintentar</button>
          </div>
        )}
        {listStatus === "ready" && resources.length === 0 && <p className="px-5 py-6 text-sm text-ink-2 sm:px-6">Aún no hay archivos.</p>}
        <p role="status" className={editMessage ? "border-b border-line px-5 py-3 text-sm sm:px-6" : "sr-only"}>{editMessage}</p>
        {resources.length > 0 && (
          <ul className="divide-y divide-line">
            {resources.map((resource) => (
              <li key={resource.id} className="px-5 py-3.5 sm:px-6">
                <div className="flex items-center gap-3 sm:gap-4">
                  <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-control border border-line bg-surface-2 text-ink-2">
                    <IconFile className="h-[18px] w-[18px]" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="wrap-anywhere font-medium">{resource.details?.title ?? resource.name}</div>
                    {resource.details && (
                      <>
                        <p className="mt-0.5 text-xs wrap-anywhere text-ink-2">
                          {resource.details.documentType}
                          {resource.details.category && <> <span aria-hidden="true">·</span> {resource.details.category}</>}
                          {resource.details.title !== resource.name && <> <span aria-hidden="true">·</span> {resource.name}</>}
                        </p>
                        <p className="mt-1 text-sm wrap-anywhere whitespace-pre-line text-ink-2">{resource.details.description}</p>
                      </>
                    )}
                    <div className="mt-0.5 text-xs text-ink-2">
                      {formatSize(resource.size)} <span aria-hidden="true">·</span>{" "}
                      <time dateTime={resource.uploadedAt}>{dateFormat.format(new Date(resource.uploadedAt))}</time>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                    {isEditableResource(resource.name) && (
                      <button
                        id={`edit-resource-${resource.id}`}
                        type="button"
                        className="btn-ghost inline-flex items-center gap-2 text-xs disabled:opacity-40"
                        aria-label={`Editar ${resource.name}`}
                        aria-expanded={editingId === resource.id}
                        disabled={!!editingId || listStatus === "loading"}
                        onClick={() => {
                          setEditMessage("");
                          setEditingId(resource.id);
                        }}
                      >
                        <IconEdit className="h-4 w-4" />
                        <span className="hidden sm:inline">Editar</span>
                      </button>
                    )}
                    <a href={`/api/recursos/${resource.id}`} download aria-label={`Descargar ${resource.name}`} className="btn-ghost inline-flex items-center gap-2 text-xs">
                      <IconDownload className="h-4 w-4" />
                      <span className="hidden sm:inline">Descargar</span>
                    </a>
                  </div>
                </div>
                {editingId === resource.id && (
                  <ResourceTextEditor resource={resource} cloud={cloud} onCancel={() => closeEditor(resource.id)} onSaved={saveEditedResource} />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
