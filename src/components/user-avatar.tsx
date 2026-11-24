"use client";

import * as React from "react";
import Image from "next/image";

interface UserAvatarProps {
  src?: string | null;
  name?: string | null;
  size?: number;
  className?: string;
  priority?: boolean;
}

export function UserAvatar({
  src,
  name,
  size = 36,
  className = "",
  priority = false,
}: UserAvatarProps) {
  const [imageError, setImageError] = React.useState<boolean>(false);

  // Reset error state if image src changes
  React.useEffect(() => {
    setImageError(false);
  }, [src]);

  const initial = (name || "U").trim().charAt(0).toUpperCase();

  // If no source or image failed to load, display fallback initial avatar
  if (!src || imageError) {
    return (
      <div
        className={`rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--secondary)] text-white flex items-center justify-center font-bold shrink-0 shadow-sm select-none ${className}`}
        style={{ width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.38)) }}
      >
        {initial}
      </div>
    );
  }

  return (
    <div
      className={`relative rounded-full overflow-hidden shrink-0 select-none bg-[var(--surface-muted)] ${className}`}
      style={{ width: size, height: size }}
    >
      <Image
        src={src}
        alt={name || "User"}
        width={size}
        height={size}
        unoptimized
        referrerPolicy="no-referrer"
        crossOrigin="anonymous"
        priority={priority}
        onError={() => setImageError(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}
