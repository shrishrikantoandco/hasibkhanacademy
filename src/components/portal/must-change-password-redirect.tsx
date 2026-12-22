"use client";

import * as React from "react";
import { usePathname, useRouter } from "@/i18n/routing";

export function MustChangePasswordRedirect({
  mustChangePassword,
}: {
  mustChangePassword: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();

  React.useEffect(() => {
    if (!mustChangePassword) return;
    if (pathname.startsWith("/portal/profile")) return;
    router.replace("/portal/profile");
  }, [mustChangePassword, pathname, router]);

  return null;
}
