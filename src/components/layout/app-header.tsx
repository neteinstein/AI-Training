import { ChevronLeft } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { CurrentUser } from "@/lib/dal/session";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { LocaleSwitcher } from "./locale-switcher";
import { Logo } from "./logo";
import { ModeSwitch } from "./mode-switch";
import { UserMenu } from "./user-menu";

/**
 * Header of the learner area. On inner pages it shows the way back (to the course list, or
 * to the course) instead of the logo, as on the phone mockups. A trainer gets the mode switch
 * just before the language switch, where the back-office has it: here they are in trainee mode.
 */
export function AppHeader({
  user,
  back,
  trainerView = routes.trainer,
  className,
}: {
  user: CurrentUser;
  back?: { href: string; label: string };
  /** Where trainer mode opens: the back-office, or what this page shows as it is edited there. */
  trainerView?: string;
  className?: string;
}) {
  return (
    <header className="border-border bg-background border-b">
      <div
        className={cn(
          "mx-auto flex min-h-14 w-full max-w-3xl items-center justify-between gap-2 py-1 pr-2 pl-2 sm:pr-4",
          className,
        )}
      >
        {back ? (
          <Link
            href={back.href}
            className="text-foreground hover:text-primary flex min-h-11 min-w-0 items-center gap-1 pr-2 pl-1 text-[0.9375rem] font-semibold no-underline transition-colors"
          >
            <ChevronLeft aria-hidden="true" className="size-5 flex-none" />
            <span className="truncate">{back.label}</span>
          </Link>
        ) : (
          <Link
            href={routes.learn}
            className="text-foreground flex min-h-11 items-center pl-2 no-underline"
          >
            {/* With the mode switch beside it, a phone has room for the mark alone. */}
            <Logo
              size={30}
              className={cn(
                "[&>span]:text-xl",
                user.role === "trainer" && "max-sm:[&>span:last-child]:sr-only",
              )}
            />
          </Link>
        )}
        <div className="flex flex-none items-center gap-1.5">
          {user.role === "trainer" ? (
            <ModeSwitch mode="trainee" to={trainerView} compact className="mr-1" />
          ) : null}
          <LocaleSwitcher />
          <UserMenu name={user.fullName} email={user.email} />
        </div>
      </div>
    </header>
  );
}
