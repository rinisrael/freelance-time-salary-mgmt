import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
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
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarIcon, RefreshCw, Calculator, Clock, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRecalculateRates } from "@/hooks/use-companies";
import { Checkbox } from "@/components/ui/checkbox";
import { type PdfSettings, defaultPdfSettings } from "@/components/invoice-generator";

interface CompanyFormProps {
  initialData?: Company;
  onSubmit: (data: InsertCompany) => void;
}

export function CompanyForm({ initialData, onSubmit }: CompanyFormProps) {
  const [effectiveDate, setEffectiveDate] = useState<Date | undefined>(
    initialData?.rateEffectiveDate ? new Date(initialData.rateEffectiveDate) : undefined
  );
  const recalculateRates = useRecalculateRates();

  const form = useForm<InsertCompany>({
    resolver: zodResolver(insertCompanySchema),
    defaultValues: {
      name: initialData?.name || "",
      hourlyRate: initialData?.hourlyRate || "20.00",
      rateEffectiveDate: initialData?.rateEffectiveDate || null,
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
      deductionsEnabled: initialData?.deductionsEnabled ?? false,
      hdmfEnabled: initialData?.hdmfEnabled ?? false,
      hdmfAmount: initialData?.hdmfAmount || "0.00",
      sssEnabled: initialData?.sssEnabled ?? false,
      sssAmount: initialData?.sssAmount || "0.00",
      sssWispEnabled: initialData?.sssWispEnabled ?? false,
      sssWispAmount: initialData?.sssWispAmount || "0.00",
      philhealthEnabled: initialData?.philhealthEnabled ?? false,
      philhealthAmount: initialData?.philhealthAmount || "0.00",
      retirementEnabled: initialData?.retirementEnabled ?? false,
      retirementAmount: initialData?.retirementAmount || "0.00",
      withholdingTaxEnabled: initialData?.withholdingTaxEnabled ?? false,
      thirteenthMonthEnabled: initialData?.thirteenthMonthEnabled ?? false,
      fourteenthMonthEnabled: initialData?.fourteenthMonthEnabled ?? false,
      bonusPayoutFrequency: initialData?.bonusPayoutFrequency || "yearly",
      bonusStartDate: initialData?.bonusStartDate || null,
      bonusMonthlyOverride: initialData?.bonusMonthlyOverride || null,
      bonusMonthlyHours: initialData?.bonusMonthlyHours || null,
      workdays: initialData?.workdays || "[1,2,3,4,5]",
    },
  });

  const [selectedWorkdays, setSelectedWorkdays] = useState<number[]>(() => {
    try {
      return initialData?.workdays ? JSON.parse(initialData.workdays) : [1, 2, 3, 4, 5];
    } catch {
      return [1, 2, 3, 4, 5];
    }
  });

  const toggleWorkday = (day: number) => {
    const updated = selectedWorkdays.includes(day)
      ? selectedWorkdays.filter(d => d !== day)
      : [...selectedWorkdays, day].sort((a, b) => a - b);
    setSelectedWorkdays(updated);
    form.setValue("workdays", JSON.stringify(updated));
  };

  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const [monthlyHoursOverrides, setMonthlyHoursOverrides] = useState<Record<string, string>>(() => {
    try {
      return initialData?.bonusMonthlyHours ? JSON.parse(initialData.bonusMonthlyHours) : {};
    } catch {
      return {};
    }
  });

  const [pdfSettings, setPdfSettings] = useState<PdfSettings>(() => {
    try {
      return initialData?.pdfSettings ? { ...defaultPdfSettings, ...JSON.parse(initialData.pdfSettings) } : defaultPdfSettings;
    } catch {
      return defaultPdfSettings;
    }
  });

  const togglePdfSetting = (key: keyof PdfSettings) => {
    const updated = { ...pdfSettings, [key]: !pdfSettings[key] };
    setPdfSettings(updated);
  };

  const updateMonthlyHours = (month: number, hours: string) => {
    const updated = { ...monthlyHoursOverrides };
    if (hours && parseFloat(hours) > 0) {
      updated[month.toString()] = hours;
    } else {
      delete updated[month.toString()];
    }
    setMonthlyHoursOverrides(updated);
    form.setValue("bonusMonthlyHours", Object.keys(updated).length > 0 ? JSON.stringify(updated) : null);
  };

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const overtimeEnabled = form.watch("overtimeEnabled");
  const deductionsEnabled = form.watch("deductionsEnabled");
  const paymentFrequency = form.watch("paymentFrequency");
  const hourlyRate = form.watch("hourlyRate");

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

  const getHourlyRate = () => {
    const inputRate = Number(hourlyRate) || 0;
    const regHours = Number(form.getValues("regularHours")) || 8;
    const frequency = paymentFrequency || 'hourly';
    
    switch (frequency) {
      case 'hourly':
        return inputRate;
      case 'daily':
        return inputRate / regHours;
      case 'weekly':
        return inputRate / (regHours * 5);
      case 'bi-weekly':
        return inputRate / (regHours * 10);
      case 'semi-monthly':
        return inputRate / (regHours * 10.83);
      case 'monthly':
        return inputRate / (regHours * 21.67);
      default:
        return inputRate;
    }
  };

  const handleRecalculateRates = () => {
    if (!initialData || !effectiveDate) return;
    
    const baseRate = getHourlyRate();
    recalculateRates.mutate({
      companyId: initialData.id,
      fromDate: format(effectiveDate, 'yyyy-MM-dd'),
      rates: {
        baseRate,
        overtimeRate: Number(form.getValues("overtimeRate")) || 1.25,
        holidayRegularRate: Number(form.getValues("holidayRegularRate")) || 2.00,
        holidaySpecialRate: Number(form.getValues("holidaySpecialRate")) || 2.60,
        holidayRegularOvertimeRate: Number(form.getValues("holidayRegularOvertimeRate")) || 2.60,
        holidaySpecialOvertimeRate: Number(form.getValues("holidaySpecialOvertimeRate")) || 3.38,
      }
    });
  };

  const handleSubmit = (values: InsertCompany) => {
    if (effectiveDate) {
      values.rateEffectiveDate = format(effectiveDate, 'yyyy-MM-dd');
    }
    values.pdfSettings = JSON.stringify(pdfSettings);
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

            {/* Workdays Selection */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Workdays</Label>
              <div className="flex gap-1">
                {dayLabels.map((day, index) => (
                  <Button
                    key={day}
                    type="button"
                    variant={selectedWorkdays.includes(index) ? "default" : "outline"}
                    size="sm"
                    className="w-12 h-9"
                    onClick={() => toggleWorkday(index)}
                    data-testid={`button-workday-${index}`}
                  >
                    {day}
                  </Button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Select your working days for this company. Used for distributing monthly hour overrides.
              </p>
            </div>

            {/* Holiday Rates - Always visible */}
            <div className="space-y-3">
              <div className="text-sm font-medium text-muted-foreground">Holiday Rate Multipliers</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="holidayRegularRate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Regular Holiday Multiplier</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" data-testid="input-holiday-regular-rate" {...field} />
                      </FormControl>
                      <FormDescription>e.g. 2.00 for 200%</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="holidaySpecialRate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Special Holiday Multiplier</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" data-testid="input-holiday-special-rate" {...field} />
                      </FormControl>
                      <FormDescription>e.g. 1.30 for 130%</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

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
              <div className="space-y-4 pl-4 border-l-2 border-primary/20">
                <div className="text-sm font-medium text-muted-foreground">Overtime Rate Multipliers</div>
                <FormField
                  control={form.control}
                  name="overtimeRate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Regular Overtime Multiplier</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" data-testid="input-overtime-rate" {...field} />
                      </FormControl>
                      <FormDescription>e.g. 1.25 for 125%</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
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
              </div>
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

            <FormField
              control={form.control}
              name="deductionsEnabled"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Enable Deductions</FormLabel>
                    <FormDescription>
                      Turn on to configure government contribution deductions
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      data-testid="switch-deductions-enabled"
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {deductionsEnabled && (
              <Card className="border-blue-200 bg-blue-50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Government Deductions</CardTitle>
                  <CardDescription>
                    Configure fixed amounts for each deduction. These will be subtracted from your invoice totals.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label>HDMF (Pag-IBIG)</Label>
                        <FormField
                          control={form.control}
                          name="hdmfEnabled"
                          render={({ field }) => (
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="switch-hdmf-enabled"
                            />
                          )}
                        />
                      </div>
                      <FormField
                        control={form.control}
                        name="hdmfAmount"
                        render={({ field }) => (
                          <Input 
                            type="number" 
                            step="0.01" 
                            placeholder="0.00" 
                            disabled={!form.watch("hdmfEnabled")}
                            data-testid="input-hdmf-amount" 
                            {...field} 
                          />
                        )}
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label>SSS</Label>
                        <FormField
                          control={form.control}
                          name="sssEnabled"
                          render={({ field }) => (
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="switch-sss-enabled"
                            />
                          )}
                        />
                      </div>
                      <FormField
                        control={form.control}
                        name="sssAmount"
                        render={({ field }) => (
                          <Input 
                            type="number" 
                            step="0.01" 
                            placeholder="0.00" 
                            disabled={!form.watch("sssEnabled")}
                            data-testid="input-sss-amount" 
                            {...field} 
                          />
                        )}
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label>SSS WISP</Label>
                        <FormField
                          control={form.control}
                          name="sssWispEnabled"
                          render={({ field }) => (
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="switch-sss-wisp-enabled"
                            />
                          )}
                        />
                      </div>
                      <FormField
                        control={form.control}
                        name="sssWispAmount"
                        render={({ field }) => (
                          <Input 
                            type="number" 
                            step="0.01" 
                            placeholder="0.00" 
                            disabled={!form.watch("sssWispEnabled")}
                            data-testid="input-sss-wisp-amount" 
                            {...field} 
                          />
                        )}
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label>PhilHealth</Label>
                        <FormField
                          control={form.control}
                          name="philhealthEnabled"
                          render={({ field }) => (
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="switch-philhealth-enabled"
                            />
                          )}
                        />
                      </div>
                      <FormField
                        control={form.control}
                        name="philhealthAmount"
                        render={({ field }) => (
                          <Input 
                            type="number" 
                            step="0.01" 
                            placeholder="0.00" 
                            disabled={!form.watch("philhealthEnabled")}
                            data-testid="input-philhealth-amount" 
                            {...field} 
                          />
                        )}
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label>Retirement</Label>
                        <FormField
                          control={form.control}
                          name="retirementEnabled"
                          render={({ field }) => (
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="switch-retirement-enabled"
                            />
                          )}
                        />
                      </div>
                      <FormField
                        control={form.control}
                        name="retirementAmount"
                        render={({ field }) => (
                          <Input 
                            type="number" 
                            step="0.01" 
                            placeholder="0.00" 
                            disabled={!form.watch("retirementEnabled")}
                            data-testid="input-retirement-amount" 
                            {...field} 
                          />
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="withholdingTaxEnabled"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 bg-white">
                          <div className="space-y-0.5">
                            <FormLabel className="text-sm font-medium">Withholding Tax (Auto-calculated)</FormLabel>
                            <FormDescription className="text-xs">
                              Automatically calculated based on BIR tax brackets
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="switch-withholding-tax-enabled"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className="border-green-200 bg-green-50">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Bonus Pay</CardTitle>
                <CardDescription>
                  Enable 13th/14th month pay. Calculated as annual basic salary / 12 (regular hours only, excluding overtime).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="thirteenthMonthEnabled"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 bg-white">
                          <div className="space-y-0.5">
                            <FormLabel>13th Month Pay</FormLabel>
                            <FormDescription className="text-xs">
                              Standard year-end bonus
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="switch-thirteenth-month"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="fourteenthMonthEnabled"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 bg-white">
                          <div className="space-y-0.5">
                            <FormLabel>14th Month Pay</FormLabel>
                            <FormDescription className="text-xs">
                              Additional bonus (if applicable)
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="switch-fourteenth-month"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="bonusPayoutFrequency"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Bonus Payout Frequency</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value?.toString()}>
                          <FormControl>
                            <SelectTrigger data-testid="select-bonus-payout-frequency">
                              <SelectValue placeholder="Select frequency" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="yearly">Once per year (100%)</SelectItem>
                            <SelectItem value="semi-annual">Twice per year (50% each)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription className="text-xs">
                          Choose when to receive your bonus: once yearly at 100% or twice at 50% each
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="border-t pt-4 mt-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Calculator className="h-4 w-4 text-green-600" />
                    <span className="text-sm font-medium">Bonus Override Settings</span>
                  </div>
                  <p className="text-xs text-muted-foreground mb-3">
                    Use these settings if you didn't log hours for the full year. Set the start date to calculate your expected monthly salary automatically.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="bonusStartDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Employment Start Date</FormLabel>
                          <FormDescription className="text-xs">
                            When did you start working for this company?
                          </FormDescription>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant="outline"
                                  className={cn(
                                    "w-full justify-start text-left font-normal",
                                    !field.value && "text-muted-foreground"
                                  )}
                                  data-testid="button-bonus-start-date"
                                >
                                  <CalendarIcon className="mr-2 h-4 w-4" />
                                  {field.value ? format(new Date(field.value), "PPP") : "Pick a start date"}
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto min-w-[320px] p-0" align="start" sideOffset={4}>
                              <Calendar
                                mode="single"
                                selected={field.value ? new Date(field.value) : undefined}
                                onSelect={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : null)}
                                initialFocus
                                captionLayout="dropdown"
                                fromYear={2000}
                                toYear={new Date().getFullYear()}
                                className="[--cell-size:2.75rem] sm:[--cell-size:3rem] p-4"
                              />
                            </PopoverContent>
                          </Popover>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="bonusMonthlyOverride"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Monthly Salary Override</FormLabel>
                          <FormDescription className="text-xs">
                            Set expected monthly salary for bonus calculation
                          </FormDescription>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="Leave blank to auto-calculate"
                              data-testid="input-bonus-monthly-override"
                              {...field}
                              value={field.value || ""}
                              onChange={(e) => field.onChange(e.target.value || null)}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <div className="border-t pt-4 mt-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Clock className="h-4 w-4 text-blue-600" />
                      <span className="text-sm font-medium">Monthly Hours Override</span>
                    </div>
                    <p className="text-xs text-muted-foreground mb-3">
                      Override hours for specific months if you didn't log all your time. Leave blank to use logged entries.
                    </p>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                      {monthNames.map((month, index) => (
                        <div key={month} className="space-y-1">
                          <Label className="text-xs text-muted-foreground">{month}</Label>
                          <Input
                            type="number"
                            step="0.5"
                            min="0"
                            placeholder="hrs"
                            className="h-8 text-sm"
                            value={monthlyHoursOverrides[(index + 1).toString()] || ""}
                            onChange={(e) => updateMonthlyHours(index + 1, e.target.value)}
                            data-testid={`input-monthly-hours-${index + 1}`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* PDF Settings Card */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  PDF Invoice Settings
                </CardTitle>
                <CardDescription>
                  Configure which fields to display in the PDF invoice
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div className="text-sm font-medium text-muted-foreground">Header Information</div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="pdf-invoice-period"
                        checked={pdfSettings.showInvoicePeriod}
                        onCheckedChange={() => togglePdfSetting('showInvoicePeriod')}
                        data-testid="checkbox-pdf-invoice-period"
                      />
                      <Label htmlFor="pdf-invoice-period" className="text-sm">Invoice Period</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="pdf-pay-date"
                        checked={pdfSettings.showPayDate}
                        onCheckedChange={() => togglePdfSetting('showPayDate')}
                        data-testid="checkbox-pdf-pay-date"
                      />
                      <Label htmlFor="pdf-pay-date" className="text-sm">Pay Date</Label>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="text-sm font-medium text-muted-foreground">Summary Fields</div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="pdf-total-hours"
                        checked={pdfSettings.showTotalHours}
                        onCheckedChange={() => togglePdfSetting('showTotalHours')}
                        data-testid="checkbox-pdf-total-hours"
                      />
                      <Label htmlFor="pdf-total-hours" className="text-sm">Total Hours</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="pdf-total-pay"
                        checked={pdfSettings.showTotalPay}
                        onCheckedChange={() => togglePdfSetting('showTotalPay')}
                        data-testid="checkbox-pdf-total-pay"
                      />
                      <Label htmlFor="pdf-total-pay" className="text-sm">Total Pay</Label>
                    </div>
                  </div>
                </div>
                
                <div className="pt-2 border-t">
                  <div className="text-sm font-medium text-muted-foreground mb-3">Table Columns</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="pdf-dates"
                        checked={pdfSettings.showDatesColumn}
                        onCheckedChange={() => togglePdfSetting('showDatesColumn')}
                        data-testid="checkbox-pdf-dates"
                      />
                      <Label htmlFor="pdf-dates" className="text-sm">Dates</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="pdf-regular"
                        checked={pdfSettings.showRegularHours}
                        onCheckedChange={() => togglePdfSetting('showRegularHours')}
                        data-testid="checkbox-pdf-regular"
                      />
                      <Label htmlFor="pdf-regular" className="text-sm">Regular Hours</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="pdf-overtime"
                        checked={pdfSettings.showOvertimeHours}
                        onCheckedChange={() => togglePdfSetting('showOvertimeHours')}
                        data-testid="checkbox-pdf-overtime"
                      />
                      <Label htmlFor="pdf-overtime" className="text-sm">Overtime</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="pdf-holiday-regular"
                        checked={pdfSettings.showHolidayRegular}
                        onCheckedChange={() => togglePdfSetting('showHolidayRegular')}
                        data-testid="checkbox-pdf-holiday-regular"
                      />
                      <Label htmlFor="pdf-holiday-regular" className="text-sm">Reg Holiday</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="pdf-holiday-regular-ot"
                        checked={pdfSettings.showHolidayRegularOvertime}
                        onCheckedChange={() => togglePdfSetting('showHolidayRegularOvertime')}
                        data-testid="checkbox-pdf-holiday-regular-ot"
                      />
                      <Label htmlFor="pdf-holiday-regular-ot" className="text-sm">Reg Holiday OT</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="pdf-holiday-special"
                        checked={pdfSettings.showHolidaySpecial}
                        onCheckedChange={() => togglePdfSetting('showHolidaySpecial')}
                        data-testid="checkbox-pdf-holiday-special"
                      />
                      <Label htmlFor="pdf-holiday-special" className="text-sm">Spc Holiday</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="pdf-holiday-special-ot"
                        checked={pdfSettings.showHolidaySpecialOvertime}
                        onCheckedChange={() => togglePdfSetting('showHolidaySpecialOvertime')}
                        data-testid="checkbox-pdf-holiday-special-ot"
                      />
                      <Label htmlFor="pdf-holiday-special-ot" className="text-sm">Spc Holiday OT</Label>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {initialData && (
              <Card className="border-orange-200 bg-orange-50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Rate Effective Date</CardTitle>
                  <CardDescription>
                    Set an effective date to automatically recalculate rates for all existing entries from that date forward
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-col sm:flex-row gap-4">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full sm:w-[240px] justify-start text-left font-normal",
                            !effectiveDate && "text-muted-foreground"
                          )}
                          data-testid="button-effective-date"
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {effectiveDate ? format(effectiveDate, "PPP") : "Pick an effective date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto min-w-[320px] p-0" align="center" sideOffset={4}>
                        <Calendar
                          mode="single"
                          selected={effectiveDate}
                          onSelect={setEffectiveDate}
                          initialFocus
                          className="[--cell-size:2.75rem] sm:[--cell-size:3rem] p-4"
                        />
                      </PopoverContent>
                    </Popover>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleRecalculateRates}
                      disabled={!effectiveDate || recalculateRates.isPending}
                      data-testid="button-recalculate-rates"
                      className="w-full sm:w-auto"
                    >
                      <RefreshCw className={cn("mr-2 h-4 w-4", recalculateRates.isPending && "animate-spin")} />
                      {recalculateRates.isPending ? "Recalculating..." : "Recalculate Rates"}
                    </Button>
                  </div>
                  {paymentFrequency !== 'hourly' && (
                    <p className="text-sm text-muted-foreground">
                      Calculated hourly rate: {initialData.currency === 'PHP' ? '₱' : initialData.currency === 'USD' ? '$' : initialData.currency}{getHourlyRate().toFixed(2)}/hr
                    </p>
                  )}
                </CardContent>
              </Card>
            )}

            <Button type="submit" data-testid="button-save-company">Save Changes</Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
