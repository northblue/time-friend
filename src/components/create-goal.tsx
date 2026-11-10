"use client";
import { useTranslations } from "@/components/language-provider";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { AsyncForm } from "./async-form";
import { GoalFields } from "./goal-fields";

export function CreateGoal({ children, className = "button" }: { children: React.ReactNode; className?: string }) {
  const t = useTranslations();
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [generation, setGeneration] = useState(0);
  const [saved, setSaved] = useState(false);
  return <>
    <Link href="/goals/new" className={className} onClick={(event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault(); setSaved(false); dialog.current?.showModal();
    }}>{children}</Link>
    {saved && <span className="goal-created-message" role="status">{t("Goal created.")}</span>}
    <dialog ref={dialog} className="goal-dialog" aria-labelledby={`${id}-heading`} onClick={(event) => {
      if (event.target === dialog.current) {
        const rect = dialog.current.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.current.close();
      }
    }}>
      <button className="dialog-close" type="button" aria-label={t("Close goal form")} onClick={() => dialog.current?.close()}>×</button>
      <span className="eyebrow">{t("A DIRECTION TO GROW IN")}</span><h2 id={`${id}-heading`}>{t("Start something meaningful.")}</h2><p className="intro">{t("One intention. A little room to grow.")}</p>
      <AsyncForm key={generation} action="/api/goals" className="auth-form goal-form" stayOnPage resetOnSuccess onSaved={() => {
        dialog.current?.close(); setSaved(true); setGeneration((value) => value + 1);
      }}><GoalFields prefix={id} /><div className="dialog-actions"><button className="button" type="submit">{t("Create goal ↗")}</button><button type="button" className="dialog-cancel" onClick={() => dialog.current?.close()}>{t("Cancel")}</button></div></AsyncForm>
    </dialog>
  </>;
}
