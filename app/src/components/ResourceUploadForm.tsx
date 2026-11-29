"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { IconFile } from "./icons";
import {
  parseResourceDetails,
  RESOURCE_DESCRIPTION_LIMIT,
  RESOURCE_DOCUMENT_TYPES,
  RESOURCE_TAG_LIMIT,
  RESOURCE_TAG_SUGGESTIONS,
  RESOURCE_TITLE_LIMIT,
  type ResourceDetails,
} from "@/lib/resource-formats";

type Props = {
  file: File;
  position: number;
  total: number;
  uploading: boolean;
  progress: number | null;
  error: string;
  onSubmit: (details: ResourceDetails) => void;
  onSkip: () => void;
};

const fieldClass = "field mt-1.5 block w-full px-3 py-2.5 text-sm";

export default function ResourceUploadForm({ file, position, total, uploading, progress, error, onSubmit, onSkip }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [validation, setValidation] = useState("");

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (uploading) return;
    const details = parseResourceDetails(Object.fromEntries(new FormData(event.currentTarget)));
    if (!details) {
      setValidation("Completa los campos obligatorios de la ficha.");
      return;
    }
    setValidation("");
    onSubmit(details);
  }

  return (
    <form onSubmit={submit} aria-labelledby="resource-form-title" className="p-1 sm:p-2">
      <div className="mb-5 flex items-start gap-3 border-b border-line pb-4">
        <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-cta/10 text-cta">
          <IconFile className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="resource-form-title" ref={headingRef} tabIndex={-1} className="serif text-2xl">Ficha del recurso</h2>
          <p className="mt-1 text-xs wrap-anywhere text-ink-2">{file.name}</p>
        </div>
        {total > 1 && <p className="shrink-0 pt-1 text-xs text-ink-2">Archivo {position} de {total}</p>}
      </div>

      <fieldset disabled={uploading} className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="resource-title" className="font-medium">Título</label>
          <input id="resource-title" name="title" className={fieldClass} defaultValue={file.name.slice(0, file.name.lastIndexOf(".")).slice(0, RESOURCE_TITLE_LIMIT)} maxLength={RESOURCE_TITLE_LIMIT} required />
        </div>
        <div>
          <label htmlFor="resource-type" className="font-medium">Tipo de documento</label>
          <select id="resource-type" name="documentType" className={fieldClass} defaultValue="" required>
            <option value="" disabled>Selecciona un tipo</option>
            {RESOURCE_DOCUMENT_TYPES.map((type) => <option key={type}>{type}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="resource-description" className="font-medium">Descripción y cuándo consultarlo</label>
          <textarea id="resource-description" name="description" className={`${fieldClass} min-h-20 resize-y`} rows={3} maxLength={RESOURCE_DESCRIPTION_LIMIT} placeholder="Ej. Incluye las políticas de viáticos y los documentos necesarios para pedir un reembolso." required />
        </div>
        <div>
          <label htmlFor="resource-tag" className="font-medium">Etiqueta</label>
          <input id="resource-tag" name="tag" className={fieldClass} list="resource-tag-suggestions" maxLength={RESOURCE_TAG_LIMIT} placeholder="Ej. Viáticos" required />
          <datalist id="resource-tag-suggestions">
            {RESOURCE_TAG_SUGGESTIONS.map((tag) => <option key={tag} value={tag} />)}
          </datalist>
        </div>
      </fieldset>

      {(validation || error) && <p role="alert" className="mt-4 rounded-control border border-danger/30 bg-danger/10 px-3 py-2 text-sm">{validation || error}</p>}
      {uploading && progress !== null && (
        <progress aria-label="Progreso de la carga" className="mt-4 block h-2 w-full accent-cta" max={100} value={progress} />
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="submit" className="btn-cta" disabled={uploading}>
          {uploading ? progress === 100 ? "Confirmando…" : "Subiendo…" : "Guardar y subir"}
        </button>
        <button type="button" className="btn-ghost disabled:opacity-40" onClick={onSkip} disabled={uploading}>
          {total > 1 ? "Omitir archivo" : "Cancelar"}
        </button>
      </div>
    </form>
  );
}
