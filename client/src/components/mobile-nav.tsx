import { Link, useLocation } from "wouter";
import { User, Briefcase, Settings, Plus, PlusCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { QuickAddEntryDialog } from "@/components/quick-add-entry-dialog";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger, DrawerClose, DrawerFooter } from "@/components/ui/drawer";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { CompanyForm } from "@/components/company-form";
import { useCompanies, useCreateCompany } from "@/hooks/use-companies";

export function MobileNav() {
  const [location] = useLocation();
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [isAddCompanyOpen, setIsAddCompanyOpen] = useState(false);
  const [isCompanyDrawerOpen, setIsCompanyDrawerOpen] = useState(false);
  const { data: companies = [] } = useCompanies();
  const createCompanyMutation = useCreateCompany();

  return (
    <>
      <div className="md:hidden fixed bottom-0 left-0 right-0 border-t bg-background/80 backdrop-blur-lg z-50 pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_3px_rgba(0,0,0,0.05)]">
        <nav className="grid grid-cols-4 h-16 px-2">
          {/* Companies Tab */}
          <Drawer open={isCompanyDrawerOpen} onOpenChange={setIsCompanyDrawerOpen}>
            <DrawerTrigger asChild>
              <button 
                className={cn("flex flex-col items-center justify-center w-full h-full space-y-1", location.startsWith("/company") ? "text-primary" : "text-muted-foreground hover:text-foreground")}
              >
                <Briefcase className="h-5 w-5" />
                <span className="text-[10px] font-medium">Companies</span>
              </button>
            </DrawerTrigger>
            <DrawerContent>
              <div className="mx-auto w-full max-w-sm">
                <DrawerHeader>
                  <DrawerTitle>Select Company</DrawerTitle>
                </DrawerHeader>
                <div className="p-4 space-y-3">
                  {companies.filter(c => !c.archived).map((company) => (
                    <Link 
                      key={company.id} 
                      href={`/company/${company.id}`}
                      onClick={() => setIsCompanyDrawerOpen(false)} 
                      className="flex items-center w-full p-3 rounded-lg border bg-card hover:bg-accent transition-colors"
                    >
                      <div className="h-8 w-8 rounded-full flex items-center justify-center mr-3 text-primary bg-muted">
                        <Briefcase className="h-4 w-4" />
                      </div>
                      <span className="font-medium">{company.name}</span>
                    </Link>
                  ))}
                  <Button className="w-full mt-4" onClick={() => setIsAddCompanyOpen(true)}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Add New Company
                  </Button>
                </div>
                <DrawerFooter>
                  <DrawerClose asChild>
                    <Button variant="outline">Cancel</Button>
                  </DrawerClose>
                </DrawerFooter>
              </div>
            </DrawerContent>
          </Drawer>

          {/* Add Time Tab */}
          <button 
            onClick={() => setIsQuickAddOpen(true)}
            className="flex flex-col items-center justify-center w-full h-full space-y-1 text-muted-foreground hover:text-foreground active:text-primary"
          >
            <Plus className="h-5 w-5" />
            <span className="text-[10px] font-medium">Add Time</span>
          </button>

          {/* Profile Tab (Dashboard) */}
          <Link 
            href="/dashboard"
            className={cn("flex flex-col items-center justify-center w-full h-full space-y-1", location === "/dashboard" ? "text-primary" : "text-muted-foreground hover:text-foreground")}
          >
            <User className="h-5 w-5" />
            <span className="text-[10px] font-medium">Profile</span>
          </Link>

          {/* Settings Tab */}
          <Link 
            href="/settings"
            className={cn("flex flex-col items-center justify-center w-full h-full space-y-1", location === "/settings" ? "text-primary" : "text-muted-foreground hover:text-foreground")}
          >
            <Settings className="h-5 w-5" />
            <span className="text-[10px] font-medium">Settings</span>
          </Link>
        </nav>
      </div>

      <QuickAddEntryDialog open={isQuickAddOpen} onOpenChange={setIsQuickAddOpen} />
      
      <Dialog open={isAddCompanyOpen} onOpenChange={setIsAddCompanyOpen}>
        <DialogContent className="max-w-md rounded-lg">
           <CompanyForm 
             key={isAddCompanyOpen ? 'add-new' : 'closed'}
             onSubmit={(data) => {
               createCompanyMutation.mutate(data, {
                 onSuccess: () => {
                   setIsAddCompanyOpen(false);
                   setIsCompanyDrawerOpen(false);
                 }
               });
             }} 
           />
        </DialogContent>
      </Dialog>
    </>
  );
}
