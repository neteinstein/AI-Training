"use client";

import { Dialog } from "@base-ui/react/dialog";
import { CircleCheck, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { type ReactNode, useActionState, useState } from "react";
import { CheckboxField } from "@/components/forms/checkbox-field";
import { FormMessage } from "@/components/forms/form-message";
import { LocaleField } from "@/components/forms/locale-field";
import { SelectField } from "@/components/forms/select-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";
import { TextareaField } from "@/components/forms/textarea-field";
import { keepTabInside } from "@/components/trainer/dialog-focus";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { type ActionState, idleState } from "@/lib/actions/state";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { sendInterest } from "./actions";
import { MESSAGE_MAX, TRAP_FIELD } from "./constants";

type AreaOption = { id: string; name: string };

/**
 * A field with no course yet: its card opens a short form to register interest, which reaches
 * the trainers as an information request about that field, so they can follow up.
 *
 * `children` is the card itself, drawn by the page, and `className` its look.
 */
export function InterestDialog({
  area,
  areas,
  className,
  children,
}: {
  area: AreaOption;
  /** Every field, for the "field of interest" choice; the card's own comes first chosen. */
  areas: AreaOption[];
  className: string;
  children: ReactNode;
}) {
  const t = useTranslations("Request.interest");
  const [open, setOpen] = useState(false);
  // The form stays in the page while the dialog is closed, so what was typed survives a click
  // outside. Once a message has gone, the next opening starts a fresh form instead.
  const [sent, setSent] = useState(false);
  const [attempt, setAttempt] = useState(0);

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (next && sent) {
          setSent(false);
          setAttempt((n) => n + 1);
        }
        setOpen(next);
      }}
    >
      <Dialog.Trigger className={cn(className, "w-full cursor-pointer")}>{children}</Dialog.Trigger>
      <Dialog.Portal keepMounted>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/40 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup
          onKeyDown={keepTabInside}
          className="bg-card text-foreground border-border fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-5 overflow-y-auto rounded-2xl border p-6 shadow-(--shadow-raised) transition-[opacity,scale] duration-200 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0 sm:p-8"
        >
          <div className="flex flex-col gap-1.5">
            <div className="flex items-start justify-between gap-4">
              <Dialog.Title className="font-heading text-[1.5rem] leading-tight">
                {t("title", { area: area.name })}
              </Dialog.Title>
              <Dialog.Close
                aria-label={t("close")}
                className="text-foreground hover:bg-muted -mt-1.5 -mr-2.5 flex size-11 flex-none items-center justify-center rounded-lg transition-colors"
              >
                <X aria-hidden="true" className="size-6" />
              </Dialog.Close>
            </div>
            <Dialog.Description className="text-muted-foreground">{t("lead")}</Dialog.Description>
          </div>
          <InterestForm
            key={attempt}
            area={area}
            areas={areas}
            onSent={() => setSent(true)}
            onClose={() => setOpen(false)}
          />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function InterestForm({
  area,
  areas,
  onSent,
  onClose,
}: {
  area: AreaOption;
  areas: AreaOption[];
  onSent: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("Request");
  const [state, formAction] = useActionState(async (previous: ActionState, formData: FormData) => {
    const result = await sendInterest(previous, formData);
    if (result.status === "success") onSent();
    return result;
  }, idleState);

  if (state.status === "success") {
    return (
      <div role="status" className="flex flex-col items-start gap-4">
        <span className="bg-accent text-accent-foreground flex size-12 items-center justify-center rounded-full">
          <CircleCheck aria-hidden="true" className="size-6" />
        </span>
        <h3 className="font-heading text-2xl leading-tight">{t("interest.sentTitle")}</h3>
        <p className="text-muted-foreground">{t("interest.sentText")}</p>
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          {t("interest.close")}
        </Button>
      </div>
    );
  }

  return (
    <form
      action={formAction}
      noValidate
      aria-label={t("interest.formLabel")}
      className="relative flex flex-col gap-5"
    >
      <LocaleField />
      <FormMessage state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label={t("name")}
          name="name"
          autoComplete="name"
          required
          maxLength={200}
          defaultValue={state.values?.name}
          error={state.fieldErrors?.name}
        />
        <TextField
          label={t("email")}
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          defaultValue={state.values?.email}
          error={state.fieldErrors?.email}
        />
      </div>
      <SelectField
        label={t("interest.area")}
        name="area_id"
        required
        defaultValue={state.values?.area_id ?? area.id}
        error={state.fieldErrors?.area_id}
      >
        {areas.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </SelectField>
      <TextareaField
        label={t("message")}
        hint={t("optional")}
        help={t("interest.messageHelp")}
        name="message"
        maxLength={MESSAGE_MAX}
        defaultValue={state.values?.message}
        error={state.fieldErrors?.message}
      />
      {/* A trap for programs that fill in every field. People never see or reach it. */}
      <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
        <label>
          {t("trap")}
          <input type="text" name={TRAP_FIELD} tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <CheckboxField
        name="consent"
        required
        defaultChecked={state.values?.consent === "on"}
        error={state.fieldErrors?.consent}
      >
        {t.rich("consent", {
          link: (chunks) => (
            <Link href={routes.privacy} className="text-primary hover:text-primary-hover underline">
              {chunks}
            </Link>
          ),
        })}
      </CheckboxField>
      <SubmitButton className="self-start max-sm:w-full">{t("interest.submit")}</SubmitButton>
    </form>
  );
}
