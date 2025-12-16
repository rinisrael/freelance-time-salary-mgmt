import { useState } from "react";
import { format, startOfMonth, endOfMonth, isWithinInterval } from "date-fns";
import type { Company, TimeEntry } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarIcon, Download, FileText } from "lucide-react";
import { useTimeEntries } from "@/hooks/use-time-entries";

interface InvoiceGeneratorProps {
  company: Company;
}

export function InvoiceGenerator({ company }: InvoiceGeneratorProps) {
  const { data: allEntries = [] } = useTimeEntries();
  const [dateRange, setDateRange] = useState<{ from: Date; to: Date } | undefined>({
    from: startOfMonth(new Date()),
    to: endOfMonth(new Date()),
  });

  const calculateDeductions = () => {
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
    }
    
    return deductions;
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

    const deductions = calculateDeductions();
    const totalDeductions = deductions.reduce((acc, d) => acc + d.amount, 0);
    const netAmount = totalAmount - totalDeductions;

    return { totalHours, totalAmount, invoiceEntries, deductions, totalDeductions, netAmount };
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
                <span className="font-bold">{company.currency} {data.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              
              {data.deductions.length > 0 && (
                <>
                  <div className="border-t pt-2 mt-2">
                    <span className="text-sm font-medium text-muted-foreground">Deductions:</span>
                  </div>
                  {data.deductions.map((d, i) => (
                    <div key={i} className="flex justify-between text-sm">
                      <span className="text-muted-foreground pl-2">- {d.name}</span>
                      <span className="text-red-600">-{company.currency} {d.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-sm border-t pt-2">
                    <span className="text-muted-foreground font-medium">Total Deductions</span>
                    <span className="text-red-600 font-medium">-{company.currency} {data.totalDeductions.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                </>
              )}
              
              <div className="flex justify-between border-t pt-2 mt-2">
                <span className="text-muted-foreground font-semibold">Net Amount</span>
                <span className="font-bold text-primary text-lg">{company.currency} {data.netAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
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
                        <td className="text-right py-2 text-gray-600">{parseFloat(entry.rate.toString()).toLocaleString()}</td>
                        <td className="text-right py-2 text-gray-600">
                           {(parseFloat(entry.hours.toString()) * parseFloat(entry.rate.toString())).toLocaleString()}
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
               <span>{company.currency} {data?.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            
            {data && data.deductions.length > 0 && (
              <>
                <div className="text-sm text-gray-500 pt-2">Deductions:</div>
                {data.deductions.map((d, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-gray-500 pl-2">- {d.name}</span>
                    <span className="text-red-600">-{company.currency} {d.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                ))}
              </>
            )}
            
            <div className="flex justify-between border-t border-gray-300 pt-2 mt-2">
               <span className="text-lg font-bold">Net Total:</span>
               <span className="text-lg font-bold text-primary">{company.currency} {data?.netAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
         </div>
      </div>
    </div>
  );
}
