"use client";

import { LoaderCircle, Undo2 } from "lucide-react";
import { useActionState } from "react";
import { LocaleField } from "@/components/forms/locale-field";
import { idleState } from "@/lib/actions/state";
import { takeBackFeedback } from "./actions";

/**
 * Takes back one piece of feedback while nobody has dealt with it. Once it is gone the page
 * no longer lists it; if it could not be, the reason shows next to the button.
 */
export function TakeBackButton({ id, label }: { id: string; label: string }) {
  const [state, formAction, pending] = useActionState(takeBackFeedback, idleState);

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <LocaleField />
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        className="text-primary hover:text-primary-hover inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold"
      >
        {pending ? (
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
        ) : (
          <Undo2 aria-hidden="true" className="size-4" />
        )}
        {label}
      </button>
      <span role="alert" className="text-destructive text-sm">
        {state.status === "error" ? state.message : null}
      </span>
    </form>
  );
}
