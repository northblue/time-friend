"use client";
import { useTranslations } from "@/components/language-provider";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function SignOut() {
  const t = useTranslations();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  return <div><button className="sign-out" disabled={pending} onClick={async () => {
    setPending(true); setError("");
    try {
      const result = await authClient.signOut();
      if (result.error) throw new Error("Sign-out failed");
      router.replace("/login");
      router.refresh();
    } catch { setError(t("Couldn’t sign out. Please retry.")); setPending(false); }
  }}>{pending ? t("Signing out…") : t("Sign out")}</button>{error && <p role="alert">{error}</p>}</div>;
}
