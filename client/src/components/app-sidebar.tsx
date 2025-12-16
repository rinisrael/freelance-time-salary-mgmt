import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { 
  LayoutDashboard, 
  Briefcase, 
  Settings, 
  LogOut, 
  Plus,
  Clock
} from "lucide-react";
import { useApp } from "@/lib/store";
import { useLocation, Link } from "wouter";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import logo from "@assets/generated_images/minimalist_abstract_geometric_logo_for_finance_app.png";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { CompanyForm } from "@/components/company-form";
import { QuickAddEntryDialog } from "@/components/quick-add-entry-dialog";
import { useState } from "react";

export function AppSidebar() {
  const { user, companies, logout, addCompany } = useApp();
  const [location] = useLocation();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);

  // Helper to get a random color
  const getRandomColor = () => {
    const colors = ['bg-red-500', 'bg-orange-500', 'bg-amber-500', 'bg-green-500', 'bg-emerald-500', 'bg-teal-500', 'bg-cyan-500', 'bg-blue-500', 'bg-indigo-500', 'bg-violet-500', 'bg-purple-500', 'bg-fuchsia-500', 'bg-pink-500', 'bg-rose-500'];
    return colors[Math.floor(Math.random() * colors.length)];
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
             <img src={logo} alt="Logo" className="h-5 w-5 object-contain" />
          </div>
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-semibold text-sidebar-foreground">FreelanceTime</span>
            <span className="truncate text-xs text-sidebar-foreground/70">Pro Edition</span>
          </div>
        </div>
      </SidebarHeader>
      
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  onClick={() => setIsQuickAddOpen(true)}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground data-[active=true]:bg-primary data-[active=true]:text-primary-foreground"
                  tooltip="Quick Add Time"
                >
                  <Clock />
                  <span>Quick Add Time</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Platform</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  asChild 
                  isActive={location === "/dashboard"}
                  tooltip="Dashboard"
                >
                  <Link href="/dashboard">
                    <LayoutDashboard />
                    <span>Dashboard</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  asChild 
                  isActive={location === "/settings"}
                  tooltip="Settings"
                >
                  <Link href="/settings">
                    <Settings />
                    <span>Settings</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Companies</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {companies.filter(c => c.status !== 'archived').map((company) => (
                <SidebarMenuItem key={company.id}>
                  <SidebarMenuButton 
                    asChild 
                    isActive={location === `/company/${company.id}`}
                    tooltip={company.name}
                  >
                    <Link href={`/company/${company.id}`}>
                      <Briefcase className={company.color ? `text-${company.color.replace('bg-', '')}` : ''} />
                      <span>{company.name}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              <SidebarMenuItem>
                <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                  <DialogTrigger asChild>
                    <SidebarMenuButton className="text-muted-foreground">
                      <Plus />
                      <span>Add Company</span>
                    </SidebarMenuButton>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <CompanyForm onSubmit={(data) => {
                      addCompany({
                        ...data,
                        bonuses: [],
                        color: getRandomColor(),
                        status: 'active'
                      });
                      setIsAddOpen(false);
                    }} />
                  </DialogContent>
                </Dialog>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-4">
        <div className="flex items-center gap-3 overflow-hidden">
          <Avatar className="h-8 w-8 rounded-lg">
            <AvatarImage src={user?.avatar} alt={user?.name} />
            <AvatarFallback className="rounded-lg">AF</AvatarFallback>
          </Avatar>
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-semibold text-sidebar-foreground">{user?.name}</span>
            <span className="truncate text-xs text-sidebar-foreground/70">{user?.email}</span>
          </div>
          <Button variant="ghost" size="icon" onClick={logout} className="ml-auto h-8 w-8 text-sidebar-foreground/70 hover:text-sidebar-foreground">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </SidebarFooter>
      <SidebarRail />
      <QuickAddEntryDialog open={isQuickAddOpen} onOpenChange={setIsQuickAddOpen} />
    </Sidebar>
  );
}
