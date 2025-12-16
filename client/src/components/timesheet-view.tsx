import { useState, useRef, useEffect } from "react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, getDay } from "date-fns";
import type { Company, TimeEntry } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Calendar as CalendarIcon, List, Plus, ChevronLeft, ChevronRight, Pencil, Download, Upload, Clock } from "lucide-react";
import { useTimeEntries, useCreateTimeEntry } from "@/hooks/use-time-entries";
import { useUpdateCompany } from "@/hooks/use-companies";
import { useToast } from "@/hooks/use-toast";
import { getHoliday } from "@/lib/holidays";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import * as XLSX from "xlsx";

import { QuickAddEntryDialog } from "@/components/quick-add-entry-dialog";

interface TimesheetViewProps {
  company: Company;
}

export function TimesheetView({ company }: TimesheetViewProps) {
  const { data: allEntries = [] } = useTimeEntries();
  const createEntryMutation = useCreateTimeEntry();
  const updateCompanyMutation = useUpdateCompany();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TimeEntry | undefined>(undefined);
  const [isImporting, setIsImporting] = useState(false);
  const [showOverrideConfirm, setShowOverrideConfirm] = useState(false);
  const [pendingOverrideHours, setPendingOverrideHours] = useState<string>("");

  const companyEntries = allEntries.filter(e => e.companyId === company.id);

  // Get current month's override hours
  const getCurrentMonthOverride = () => {
    try {
      const overrides = company.bonusMonthlyHours ? JSON.parse(company.bonusMonthlyHours) : {};
      const monthKey = (currentMonth.getMonth() + 1).toString();
      return overrides[monthKey] || "";
    } catch {
      return "";
    }
  };

  const [monthlyOverrideInput, setMonthlyOverrideInput] = useState(getCurrentMonthOverride());

  // Update input when month changes
  useEffect(() => {
    setMonthlyOverrideInput(getCurrentMonthOverride());
  }, [currentMonth, company.bonusMonthlyHours]);

  // Check if current month has logged entries
  const currentMonthEntries = companyEntries.filter(e => 
    isSameMonth(new Date(e.date), currentMonth) && e.type === 'regular'
  );
  const hasLoggedEntries = currentMonthEntries.length > 0;
  const loggedHours = currentMonthEntries.reduce((acc, e) => acc + parseFloat(e.hours.toString()), 0);

  const handleOverrideSubmit = () => {
    if (hasLoggedEntries && monthlyOverrideInput && parseFloat(monthlyOverrideInput) > 0) {
      setPendingOverrideHours(monthlyOverrideInput);
      setShowOverrideConfirm(true);
    } else {
      saveOverride(monthlyOverrideInput);
    }
  };

  const saveOverride = (hours: string) => {
    try {
      const overrides = company.bonusMonthlyHours ? JSON.parse(company.bonusMonthlyHours) : {};
      const monthKey = (currentMonth.getMonth() + 1).toString();
      
      if (hours && parseFloat(hours) > 0) {
        overrides[monthKey] = hours;
      } else {
        delete overrides[monthKey];
      }
      
      const newOverrides = Object.keys(overrides).length > 0 ? JSON.stringify(overrides) : null;
      
      updateCompanyMutation.mutate({
        id: company.id,
        company: { bonusMonthlyHours: newOverrides }
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save override hours",
        variant: "destructive",
      });
    }
  };

  const handleConfirmOverride = () => {
    saveOverride(pendingOverrideHours);
    setShowOverrideConfirm(false);
    setPendingOverrideHours("");
  };

  const handleKeepLogged = () => {
    setMonthlyOverrideInput("");
    setShowOverrideConfirm(false);
    setPendingOverrideHours("");
  };

  const handleExportExcel = () => {
    const monthEntries = companyEntries
      .filter(e => isSameMonth(new Date(e.date), currentMonth))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const exportData = monthEntries.map(entry => ({
      Date: format(new Date(entry.date), 'yyyy-MM-dd'),
      Type: entry.type,
      Hours: parseFloat(entry.hours.toString()),
      Rate: parseFloat(entry.rate.toString()),
      Amount: parseFloat(entry.hours.toString()) * parseFloat(entry.rate.toString()),
      Notes: entry.notes || '',
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Timesheet");
    
    const colWidths = [{ wch: 12 }, { wch: 20 }, { wch: 8 }, { wch: 12 }, { wch: 15 }, { wch: 30 }];
    ws['!cols'] = colWidths;

    XLSX.writeFile(wb, `${company.name}_Timesheet_${format(currentMonth, 'yyyy-MM')}.xlsx`);
    
    toast({
      title: "Export Successful",
      description: `Exported ${exportData.length} entries to Excel`,
    });
  };

  const handleImportExcel = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    const reader = new FileReader();
    
    reader.onload = async (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet) as any[];

        let importCount = 0;
        for (const row of jsonData) {
          const date = row.Date || row.date;
          const type = row.Type || row.type || 'regular';
          const hours = parseFloat(row.Hours || row.hours || '0');
          const rate = parseFloat(row.Rate || row.rate || company.hourlyRate || '0');
          const notes = row.Notes || row.notes || '';

          if (date && hours > 0) {
            await createEntryMutation.mutateAsync({
              companyId: company.id,
              date: typeof date === 'number' 
                ? format(new Date((date - 25569) * 86400 * 1000), 'yyyy-MM-dd')
                : date,
              hours: hours.toString(),
              rate: rate.toString(),
              type: type,
              notes: notes,
            });
            importCount++;
          }
        }

        toast({
          title: "Import Successful",
          description: `Imported ${importCount} time entries`,
        });
      } catch (error) {
        toast({
          title: "Import Failed",
          description: "Please check your Excel file format",
          variant: "destructive",
        });
      } finally {
        setIsImporting(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    };

    reader.readAsArrayBuffer(file);
  };

  const days = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  });

  // Parse company workdays (default to Mon-Fri if not set)
  const companyWorkdays: number[] = (() => {
    try {
      return company.workdays ? JSON.parse(company.workdays) : [1, 2, 3, 4, 5];
    } catch {
      return [1, 2, 3, 4, 5];
    }
  })();

  // Calculate workdays in current month
  const workdaysInMonth = days.filter(day => companyWorkdays.includes(getDay(day)));
  const workdayCount = workdaysInMonth.length;

  // Override is now "hours per workday" - each workday gets this amount
  const overrideHoursPerDay = getCurrentMonthOverride();
  const hoursPerWorkday = overrideHoursPerDay ? parseFloat(overrideHoursPerDay) : 0;
  const totalOverrideHours = hoursPerWorkday * workdayCount;

  // Check if a day is a workday for this company
  const isWorkday = (day: Date) => companyWorkdays.includes(getDay(day));

  const nextMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
  const prevMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));

  const handleDayClick = (date: Date) => {
    setSelectedDate(date);
    setEditingEntry(undefined);
    setIsDialogOpen(true);
  };

  const handleEntryClick = (entry: TimeEntry, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingEntry(entry);
    setSelectedDate(new Date(entry.date));
    setIsDialogOpen(true);
  };

  const handleDialogClose = (open: boolean) => {
    setIsDialogOpen(open);
    if (!open) {
      setEditingEntry(undefined);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={prevMonth} data-testid="button-prev-month">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-lg font-semibold w-32 text-center">
            {format(currentMonth, 'MMMM yyyy')}
          </span>
          <Button variant="outline" size="icon" onClick={nextMonth} data-testid="button-next-month">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-muted p-1 rounded-lg">
            <Button 
              variant={viewMode === 'calendar' ? 'secondary' : 'ghost'} 
              size="sm"
              onClick={() => setViewMode('calendar')}
              data-testid="button-view-calendar"
            >
              <CalendarIcon className="h-4 w-4 mr-2" />
              Calendar
            </Button>
            <Button 
              variant={viewMode === 'list' ? 'secondary' : 'ghost'} 
              size="sm"
              onClick={() => setViewMode('list')}
              data-testid="button-view-list"
            >
              <List className="h-4 w-4 mr-2" />
              List
            </Button>
          </div>
          
          <div className="flex items-center gap-1">
            <Button 
              variant="outline" 
              size="sm"
              onClick={handleExportExcel}
              data-testid="button-export-excel"
            >
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImportExcel}
              accept=".xlsx,.xls"
              className="hidden"
            />
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={isImporting}
              data-testid="button-import-excel"
            >
              <Upload className="h-4 w-4 mr-2" />
              {isImporting ? 'Importing...' : 'Import'}
            </Button>
          </div>
        </div>
      </div>

      {/* Monthly Hours Summary & Override */}
      <div className="flex items-center justify-between gap-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
        <div className="flex items-center gap-3">
          <Clock className="h-4 w-4 text-blue-600 flex-shrink-0" />
          <div>
            <div className="flex items-center gap-4 text-sm flex-wrap">
              <span className="text-blue-900">
                <span className="font-medium">Logged:</span> {loggedHours.toFixed(1)}h
              </span>
              {getCurrentMonthOverride() && (
                <span className="text-orange-700 font-medium">
                  Override: {hoursPerWorkday.toFixed(1)}h/day × {workdayCount} days = {totalOverrideHours.toFixed(1)}h
                </span>
              )}
              <span className="text-blue-900 font-bold border-l pl-4 border-blue-300">
                Total: {getCurrentMonthOverride() ? totalOverrideHours.toFixed(1) : loggedHours.toFixed(1)}h
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            step="0.5"
            min="0"
            placeholder="Hrs/day"
            className="h-8 w-20 text-sm"
            value={monthlyOverrideInput}
            onChange={(e) => setMonthlyOverrideInput(e.target.value)}
            data-testid="input-workday-hours-override"
          />
          <Button 
            size="sm" 
            variant="secondary"
            onClick={handleOverrideSubmit}
            disabled={updateCompanyMutation.isPending}
            data-testid="button-save-monthly-override"
          >
            {updateCompanyMutation.isPending ? 'Saving...' : 'Save'}
          </Button>
          {getCurrentMonthOverride() && (
            <Button 
              size="sm" 
              variant="ghost"
              onClick={() => {
                setMonthlyOverrideInput("");
                saveOverride("");
              }}
              data-testid="button-clear-monthly-override"
            >
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Confirmation Dialog */}
      <AlertDialog open={showOverrideConfirm} onOpenChange={setShowOverrideConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Override Logged Hours?</AlertDialogTitle>
            <AlertDialogDescription>
              You have {loggedHours.toFixed(1)} hours already logged for {format(currentMonth, 'MMMM yyyy')}. 
              Setting {pendingOverrideHours} hours per workday ({workdayCount} workdays = {(parseFloat(pendingOverrideHours || "0") * workdayCount).toFixed(1)}h total) will replace logged hours for bonus calculation.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleKeepLogged}>Keep Logged Hours</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmOverride}>Use Override</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {viewMode === 'calendar' ? (
        <div className="grid grid-cols-7 gap-px bg-muted rounded-lg overflow-hidden border shadow-sm">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="bg-background p-2 text-center text-sm font-medium text-muted-foreground">
              {day}
            </div>
          ))}
          {/* Padding for start of month */}
          {Array.from({ length: getDay(days[0]) }).map((_, i) => (
             <div key={`pad-${i}`} className="bg-background/50 h-32" />
          ))}
          {days.map(day => {
            const dayEntries = companyEntries.filter(e => isSameDay(new Date(e.date), day));
            const totalHours = dayEntries.reduce((acc, e) => acc + parseFloat(e.hours.toString()), 0);
            const holiday = getHoliday(day);
            const dayIsWorkday = isWorkday(day);
            const showDistributedHours = overrideHoursPerDay && dayIsWorkday && hoursPerWorkday > 0;
            
            return (
              <div 
                key={day.toISOString()} 
                className={`bg-background min-h-32 p-2 hover:bg-muted/50 cursor-pointer transition-colors border-t group relative ${isSameDay(day, new Date()) ? 'bg-blue-50/50' : ''} ${holiday?.type === 'regular' ? 'bg-red-50' : ''} ${holiday?.type === 'special' ? 'bg-amber-50' : ''} ${!dayIsWorkday && !holiday ? 'bg-gray-50/70' : ''}`}
                onClick={() => handleDayClick(day)}
                data-testid={`calendar-day-${format(day, 'yyyy-MM-dd')}`}
              >
                <div className="flex justify-between items-start">
                  <span className={`text-sm font-medium h-7 w-7 flex items-center justify-center rounded-full ${isSameDay(day, new Date()) ? 'bg-primary text-primary-foreground' : !dayIsWorkday ? 'text-gray-400' : 'text-muted-foreground'}`}>
                    {format(day, 'd')}
                  </span>
                  <div className="flex flex-col items-end gap-0.5">
                    {showDistributedHours && (
                      <span className="text-[10px] font-medium text-orange-600 bg-orange-100 px-1.5 py-0.5 rounded" title="Override hours per workday">
                        {hoursPerWorkday.toFixed(1)}h
                      </span>
                    )}
                    {totalHours > 0 && (
                      <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                        {totalHours}h
                      </span>
                    )}
                  </div>
                </div>
                {holiday && (
                  <div className={`text-[10px] font-medium mt-1 px-1.5 py-0.5 rounded truncate ${holiday.type === 'regular' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                    {holiday.name}
                  </div>
                )}
                <div className="mt-1 space-y-1">
                  {dayEntries.map(entry => (
                    <div 
                      key={entry.id} 
                      className="text-xs truncate px-1.5 py-1 rounded bg-muted text-foreground border border-border/50 hover:bg-primary/10 hover:border-primary/30 cursor-pointer transition-colors"
                      onClick={(e) => handleEntryClick(entry, e)}
                      data-testid={`entry-${entry.id}`}
                    >
                       {entry.type === 'regular' ? '' : <span className="text-[10px] font-bold text-amber-600 mr-1 uppercase">{entry.type.charAt(0)}</span>}
                       {entry.notes || (entry.type === 'vacation-leave' || entry.type === 'sick-leave' ? 'Leave' : 'Worked')}
                    </div>
                  ))}
                </div>
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                  <Plus className="h-8 w-8 text-muted-foreground/20" />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
             <div className="relative w-full overflow-auto">
              <table className="w-full caption-bottom text-sm">
                <thead className="[&_tr]:border-b">
                  <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Date</th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Type</th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Hours</th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Notes</th>
                    <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="[&_tr:last-child]:border-0">
                  {companyEntries
                    .filter(e => isSameMonth(new Date(e.date), currentMonth))
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .map(entry => (
                    <tr 
                      key={entry.id} 
                      className="border-b transition-colors hover:bg-muted/50 cursor-pointer"
                      onClick={(e) => handleEntryClick(entry, e)}
                      data-testid={`row-entry-${entry.id}`}
                    >
                      <td className="p-4 align-middle">{format(new Date(entry.date), 'MMM d, yyyy')}</td>
                      <td className="p-4 align-middle capitalize">{entry.type.replace(/-/g, ' ')}</td>
                      <td className="p-4 align-middle">{entry.hours}h</td>
                      <td className="p-4 align-middle text-muted-foreground">{entry.notes || '-'}</td>
                      <td className="p-4 align-middle text-right">
                         <Button 
                           variant="ghost" 
                           size="sm" 
                           onClick={(e) => handleEntryClick(entry, e)}
                           data-testid={`button-edit-${entry.id}`}
                         >
                           <Pencil className="h-4 w-4 mr-1" />
                           Edit
                         </Button>
                      </td>
                    </tr>
                  ))}
                  {companyEntries.filter(e => isSameMonth(new Date(e.date), currentMonth)).length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-muted-foreground">
                        No time entries for this month. Click a day in the calendar view to add one.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
             </div>
          </CardContent>
        </Card>
      )}

      <QuickAddEntryDialog 
        open={isDialogOpen} 
        onOpenChange={handleDialogClose} 
        initialDate={selectedDate || new Date()} 
        initialCompanyId={company.id}
        editEntry={editingEntry}
      />
    </div>
  );
}
