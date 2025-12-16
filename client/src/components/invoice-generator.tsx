import { useState } from "react";
import { format, startOfMonth, endOfMonth, startOfYear, endOfYear, isWithinInterval, differenceInMonths } from "date-fns";
import type { Company, TimeEntry } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Calendar as CalendarIcon, Download, FileText, Gift } from "lucide-react";
import { useTimeEntries } from "@/hooks/use-time-entries";
import { formatNumber } from "@/lib/utils";

const calculateBIRWithholdingTax = (monthlyTaxableIncome: number): number => {
  if (monthlyTaxableIncome <= 20833) {
    return 0;
  } else if (monthlyTaxableIncome <= 33333) {
    return (monthlyTaxableIncome - 20833) * 0.20;
  } else if (monthlyTaxableIncome <= 66666) {
    return 2500 + (monthlyTaxableIncome - 33333) * 0.25;
  } else if (monthlyTaxableIncome <= 166666) {
    return 10833 + (monthlyTaxableIncome - 66666) * 0.30;
  } else if (monthlyTaxableIncome <= 666666) {
    return 40833 + (monthlyTaxableIncome - 166666) * 0.32;
  } else {
    return 200833 + (monthlyTaxableIncome - 666666) * 0.35;
  }
};

interface InvoiceGeneratorProps {
  company: Company;
}

export function InvoiceGenerator({ company }: InvoiceGeneratorProps) {
  const { data: allEntries = [] } = useTimeEntries();
  const [dateRange, setDateRange] = useState<{ from: Date; to: Date } | undefined>({
    from: startOfMonth(new Date()),
    to: endOfMonth(new Date()),
  });
  const [include13thMonth, setInclude13thMonth] = useState(false);
  const [include14thMonth, setInclude14thMonth] = useState(false);

  const calculateDeductions = (grossAmount: number) => {
    const deductions: { name: string; amount: number }[] = [];
    
    if (company.deductionsEnabled) {
      if (company.hdmfEnabled) {
        deductions.push({ name: "HDMF (Pag-IBIG)", amount: parseFloat(company.hdmfAmount?.toString() || "0") });
      }
      if (company.sssEnabled) {
        deductions.push({ name: "SSS", amount: parseFloat(company.sssAmount?.toString() || "0") });
      }
      if (company.sssWispEnabled) {
        deductions.push({ name: "SSS WISP", amount: parseFloat(company.sssWispAmount?.toString() || "0") });
      }
      if (company.philhealthEnabled) {
        deductions.push({ name: "PhilHealth", amount: parseFloat(company.philhealthAmount?.toString() || "0") });
      }
      if (company.retirementEnabled) {
        deductions.push({ name: "Retirement", amount: parseFloat(company.retirementAmount?.toString() || "0") });
      }
      if (company.withholdingTaxEnabled) {
        const fixedDeductions = deductions.reduce((acc, d) => acc + d.amount, 0);
        const taxableIncome = grossAmount - fixedDeductions;
        const withholdingTax = calculateBIRWithholdingTax(taxableIncome);
        deductions.push({ name: "Withholding Tax (BIR)", amount: withholdingTax });
      }
    }
    
    return deductions;
  };

  const calculateBonus = () => {
    const bonuses: { name: string; amount: number }[] = [];
    
    if (!dateRange?.to) return bonuses;
    
    let monthlyBonus = 0;
    
    // Check for monthly override first
    if (company.bonusMonthlyOverride && parseFloat(company.bonusMonthlyOverride.toString()) > 0) {
      // Use override value directly
      monthlyBonus = parseFloat(company.bonusMonthlyOverride.toString());
    } else {
      // Calculate from entries and/or monthly hours overrides
      const invoiceYear = dateRange.to;
      const yearStart = startOfYear(invoiceYear);
      const yearEnd = endOfYear(invoiceYear);
      
      // Parse monthly hours overrides
      let monthlyHoursOverrides: Record<string, string> = {};
      try {
        if (company.bonusMonthlyHours) {
          monthlyHoursOverrides = JSON.parse(company.bonusMonthlyHours);
        }
      } catch {
        monthlyHoursOverrides = {};
      }
      
      // Get base hourly rate for calculating override earnings
      const baseHourlyRate = parseFloat(company.hourlyRate?.toString() || "0");
      const paymentFrequency = company.paymentFrequency || 'hourly';
      const regularHours = parseFloat(company.regularHours?.toString() || "8");
      
      // Convert to hourly rate based on payment frequency
      let hourlyRateForCalc = baseHourlyRate;
      switch (paymentFrequency) {
        case 'daily': hourlyRateForCalc = baseHourlyRate / regularHours; break;
        case 'weekly': hourlyRateForCalc = baseHourlyRate / (regularHours * 5); break;
        case 'bi-weekly': hourlyRateForCalc = baseHourlyRate / (regularHours * 10); break;
        case 'semi-monthly': hourlyRateForCalc = baseHourlyRate / (regularHours * 10.875); break;
        case 'monthly': hourlyRateForCalc = baseHourlyRate / (regularHours * 21.75); break;
      }
      
      // If start date is set, use it to determine the number of months worked
      let monthsWorked = 12;
      if (company.bonusStartDate) {
        const startDate = new Date(company.bonusStartDate);
        if (startDate.getFullYear() === invoiceYear.getFullYear()) {
          monthsWorked = Math.min(12, differenceInMonths(yearEnd, startDate) + 1);
        }
      }
      
      // Calculate earnings for each month
      let totalEarnings = 0;
      
      for (let month = 1; month <= 12; month++) {
        const monthStart = new Date(invoiceYear.getFullYear(), month - 1, 1);
        const monthEnd = new Date(invoiceYear.getFullYear(), month, 0);
        
        // Check if we have an override for this month
        if (monthlyHoursOverrides[month.toString()]) {
          const overrideHours = parseFloat(monthlyHoursOverrides[month.toString()]);
          totalEarnings += overrideHours * hourlyRateForCalc;
        } else {
          // Use logged entries for this month
          const monthEntries = allEntries.filter(e => 
            e.companyId === company.id && 
            e.type === 'regular' &&
            isWithinInterval(new Date(e.date), { start: monthStart, end: monthEnd })
          );
          
          const monthEarnings = monthEntries.reduce((acc, entry) => {
            return acc + (parseFloat(entry.hours.toString()) * parseFloat(entry.rate.toString()));
          }, 0);
          totalEarnings += monthEarnings;
        }
      }
      
      // If we have a start date and limited months, prorate the bonus
      if (monthsWorked < 12 && monthsWorked > 0 && totalEarnings > 0) {
        const estimatedMonthlySalary = totalEarnings / monthsWorked;
        monthlyBonus = (estimatedMonthlySalary * monthsWorked) / 12;
      } else {
        monthlyBonus = totalEarnings / 12;
      }
    }
    
    // Apply bonus based on payout frequency (yearly = 100%, semi-annual = 50%)
    const isSemiAnnual = company.bonusPayoutFrequency === "semi-annual";
    const bonusMultiplier = isSemiAnnual ? 0.5 : 1;
    const adjustedBonus = monthlyBonus * bonusMultiplier;
    const frequencyLabel = isSemiAnnual ? " (50% - Semi-Annual)" : "";
    
    if (include13thMonth && company.thirteenthMonthEnabled) {
      bonuses.push({ name: `13th Month Pay${frequencyLabel}`, amount: adjustedBonus });
    }
    if (include14thMonth && company.fourteenthMonthEnabled) {
      bonuses.push({ name: `14th Month Pay${frequencyLabel}`, amount: adjustedBonus });
    }
    
    return bonuses;
  };

  const generateInvoice = () => {
    if (!dateRange?.from || !dateRange?.to) return null;

    const invoiceEntries = allEntries.filter(e => 
      e.companyId === company.id && 
      isWithinInterval(new Date(e.date), { start: dateRange.from!, end: dateRange.to! })
    );

    const totalHours = invoiceEntries.reduce((acc, e) => acc + parseFloat(e.hours.toString()), 0);
    
    const totalAmount = invoiceEntries.reduce((acc, entry) => {
      return acc + (parseFloat(entry.hours.toString()) * parseFloat(entry.rate.toString()));
    }, 0);

    const deductions = calculateDeductions(totalAmount);
    const totalDeductions = deductions.reduce((acc, d) => acc + d.amount, 0);
    
    const bonuses = calculateBonus();
    const totalBonus = bonuses.reduce((acc, b) => acc + b.amount, 0);
    
    const netAmount = totalAmount + totalBonus - totalDeductions;

    return { totalHours, totalAmount, invoiceEntries, deductions, totalDeductions, bonuses, totalBonus, netAmount };
  };

  const data = generateInvoice();

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Invoice Settings</CardTitle>
            <CardDescription>Select the period for this invoice.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
             <div className="grid gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      id="date"
                      variant={"outline"}
                      className={`w-full justify-start text-left font-normal`}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dateRange?.from ? (
                        dateRange.to ? (
                          <>
                            {format(dateRange.from, "LLL dd, y")} -{" "}
                            {format(dateRange.to, "LLL dd, y")}
                          </>
                        ) : (
                          format(dateRange.from, "LLL dd, y")
                        )
                      ) : (
                        <span>Pick a date range</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto min-w-[320px] p-0" align="center" sideOffset={4}>
                    <Calendar
                      initialFocus
                      mode="range"
                      defaultMonth={dateRange?.from}
                      selected={dateRange}
                      onSelect={(range: any) => setDateRange(range)}
                      numberOfMonths={1}
                      className="[--cell-size:2.75rem] sm:[--cell-size:3rem] p-4"
                    />
                  </PopoverContent>
                </Popover>
              </div>
              
              {(company.thirteenthMonthEnabled || company.fourteenthMonthEnabled) && (
                <div className="border-t pt-4 mt-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Gift className="h-4 w-4 text-green-600" />
                    <span className="text-sm font-medium">Include Bonus Pay</span>
                  </div>
                  <div className="space-y-3">
                    {company.thirteenthMonthEnabled && (
                      <div className="flex items-center justify-between">
                        <Label htmlFor="include-13th" className="text-sm">13th Month Pay</Label>
                        <Switch
                          id="include-13th"
                          checked={include13thMonth}
                          onCheckedChange={setInclude13thMonth}
                          data-testid="switch-include-13th-month"
                        />
                      </div>
                    )}
                    {company.fourteenthMonthEnabled && (
                      <div className="flex items-center justify-between">
                        <Label htmlFor="include-14th" className="text-sm">14th Month Pay</Label>
                        <Switch
                          id="include-14th"
                          checked={include14thMonth}
                          onCheckedChange={setInclude14thMonth}
                          data-testid="switch-include-14th-month"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
          </CardContent>
        </Card>

        {data && (
           <Card>
            <CardHeader>
              <CardTitle>Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Hours</span>
                <span className="font-bold">{data.totalHours.toFixed(2)}h</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Gross Amount</span>
                <span className="font-bold">{company.currency} {formatNumber(data.totalAmount)}</span>
              </div>
              
              {data.bonuses.length > 0 && (
                <>
                  <div className="border-t pt-2 mt-2">
                    <span className="text-sm font-medium text-green-700">Bonuses:</span>
                  </div>
                  {data.bonuses.map((b, i) => (
                    <div key={i} className="flex justify-between text-sm">
                      <span className="text-muted-foreground pl-2">+ {b.name}</span>
                      <span className="text-green-600">+{company.currency} {formatNumber(b.amount)}</span>
                    </div>
                  ))}
                </>
              )}

              {data.deductions.length > 0 && (
                <>
                  <div className="border-t pt-2 mt-2">
                    <span className="text-sm font-medium text-muted-foreground">Deductions:</span>
                  </div>
                  {data.deductions.map((d, i) => (
                    <div key={i} className="flex justify-between text-sm">
                      <span className="text-muted-foreground pl-2">- {d.name}</span>
                      <span className="text-red-600">-{company.currency} {formatNumber(d.amount)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-sm border-t pt-2">
                    <span className="text-muted-foreground font-medium">Total Deductions</span>
                    <span className="text-red-600 font-medium">-{company.currency} {formatNumber(data.totalDeductions)}</span>
                  </div>
                </>
              )}
              
              <div className="flex justify-between border-t pt-2 mt-2">
                <span className="text-muted-foreground font-semibold">Net Amount</span>
                <span className="font-bold text-primary text-lg">{company.currency} {formatNumber(data.netAmount)}</span>
              </div>
              
              <div className="pt-4">
                 <Button className="w-full" onClick={() => alert("Downloading PDF (Mock)...")}>
                    <Download className="mr-2 h-4 w-4" /> Download PDF
                 </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="bg-white border rounded-lg shadow-lg p-8 min-h-[500px] text-sm text-card-foreground">
         {/* Invoice Preview Mockup */}
         <div className="flex justify-between items-start mb-8">
            <div>
               <h1 className="text-2xl font-bold text-gray-900">INVOICE</h1>
               <p className="text-gray-500">#{Math.floor(Math.random() * 10000)}</p>
            </div>
            <div className="text-right">
               <h3 className="font-semibold">{company.name}</h3>
               <p className="text-gray-500">Date: {format(new Date(), 'MMM dd, yyyy')}</p>
            </div>
         </div>

         <div className="border-b pb-8 mb-8">
            <div className="flex justify-between">
               <div>
                  <p className="font-semibold text-gray-700">Bill To:</p>
                  <p className="text-gray-600">{company.name}</p>
               </div>
               <div className="text-right">
                  <p className="font-semibold text-gray-700">From:</p>
                  <p className="text-gray-600">Alex Freelancer</p>
               </div>
            </div>
         </div>

         <table className="w-full mb-8">
            <thead>
               <tr className="border-b-2 border-gray-200">
                  <th className="text-left py-2 font-semibold">Description</th>
                  <th className="text-right py-2 font-semibold">Hours</th>
                  <th className="text-right py-2 font-semibold">Rate</th>
                  <th className="text-right py-2 font-semibold">Amount</th>
               </tr>
            </thead>
            <tbody>
               {data && data.invoiceEntries.length > 0 ? (
                  data.invoiceEntries.map(entry => (
                     <tr key={entry.id} className="border-b border-gray-100">
                        <td className="py-2 text-gray-600">
                           {format(new Date(entry.date), 'MMM d')} - {entry.type} {entry.notes ? `(${entry.notes})` : ''}
                        </td>
                        <td className="text-right py-2 text-gray-600">{entry.hours}</td>
                        <td className="text-right py-2 text-gray-600">{formatNumber(parseFloat(entry.rate.toString()))}</td>
                        <td className="text-right py-2 text-gray-600">
                           {formatNumber(parseFloat(entry.hours.toString()) * parseFloat(entry.rate.toString()))}
                        </td>
                     </tr>
                  ))
               ) : (
                  <tr><td colSpan={4} className="py-4 text-center text-gray-400">No entries in this period</td></tr>
               )}
            </tbody>
         </table>

         <div className="border-t border-gray-200 pt-4 space-y-2">
            <div className="flex justify-between">
               <span className="text-gray-600">Subtotal:</span>
               <span>{company.currency} {data ? formatNumber(data.totalAmount) : '0.00'}</span>
            </div>
            
            {data && data.bonuses.length > 0 && (
              <>
                <div className="text-sm text-green-700 pt-2">Bonuses:</div>
                {data.bonuses.map((b, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-gray-500 pl-2">+ {b.name}</span>
                    <span className="text-green-600">+{company.currency} {formatNumber(b.amount)}</span>
                  </div>
                ))}
              </>
            )}
            
            {data && data.deductions.length > 0 && (
              <>
                <div className="text-sm text-gray-500 pt-2">Deductions:</div>
                {data.deductions.map((d, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-gray-500 pl-2">- {d.name}</span>
                    <span className="text-red-600">-{company.currency} {formatNumber(d.amount)}</span>
                  </div>
                ))}
              </>
            )}
            
            <div className="flex justify-between border-t border-gray-300 pt-2 mt-2">
               <span className="text-lg font-bold">Net Total:</span>
               <span className="text-lg font-bold text-primary">{company.currency} {data ? formatNumber(data.netAmount) : '0.00'}</span>
            </div>
         </div>
      </div>
    </div>
  );
}
