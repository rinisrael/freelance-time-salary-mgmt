import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Company } from "@/lib/store";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const companySchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  salary: z.coerce.number().min(0),
  currency: z.string(),
  frequency: z.enum(['weekly', 'bi-weekly', 'monthly']),
  overtimeRate: z.coerce.number().min(1),
  holidayRateRegular: z.coerce.number().min(1),
  holidayRateSpecial: z.coerce.number().min(1),
  regularHours: z.coerce.number().min(1),
  holidayRateRegularOvertime: z.coerce.number().min(1),
  holidayRateSpecialOvertime: z.coerce.number().min(1),
  leaveVacation: z.coerce.number().min(0),
  leaveSick: z.coerce.number().min(0),
});

interface CompanyFormProps {
  initialData?: Company;
  onSubmit: (data: Omit<Company, 'id' | 'bonuses' | 'color' | 'status'>) => void;
}

export function CompanyForm({ initialData, onSubmit }: CompanyFormProps) {
  const form = useForm<z.infer<typeof companySchema>>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      name: initialData?.name || "",
      salary: initialData?.salary || 0,
      currency: initialData?.currency || "USD",
      frequency: initialData?.frequency || "monthly",
      overtimeRate: initialData?.overtimeRate || 1.25,
      holidayRateRegular: initialData?.holidayRates.regular || 1.3,
      holidayRateSpecial: initialData?.holidayRates.special || 1.5,
      regularHours: initialData?.regularHours || 8,
      holidayRateRegularOvertime: initialData?.holidayRates.regularOvertime || 1.6,
      holidayRateSpecialOvertime: initialData?.holidayRates.specialOvertime || 1.9,
      leaveVacation: initialData?.leaveCredits.vacation || 0,
      leaveSick: initialData?.leaveCredits.sick || 0,
    },
  });

  const handleSubmit = (values: z.infer<typeof companySchema>) => {
    onSubmit({
      name: values.name,
      salary: values.salary,
      currency: values.currency,
      frequency: values.frequency,
      overtimeRate: values.overtimeRate,
      regularHours: values.regularHours,
      holidayRates: {
        regular: values.holidayRateRegular,
        special: values.holidayRateSpecial,
        regularOvertime: values.holidayRateRegularOvertime,
        specialOvertime: values.holidayRateSpecialOvertime,
      },
      leaveCredits: {
        vacation: values.leaveVacation,
        sick: values.leaveSick,
      },
    });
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
                    <Input placeholder="Acme Corp" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="salary"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Base Salary / Rate</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="currency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Currency</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select currency" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="USD">USD ($)</SelectItem>
                        <SelectItem value="EUR">EUR (€)</SelectItem>
                        <SelectItem value="GBP">GBP (£)</SelectItem>
                        <SelectItem value="PHP">PHP (₱)</SelectItem>
                        <SelectItem value="AUD">AUD ($)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="frequency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pay Frequency</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Frequency" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="bi-weekly">Bi-Weekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="regularHours"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Regular Hours (Daily)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.5" {...field} />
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
                      <Input type="number" step="0.1" {...field} />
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
                name="holidayRateRegular"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reg. Holiday Multiplier</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.1" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="holidayRateRegularOvertime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reg. Holiday OT Multiplier</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.1" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <FormField
                control={form.control}
                name="holidayRateSpecial"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Spc. Holiday Multiplier</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.1" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="holidayRateSpecialOvertime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Spc. Holiday OT Multiplier</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.1" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <FormField
                control={form.control}
                name="leaveVacation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Vacation Leave Credits</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.5" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="leaveSick"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sick Leave Credits</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.5" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Button type="submit">Save Changes</Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
