import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertCompanySchema, type Company, type InsertCompany } from "@shared/schema";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface CompanyFormProps {
  initialData?: Company;
  onSubmit: (data: InsertCompany) => void;
}

export function CompanyForm({ initialData, onSubmit }: CompanyFormProps) {
  const form = useForm<InsertCompany>({
    resolver: zodResolver(insertCompanySchema),
    defaultValues: {
      name: initialData?.name || "",
      regularHours: initialData?.regularHours || "8.00",
      overtimeRate: initialData?.overtimeRate || "1.25",
      holidayRegularRate: initialData?.holidayRegularRate || "2.00",
      holidaySpecialRate: initialData?.holidaySpecialRate || "2.60",
      holidayRegularOvertimeRate: initialData?.holidayRegularOvertimeRate || "2.60",
      holidaySpecialOvertimeRate: initialData?.holidaySpecialOvertimeRate || "3.38",
      vacationLeaveCredits: initialData?.vacationLeaveCredits || "0.00",
      sickLeaveCredits: initialData?.sickLeaveCredits || "0.00",
    },
  });

  const handleSubmit = (values: InsertCompany) => {
    onSubmit(values);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{initialData ? 'Edit Company Details' : 'Add New Company'}</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Company Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Acme Corp" data-testid="input-company-name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="regularHours"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Regular Hours (Daily)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" data-testid="input-regular-hours" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="overtimeRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reg. Overtime Multiplier</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" data-testid="input-overtime-rate" {...field} />
                    </FormControl>
                    <FormDescription>e.g. 1.25 for 125%</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <FormField
                control={form.control}
                name="holidayRegularRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reg. Holiday Multiplier</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" data-testid="input-holiday-regular-rate" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="holidayRegularOvertimeRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reg. Holiday OT Multiplier</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" data-testid="input-holiday-regular-overtime-rate" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <FormField
                control={form.control}
                name="holidaySpecialRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Spc. Holiday Multiplier</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" data-testid="input-holiday-special-rate" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="holidaySpecialOvertimeRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Spc. Holiday OT Multiplier</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" data-testid="input-holiday-special-overtime-rate" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <FormField
                control={form.control}
                name="vacationLeaveCredits"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Vacation Leave Credits</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" data-testid="input-vacation-leave-credits" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="sickLeaveCredits"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sick Leave Credits</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" data-testid="input-sick-leave-credits" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Button type="submit" data-testid="button-save-company">Save Changes</Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
