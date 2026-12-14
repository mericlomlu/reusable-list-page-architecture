import { LogoMark } from "@/components/icons/nav-icons";
import { SidebarFoot, SidebarNav } from "@/components/layout/sidebar-nav";
import { Link } from "@/i18n/navigation";

export function AppSidebar() {
  return (
    <aside className="hidden h-screen w-58 shrink-0 flex-col gap-4 overflow-hidden border-r border-sidebar-border bg-sidebar px-3 py-4 text-sidebar-foreground md:sticky md:top-0 md:flex md:h-dvh">
      <Link
        href="/"
        className="flex items-center gap-2 rounded-sm px-2 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sidebar-ring"
      >
        <LogoMark className="size-5 shrink-0 text-foreground" />
        <span className="font-mono text-wordmark text-foreground">
          list/arch
        </span>
      </Link>
      <div className="-mx-1 min-h-0 flex-1 overscroll-contain overflow-y-auto px-1">
        <SidebarNav />
      </div>
      <SidebarFoot />
    </aside>
  );
}
