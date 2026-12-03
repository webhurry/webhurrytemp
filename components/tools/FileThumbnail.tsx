"use client";

import React, { useEffect, useState } from "react";
import { FileText, Image as ImageIcon } from "lucide-react";

export function FileThumbnail({
  file,
  alt,
  className = "h-12 w-12",
}: {
  file: File;
  alt?: string;
  className?: string;
}) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const isImage = file.type.startsWith("image/") && !file.type.includes("heic");

  useEffect(() => {
    if (!isImage) return;
    const url = URL.createObjectURL(file);
    const frame = requestAnimationFrame(() => setPreviewUrl(url));
    return () => {
      cancelAnimationFrame(frame);
      URL.revokeObjectURL(url);
    };
  }, [file, isImage]);

  if (previewUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={previewUrl}
        alt={alt ?? file.name}
        className={`${className} rounded-[8px] border border-[var(--color-border-soft)] object-cover bg-white shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${className} flex items-center justify-center rounded-[8px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] text-[var(--color-royal-blue)] shrink-0`}
      aria-hidden="true"
    >
      {file.type.includes("image") ? <ImageIcon className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
    </div>
  );
}
