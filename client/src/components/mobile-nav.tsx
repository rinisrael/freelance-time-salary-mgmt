import { Link, useLocation } from "wouter";
import { LayoutDashboard, Menu, Settings, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { QuickAddEntryDialog } from "@/components/quick-add-entry-dialog";
import { useState } from "react";
import { useSidebar } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";

export function MobileNav() {
  const [location] = useLocation();
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const { setOpenMobile } = useSidebar();

  return (
    <>
      <div className="md:hidden fixed bottom-0 left-0 right-0 border-t bg-background/80 backdrop-blur-lg z-50 pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_3px_rgba(0,0,0,0.05)]">
        <nav className="flex items-center justify-around h-16 px-2">
          <Link href="/dashboard">
            <a className={cn("flex flex-col items-center justify-center w-full h-full space-y-1", location === "/dashboard" ? "text-primary" : "text-muted-foreground hover:text-foreground")}>
              <LayoutDashboard className="h-5 w-5" />
              <span className="text-[10px] font-medium">Home</span>
            </a>
          </Link>
          
          <button 
            onClick={() => setOpenMobile(true)}
            className={cn("flex flex-col items-center justify-center w-full h-full space-y-1", location.startsWith("/company") ? "text-primary" : "text-muted-foreground hover:text-foreground")}
          >
            <Menu className="h-5 w-5" />
            <span className="text-[10px] font-medium">Menu</span>
          </button>

          <div className="relative -top-6">
            <Button
              onClick={() => setIsQuickAddOpen(true)}
              className="h-12 w-12 rounded-full shadow-lg p-0 flex items-center justify-center"
            >
              <Plus className="h-6 w-6" />
            </Button>
          </div>

          <Link href="/settings">
            <a className={cn("flex flex-col items-center justify-center w-full h-full space-y-1", location === "/settings" ? "text-primary" : "text-muted-foreground hover:text-foreground")}>
              <Settings className="h-5 w-5" />
              <span className="text-[10px] font-medium">Settings</span>
            </a>
          </Link>
        </nav>
      </div>
      <QuickAddEntryDialog open={isQuickAddOpen} onOpenChange={setIsQuickAddOpen} />
    </>
  );
}
