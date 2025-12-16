import { useRoute } from "wouter";
import { useCompanies, useUpdateCompany, useDeleteCompany } from "@/hooks/use-companies";
import Layout from "@/components/layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TimesheetView } from "@/components/timesheet-view";
import { CompanyForm } from "@/components/company-form";
import { InvoiceGenerator } from "@/components/invoice-generator";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";

export default function CompanyPage() {
  const [, params] = useRoute("/company/:id");
  const { data: companies = [], isLoading } = useCompanies();
  const updateCompanyMutation = useUpdateCompany();
  const deleteCompanyMutation = useDeleteCompany();
  const [, setLocation] = useLocation();

  const companyId = params?.id;
  const company = companies.find(c => c.id === companyId);

  if (isLoading) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center h-[50vh]">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </Layout>
    );
  }

  if (!company) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center h-[50vh]">
          <h2 className="text-2xl font-bold">Company not found</h2>
          <p className="text-muted-foreground">The company you are looking for does not exist.</p>
          <Button className="mt-4" onClick={() => setLocation('/dashboard')}>
            Go to Dashboard
          </Button>
        </div>
      </Layout>
    );
  }

  const handleArchive = () => {
    if (confirm("Are you sure you want to archive this company?")) {
      deleteCompanyMutation.mutate(company.id, {
        onSuccess: () => {
          setLocation('/dashboard');
        }
      });
    }
  };

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-display font-bold tracking-tight">{company.name}</h1>
              {company.archived && <Badge variant="secondary">Archived</Badge>}
            </div>
            <p className="text-muted-foreground">Manage timesheets, invoices and settings.</p>
          </div>
        </div>

        <Tabs defaultValue="timesheet" className="space-y-4">
          <TabsList>
            <TabsTrigger value="timesheet">Timesheet</TabsTrigger>
            <TabsTrigger value="invoice">Invoices</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="timesheet" className="space-y-4">
            <TimesheetView company={company} />
          </TabsContent>

          <TabsContent value="invoice" className="space-y-4">
             <InvoiceGenerator company={company} />
          </TabsContent>

          <TabsContent value="settings" className="space-y-4">
            <div className="max-w-3xl space-y-8">
              <CompanyForm 
                key={company.id}
                initialData={company} 
                onSubmit={(data) => updateCompanyMutation.mutate({ id: company.id, company: data })} 
              />
              
              <div className="border-t pt-6">
                <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-4">
                  <h3 className="text-lg font-medium text-destructive mb-2">Danger Zone</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Archiving this company will remove it from your active lists. You can still view it, but it won't appear in selection menus.
                  </p>
                  <Button 
                    variant="destructive" 
                    onClick={handleArchive} 
                    disabled={company.archived || deleteCompanyMutation.isPending}
                  >
                     {company.archived ? 'Company Archived' : 'Archive Company'}
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
