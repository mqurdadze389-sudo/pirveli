"use client";

import { useRef, useState } from "react";
import { ImagePlusIcon, StarIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldTitle } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { t } from "@/i18n/ka";
import { isPhoto, MAX_IMAGE_BYTES } from "@/lib/image-file";
import { imageUrl } from "@/lib/image-url";
import { cn } from "@/lib/utils";

const ACCEPT = "image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif";
type Photo = { publicId: string; url: string; version?: number; signature?: string };

/** Uploads one file. Returns the photo, or an error message. */
async function upload(file: File): Promise<Photo | string> {
  const failed = (reason: string) => `${file.name}: ${reason}`;
  if (file.size > MAX_IMAGE_BYTES) return failed(t.seller.photoTooBig);
  try {
    if (!isPhoto(new Uint8Array(await file.slice(0, 16).arrayBuffer()))) return failed(t.seller.notAPhoto);
    const res = await fetch("/api/upload", { method: "POST", body: file });
    const result = await res.json();
    return res.ok ? result : failed(result.error);
  } catch {
    return failed(t.seller.photoFailed);
  }
}

/** Photo picker that uploads as soon as files are chosen and submits the result as JSON under `name`. */
export function ImageUploader({
  name,
  label,
  hint,
  max = 1,
  initial,
  errors,
  wide = false,
  onBusyChange,
}: {
  name: string;
  label: string;
  hint: string;
  max?: number;
  initial: Photo[];
  errors?: string[];
  wide?: boolean;
  onBusyChange: (busy: boolean) => void;
}) {
  const [photos, setPhotos] = useState(initial);
  const [pending, setPending] = useState(0);
  const [problems, setProblems] = useState<string[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  const single = max === 1;
  const messages = problems.length ? problems : (errors ?? []);

  async function add(files: File[]) {
    // A single photo is replaced by the new one; a gallery takes as many as still fit.
    const room = single ? 1 : max - photos.length;
    const accepted = files.slice(0, room);
    const found = files.length > room ? [t.seller.photoLimit(max)] : [];
    setProblems([]);
    setPending(accepted.length);
    onBusyChange(true);
    for (const file of accepted) {
      const result = await upload(file);
      if (typeof result === "string") found.push(result);
      else setPhotos((p) => (single ? [result] : [...p, result]));
      setPending((n) => n - 1);
    }
    setProblems(found);
    onBusyChange(false);
  }

  const tile = cn("relative overflow-hidden rounded-2xl bg-sand-deep", wide ? "aspect-[3/1] w-full" : "aspect-square");

  return (
    <Field data-invalid={messages.length > 0 || undefined}>
      <FieldTitle>{label}</FieldTitle>
      <FieldDescription>{hint}</FieldDescription>
      <Input
        type="hidden"
        name={name}
        value={JSON.stringify(photos.map(({ publicId, version, signature }) => ({ publicId, version, signature })))}
        readOnly
      />
      <Input
        ref={fileInput}
        type="file"
        accept={ACCEPT}
        multiple={!single}
        className="hidden"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (files.length) void add(files);
        }}
      />

      {(photos.length > 0 || pending > 0) && (
        <ul className={cn("grid gap-4", wide ? "max-w-3xl" : single ? "max-w-48" : "grid-cols-2 sm:grid-cols-4")}>
          {photos.map((p, i) =>
            single && pending ? null : (
              <li key={p.publicId} className="grid content-start gap-2">
                <div className={tile}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imageUrl(p.url, wide ? 1200 : 400)} alt={t.seller.photoAlt(label, i + 1)} className="size-full object-cover" />
                  {!single && i === 0 && (
                    <span className="absolute bottom-2 left-2 rounded-full bg-olive-deep px-3 py-1 text-xs font-medium text-sand-light">
                      {t.seller.mainPhoto}
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  {i > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={t.seller.makeMain(i + 1)}
                      title={t.seller.makeMain(i + 1)}
                      onClick={() => setPhotos((all) => [p, ...all.filter((x) => x !== p)])}
                    >
                      <StarIcon />
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={t.seller.removePhoto(i + 1)}
                    title={t.seller.removePhoto(i + 1)}
                    onClick={() => setPhotos((all) => all.filter((x) => x !== p))}
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              </li>
            ),
          )}
          {Array.from({ length: pending }, (_, i) => (
            <li key={`pending-${i}`}>
              <Skeleton className={tile} />
            </li>
          ))}
        </ul>
      )}

      <Button
        type="button"
        variant="outline"
        size="lg"
        className="max-w-fit"
        disabled={pending > 0 || (!single && photos.length >= max)}
        onClick={() => fileInput.current?.click()}
      >
        <ImagePlusIcon aria-hidden />
        <span aria-live="polite">
          {pending > 0 ? t.seller.uploading : single && photos.length ? t.seller.replacePhoto : t.seller.addPhoto}
        </span>
      </Button>
      {messages.length > 0 && <FieldError errors={messages.map((message) => ({ message }))} />}
    </Field>
  );
}
