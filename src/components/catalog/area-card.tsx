import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import type { AreaColor } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { AreaIcon } from "./area-icon";
import { areaTone, areaToneVars } from "./area-style";

type AreaCardLook = {
  /** Omit for the neutral "your area is not here" card. */
  color?: AreaColor;
  dashed?: boolean;
};

type AreaCardContent = AreaCardLook & {
  title: string;
  description: string;
  action: ReactNode;
  icon: ReactNode | string;
  /** A short status shown beside the icon, such as "Coming soon". */
  badge?: ReactNode;
};

/**
 * The look of an area card, for a link (`AreaCard`) or for a button that opens something on
 * the page (the "register your interest" dialog of a field with no course yet).
 */
export function areaCardClass({ color, dashed = false }: AreaCardLook): string {
  return cn(
    "group text-foreground relative isolate flex flex-col gap-4 overflow-hidden rounded-2xl p-7 text-left no-underline transition-[border-color,box-shadow,translate] duration-300",
    dashed
      ? "border-input hover:border-primary border-[1.5px] border-dashed"
      : "border-border bg-card hover:border-input border hover:shadow-(--shadow-raised)",
    color &&
      cn(
        areaToneVars[color],
        "bg-[radial-gradient(120%_85%_at_100%_0%,var(--tone-tint),transparent_62%)] hover:-translate-y-1 hover:shadow-[0_22px_44px_-20px_var(--tone)]",
      ),
  );
}

/** What an area card shows. Spans only, so it may sit inside a link or a button. */
export function AreaCardBody({ title, description, action, icon, color, badge }: AreaCardContent) {
  const tile = (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-16 flex-none items-center justify-center rounded-[18px] transition-transform duration-300 group-hover:-rotate-6",
        color ? areaTone[color] : "bg-muted text-muted-foreground",
      )}
    >
      {typeof icon === "string" ? <AreaIcon name={icon} className="size-9" /> : icon}
    </span>
  );

  return (
    <>
      {color && typeof icon === "string" ? (
        <span
          aria-hidden="true"
          className="absolute -right-8 -bottom-10 -z-10 rotate-[-14deg] text-(--tone) opacity-[0.07] transition-[rotate,scale,opacity] duration-500 group-hover:scale-110 group-hover:rotate-0 group-hover:opacity-[0.12]"
        >
          <AreaIcon name={icon} className="size-44" />
        </span>
      ) : null}
      {badge ? (
        <span className="flex items-start justify-between gap-3">
          {tile}
          <span className="border-border bg-card text-muted-foreground rounded-full border px-3 py-1 text-[0.8125rem] font-semibold whitespace-nowrap">
            {badge}
          </span>
        </span>
      ) : (
        tile
      )}
      <span className="flex flex-col gap-1.5">
        <span className="font-heading text-2xl leading-tight">{title}</span>
        {description ? (
          <span className="text-muted-foreground text-[0.9375rem] leading-[1.55]">
            {description}
          </span>
        ) : null}
      </span>
      <span className="text-primary mt-auto flex items-center gap-1.5 text-[0.9375rem] font-semibold">
        {action}
        <ArrowRight
          aria-hidden="true"
          className="size-4 transition-transform group-hover:translate-x-0.5"
        />
      </span>
    </>
  );
}

/**
 * A large card for an area on the landing page: a rounded square badge with the area's icon,
 * its name and description, and a line of action text at the bottom. A coloured card glows
 * with its area's tint from the top corner, carries its icon large and faint as a watermark,
 * and lifts on a shadow of its own colour.
 */
export function AreaCard({ href, ...content }: AreaCardContent & { href: string }) {
  return (
    <Link href={href} className={areaCardClass(content)}>
      <AreaCardBody {...content} />
    </Link>
  );
}
