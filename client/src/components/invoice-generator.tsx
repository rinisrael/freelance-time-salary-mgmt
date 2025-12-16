import { useState } from "react";
import { format, startOfMonth, endOfMonth, isWithinInterval } from "date-fns";
import { Company, useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarIcon, Download, FileText } from "lucide-react";

interface InvoiceGeneratorProps {
  company: Company;
}

export function InvoiceGenerator({ company }: InvoiceGeneratorProps) {
  const { entries } = useApp();
  const [dateRange, setDateRange] = useState<{ from: Date; to: Date } | undefined>({
    from: startOfMonth(new Date()),
    to: endOfMonth(new Date()),
  });

  const generateInvoice = () => {
    if (!dateRange?.from || !dateRange?.to) return null;

    const invoiceEntries = entries.filter(e => 
      e.companyId === company.id && 
      isWithinInterval(new Date(e.date), { start: dateRange.from!, end: dateRange.to! })
    );

    const totalHours = invoiceEntries.reduce((acc, e) => acc + e.hours, 0);
    
    // Rough calculation logic (same as Dashboard)
    const totalAmount = invoiceEntries.reduce((acc, entry) => {
      let rate = company.salary; 
      if (company.frequency !== 'weekly' && company.frequency !== 'bi-weekly') {
         // Assuming monthly salary, convert to hourly roughly for this calc
         // In a real app, this logic would be more complex based on "days worked" vs "monthly salary"
         // For now, we treat salary as a "rate" basis
         rate = company.salary / 160; 
      }

      let multiplier = 1;
      if (entry.type === 'overtime') multiplier = company.overtimeRate;
      if (entry.type === 'holiday-regular') multiplier = company.holidayRates.regular;
      if (entry.type === 'holiday-special') multiplier = company.holidayRates.special;

      return acc + (entry.hours * rate * multiplier);
    }, 0);

    return { totalHours, totalAmount, invoiceEntries };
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
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      initialFocus
                      mode="range"
                      defaultMonth={dateRange?.from}
                      selected={dateRange}
                      onSelect={(range: any) => setDateRange(range)}
                      numberOfMonths={2}
                    />
                  </PopoverContent>
                </Popover>
              </div>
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
                <span className="font-bold">{data.totalHours}h</span>
              </div>
               <div className="flex justify-between">
                <span className="text-muted-foreground">Total Amount</span>
                <span className="font-bold text-primary">{company.currency} {data.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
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
                        <td className="text-right py-2 text-gray-600">{company.salary}</td>
                        <td className="text-right py-2 text-gray-600">
                           {(entry.hours * company.salary).toLocaleString()}
                        </td>
                     </tr>
                  ))
               ) : (
                  <tr><td colSpan={4} className="py-4 text-center text-gray-400">No entries in this period</td></tr>
               )}
            </tbody>
         </table>

         <div className="flex justify-end border-t border-gray-200 pt-4">
            <div className="text-right">
               <p className="text-lg font-bold">Total: {company.currency} {data?.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
            </div>
         </div>
      </div>
    </div>
  );
}
