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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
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
      hourlyRate: initialData?.hourlyRate || "20.00",
      currency: initialData?.currency || "PHP",
      paymentFrequency: initialData?.paymentFrequency || "hourly",
      regularHours: initialData?.regularHours || "8.00",
      overtimeEnabled: initialData?.overtimeEnabled ?? false,
      overtimeRate: initialData?.overtimeRate || "1.25",
      holidayRegularRate: initialData?.holidayRegularRate || "2.00",
      holidaySpecialRate: initialData?.holidaySpecialRate || "2.60",
      holidayRegularOvertimeRate: initialData?.holidayRegularOvertimeRate || "2.60",
      holidaySpecialOvertimeRate: initialData?.holidaySpecialOvertimeRate || "3.38",
      vacationLeaveCredits: initialData?.vacationLeaveCredits || "0.00",
      sickLeaveCredits: initialData?.sickLeaveCredits || "0.00",
    },
  });

  const overtimeEnabled = form.watch("overtimeEnabled");
  const paymentFrequency = form.watch("paymentFrequency");

  const getRateLabel = () => {
    switch (paymentFrequency) {
      case 'hourly': return 'Hourly Rate';
      case 'daily': return 'Daily Rate';
      case 'weekly': return 'Weekly Rate';
      case 'bi-weekly': return 'Bi-Weekly Rate';
      case 'semi-monthly': return 'Semi-Monthly Rate';
      case 'monthly': return 'Monthly Rate';
      default: return 'Rate';
    }
  };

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

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="hourlyRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{getRateLabel()}</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" placeholder="0.00" data-testid="input-hourly-rate" {...field} />
                    </FormControl>
                    <FormDescription>Your base {paymentFrequency || 'hourly'} rate</FormDescription>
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
                        <SelectTrigger data-testid="select-currency">
                          <SelectValue placeholder="Select currency" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="PHP">PHP (₱)</SelectItem>
                        <SelectItem value="USD">USD ($)</SelectItem>
                        <SelectItem value="EUR">EUR (€)</SelectItem>
                        <SelectItem value="GBP">GBP (£)</SelectItem>
                        <SelectItem value="JPY">JPY (¥)</SelectItem>
                        <SelectItem value="AUD">AUD ($)</SelectItem>
                        <SelectItem value="CAD">CAD ($)</SelectItem>
                        <SelectItem value="SGD">SGD ($)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="paymentFrequency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pay Frequency</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-frequency">
                          <SelectValue placeholder="Select frequency" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="hourly">Hourly</SelectItem>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="bi-weekly">Bi-Weekly</SelectItem>
                        <SelectItem value="semi-monthly">Semi-Monthly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={form.control}
              name="regularHours"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Regular Hours (Daily)</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.01" data-testid="input-regular-hours" {...field} />
                  </FormControl>
                  <FormDescription>Hours per day before overtime kicks in</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="overtimeEnabled"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Enable Overtime Pay</FormLabel>
                    <FormDescription>
                      Turn on to configure overtime rates for this company
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      data-testid="switch-overtime-enabled"
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {overtimeEnabled && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                </div>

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
              </>
            )}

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
