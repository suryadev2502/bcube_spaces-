"use client";
import { useRef, useState } from "react";
import { Film, Link2, Loader2, Plus, Upload, X } from "lucide-react";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { STORAGE_BUCKET } from "@/lib/config";
import { youtubeId } from "@/lib/format";
import type { PropertyVideo } from "@/lib/types";

// Supabase's free plan accepts files up to 50 MB.
const MAX_MB = 50;

/** Videos for a property: YouTube / other links, or uploaded video files. Writes JSON into a hidden input. */
export default function VideoField({ name, initial }: { name: string; initial: PropertyVideo[] }) {
  const [videos, setVideos] = useState<PropertyVideo[]>(initial);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [progressName, setProgressName] = useState("");
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  const addLink = () => {
    const url = link.trim();
    if (!/^https?:\/\//i.test(url)) { setError("Paste a full link starting with https://"); return; }
    setVideos((v) => [...v, { type: youtubeId(url) ? "youtube" : "link", url }]);
    setLink(""); setError("");
  };

  const uploadFile = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    if (!file.type.startsWith("video/")) { setError("Please choose a video file (MP4 or MOV)."); return; }
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(`That video is ${(file.size / 1048576).toFixed(0)} MB. The limit is ${MAX_MB} MB — upload it to YouTube (it can be "Unlisted") and paste the link instead.`);
      return;
    }
    setBusy(true); setProgressName(file.name);
    try {
      const supabase = createBrowserSupabase();
      const ext = (file.name.split(".").pop() || "mp4").toLowerCase();
      const path = `videos/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage.from(STORAGE_BUCKET).upload(path, file, { contentType: file.type, cacheControl: "31536000" });
      if (upErr) throw new Error(upErr.message);
      const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
      setVideos((v) => [...v, { type: "file", url: data.publicUrl, storage_path: path }]);
    } catch (e) {
      setError(`Upload failed: ${e instanceof Error ? e.message : "error"}`);
    } finally {
      setBusy(false); setProgressName("");
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(videos)} />
      {videos.length > 0 && (
        <ul className="mb-4 grid gap-3 sm:grid-cols-2">
          {videos.map((v, i) => {
            const yt = v.type === "youtube" ? youtubeId(v.url) : null;
            return (
              <li key={v.url + i} className="flex items-center gap-3 rounded-xl bg-stone-50 p-2 ring-1 ring-stone-200">
                <div className="relative h-14 w-24 flex-none overflow-hidden rounded-lg bg-ink">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {yt ? <img src={`https://i.ytimg.com/vi/${yt}/mqdefault.jpg`} alt="" className="h-full w-full object-cover" />
                    : v.type === "file" ? <video src={v.url} muted preload="metadata" className="h-full w-full object-cover" />
                    : <div className="grid h-full place-items-center text-gold-400"><Link2 className="h-5 w-5" /></div>}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold">{v.type === "youtube" ? "YouTube video" : v.type === "file" ? "Uploaded video" : "Video link"}</p>
                  <p className="truncate text-[11px] text-stone-500">{v.url}</p>
                </div>
                <button type="button" onClick={() => setVideos((list) => list.filter((_, k) => k !== i))} className="grid h-8 w-8 flex-none place-items-center rounded-full text-red-600 hover:bg-red-50" aria-label="Remove video"><X className="h-4 w-4" /></button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <input value={link} onChange={(e) => setLink(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addLink(); } }} placeholder="Paste a YouTube link (or Instagram / Drive video link)" className="input flex-1" />
        <button type="button" onClick={addLink} className="btn-outline !py-2.5"><Plus className="h-4 w-4" /> Add link</button>
        <button type="button" onClick={() => fileInput.current?.click()} disabled={busy} className="btn-dark !py-2.5">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Upload video
        </button>
      </div>
      <input ref={fileInput} type="file" accept="video/*" hidden onChange={(e) => uploadFile(e.target.files?.[0])} />
      {busy && <p className="mt-2 flex items-center gap-1.5 text-xs text-gold-700"><Film className="h-3.5 w-3.5" /> Uploading {progressName}… keep this page open until it finishes.</p>}
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      <p className="mt-2 text-xs text-stone-500">YouTube links play right on the property page and load fastest. Uploaded videos must be under {MAX_MB} MB (MP4 recommended).</p>
    </div>
  );
}
