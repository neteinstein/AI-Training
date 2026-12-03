import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

/** "Fully booked": every place on the course is taken. */
export function FullyBookedBadge({ className }: { className?: string }) {
  const t = useTranslations("Catalog");
  return (
    <span
      className={cn(
        "bg-destructive-tint text-destructive inline-flex min-h-[30px] items-center rounded-full px-3 text-[0.8125rem] font-semibold",
        className,
      )}
    >
      {t("fullyBooked")}
    </span>
  );
}
