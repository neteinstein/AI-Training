"use client";

import { Menu } from "@base-ui/react/menu";
import { Check, ChevronDown, GraduationCap, Presentation, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** Trainee mode is the learner area as a learner sees it; trainer mode is the back-office. */
export type Mode = "trainee" | "trainer";

const modes: Mode[] = ["trainee", "trainer"];
const icons: Record<Mode, LucideIcon> = { trainee: GraduationCap, trainer: Presentation };

const menuItem =
  "text-foreground data-[highlighted]:bg-muted flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 outline-none select-none";

/**
 * For trainers, who can be in either side of the platform: says which mode they are in, and
 * choosing the other one takes them there. `to` is where the other mode opens (the back-office,
 * or the learner area; on a course's pages, that course). It sits just before the language
 * switch on both sides, so it is always in the same place. `compact` keeps only the icon on
 * phones (the name is still read aloud), for a header with little room.
 */
export function ModeSwitch({
  mode,
  to,
  compact = false,
  className,
}: {
  mode: Mode;
  to: string;
  compact?: boolean;
  className?: string;
}) {
  const t = useTranslations("Account.mode");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const hintId = useId();
  const Current = icons[mode];

  return (
    <Menu.Root
      onOpenChange={(open) => {
        // Get the other side ready while the choice is being made.
        if (open) router.prefetch(to);
      }}
    >
      <Menu.Trigger
        aria-busy={pending || undefined}
        className={cn(
          "bg-highlight-tint text-highlight-foreground flex min-h-11 flex-none items-center gap-2 rounded-full pr-3 pl-3.5 text-sm font-semibold transition-opacity hover:opacity-85 data-[popup-open]:opacity-85",
          pending && "opacity-60",
          className,
        )}
      >
        <Current aria-hidden="true" className="size-[18px]" strokeWidth={2} />
        <span className={cn(compact && "max-sm:sr-only")}>{t(mode)}</span>
        <ChevronDown aria-hidden="true" className="size-4" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={6} className="z-50">
          <Menu.Popup className="border-border bg-card flex w-72 max-w-[calc(100vw-2rem)] flex-col rounded-2xl border p-1.5 shadow-(--shadow-raised) outline-none">
            <Menu.RadioGroup
              aria-label={t("label")}
              value={mode}
              onValueChange={(value) => {
                if (value !== mode) startTransition(() => router.push(to));
              }}
            >
              {modes.map((option) => {
                const Icon = icons[option];
                return (
                  <Menu.RadioItem
                    key={option}
                    value={option}
                    label={t(option)}
                    // Named by the mode alone; the line under it is read as its description.
                    aria-label={t(option)}
                    aria-describedby={`${hintId}-${option}`}
                    closeOnClick
                    className={menuItem}
                  >
                    <Icon
                      aria-hidden="true"
                      className="text-muted-foreground size-[18px] flex-none"
                    />
                    <span className="flex min-w-0 flex-col">
                      <span className="text-[0.9375rem] font-semibold">{t(option)}</span>
                      <span
                        id={`${hintId}-${option}`}
                        className="text-muted-foreground text-[0.8125rem] leading-snug"
                      >
                        {t(`${option}Hint`)}
                      </span>
                    </span>
                    <Menu.RadioItemIndicator className="text-primary ml-auto flex flex-none">
                      <Check aria-hidden="true" className="size-[18px]" />
                    </Menu.RadioItemIndicator>
                  </Menu.RadioItem>
                );
              })}
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
