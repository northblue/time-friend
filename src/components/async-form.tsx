"use client";
import { useTranslations } from "@/components/language-provider";


import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export function AsyncForm({ action, className, children, resetOnSuccess = false, stayOnPage = false, onSaved }: {
  action: string; className?: string; children: React.ReactNode; resetOnSuccess?: boolean; stayOnPage?: boolean; onSaved?: () => void;
}) {
  const t = useTranslations();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const locked = useRef(false);
  const pending = submitting || refreshing;

  return <form action={action} method="post" className={className} aria-busy={pending} onSubmit={async (event) => {
    event.preventDefault();
    if (locked.current || pending) return;
    const form = event.currentTarget;
    const body = new URLSearchParams();
    for (const [key, value] of new FormData(form)) if (typeof value === "string") body.append(key, value);
    locked.current = true;
    setSubmitting(true); setError(""); setMessage("");
    try {
      const response = await fetch(action, {
        method: "POST", credentials: "same-origin", headers: { Accept: "application/json" }, body,
      });
      const data: { error?: string; redirectTo?: string } = response.headers.get("content-type")?.includes("application/json") ? await response.json() : {};
      if (!response.ok) {
        if (response.status === 401) { setError(t("Your session has expired. Sign in again to save your changes.")); return; }
        throw new Error((data.error ? t(data.error) : "") || (response.status === 403 ? t("This request was blocked. Refresh the page and try again.") : t("Couldn’t save your changes. Please try again.")));
      }
      if (!data.redirectTo?.startsWith("/") || data.redirectTo.startsWith("//")) throw new Error(t("Unexpected response. Please refresh and try again."));
      if (resetOnSuccess) form.reset();
      setMessage(t("Saved."));
      const destination = data.redirectTo;
      startTransition(() => {
        if (stayOnPage || destination === window.location.pathname) router.refresh();
        else router.push(destination);
      });
      onSaved?.();
    } catch (failure) {
      setError(failure instanceof TypeError ? t("We couldn’t connect. Your input is still here; please try again.") : failure instanceof Error ? t(failure.message) : t("Couldn’t save your changes."));
    } finally { locked.current = false; setSubmitting(false); }
  }}>
    <fieldset disabled={pending} className="async-fields">{children}</fieldset>
    {error && <p className="form-error" role="alert">{error}</p>}
    <span className="save-status" role="status" aria-live="polite">{pending ? t("Saving…") : error ? "" : message}</span>
  </form>;
}
