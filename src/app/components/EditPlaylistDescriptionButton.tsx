"use client";

import { useState } from "react";
import { updatePlaylistDescription } from "@/lib/contentApi";
import { useRouter } from "next/navigation";

type Props = {
  playlistId: string;
  initialDescription: string;
  token: string;
};

export default function EditPlaylistDescriptionButton({
  playlistId,
  initialDescription,
  token,
}: Props) {
  const [open, setOpen] = useState(false);
  const [desc, setDesc] = useState(initialDescription ?? "");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const router = useRouter();

  const onSave = async () => {
    try {
      setLoading(true);
      setErr(null);
      await updatePlaylistDescription(token, playlistId, { description: desc ?? "" });
      setOpen(false);
      router.refresh(); // refresca la tabla/vista
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button className="underline" onClick={() => setOpen(true)}>
        Editar metadatos
      </button>

      {open && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-neutral-900 rounded-xl p-4 w-full max-w-lg">
            <h2 className="text-lg font-semibold mb-3">Editar descripción</h2>
            <textarea
              className="w-full border rounded p-2 min-h-[120px]"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Descripción de la playlist"
            />
            {err && <p className="text-red-600 mt-2">{err}</p>}
            <div className="mt-4 flex gap-2 justify-end">
              <button className="px-3 py-2 rounded border" onClick={() => setOpen(false)} disabled={loading}>
                Cancelar
              </button>
              <button
                className="px-3 py-2 rounded bg-blue-600 text-white disabled:opacity-50"
                onClick={onSave}
                disabled={loading}
              >
                {loading ? "Guardando..." : "Guardar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
