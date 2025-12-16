import { useState, useEffect } from "react";
import { format } from "date-fns";
import { useCompanies } from "@/hooks/use-companies";
import { useTimeEntries, useCreateTimeEntry, useUpdateTimeEntry, useDeleteTimeEntry } from "@/hooks/use-time-entries";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarIcon, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TimeEntry } from "@shared/schema";

interface QuickAddEntryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialDate?: Date;
  initialCompanyId?: string;
  editEntry?: TimeEntry;
}

export function QuickAddEntryDialog({ open, onOpenChange, initialDate, initialCompanyId, editEntry }: QuickAddEntryDialogProps) {
  const { data: companies = [] } = useCompanies();
  const { data: entries = [] } = useTimeEntries();
  const createEntry = useCreateTimeEntry();
  const updateEntry = useUpdateTimeEntry();
  const deleteEntry = useDeleteTimeEntry();
  const [companyId, setCompanyId] = useState<string>(initialCompanyId || "");
  const [date, setDate] = useState<Date | undefined>(initialDate || new Date());
  const [hours, setHours] = useState('8');
  const [type, setType] = useState('regular');
  const [notes, setNotes] = useState('');

  const isEditing = !!editEntry;

  // Set form values when dialog opens
  useEffect(() => {
    if (open) {
      if (editEntry) {
        // Editing existing entry
        setCompanyId(editEntry.companyId);
        setDate(new Date(editEntry.date));
        setHours(editEntry.hours.toString());
        setType(editEntry.type);
        setNotes(editEntry.notes || '');
      } else {
        // Adding new entry
        if (initialDate) setDate(initialDate);
        if (initialCompanyId) setCompanyId(initialCompanyId);
        else if (companies.length > 0 && !companyId) {
          const active = companies.find(c => !c.archived);
          if (active) setCompanyId(active.id);
        }
        setHours('8');
        setType('regular');
        setNotes('');
      }
    }
  }, [open, companies, editEntry, initialDate, initialCompanyId]);

  const selectedCompany = companies.find(c => c.id === companyId);
  
  // Calculate remaining leave credits if type is leave
  const getRemainingLeaves = (leaveType: 'vacation' | 'sick') => {
    if (!selectedCompany) return 0;
    const used = entries
      .filter(e => e.companyId === companyId && e.type === `${leaveType}-leave` && (!editEntry || e.id !== editEntry.id))
      .reduce((acc, e) => acc + Number(e.hours), 0);
    
    const daysUsed = used / Number(selectedCompany.regularHours || 8);
    const total = leaveType === 'vacation' ? Number(selectedCompany.vacationLeaveCredits) : Number(selectedCompany.sickLeaveCredits);
    return Math.max(0, total - daysUsed);
  };

  const getHourlyRate = () => {
    if (!selectedCompany) return 0;
    
    const inputRate = Number(selectedCompany.hourlyRate) || 0;
    const regHours = Number(selectedCompany.regularHours) || 8;
    const frequency = selectedCompany.paymentFrequency || 'hourly';
    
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

  const calculateRate = (entryType: string) => {
    if (!selectedCompany) return 0;
    
    const baseRate = getHourlyRate();
    
    switch (entryType) {
      case 'regular':
        return baseRate;
      case 'overtime':
        return baseRate * Number(selectedCompany.overtimeRate);
      case 'holiday-regular':
        return baseRate * Number(selectedCompany.holidayRegularRate);
      case 'holiday-special':
        return baseRate * Number(selectedCompany.holidaySpecialRate);
      case 'holiday-regular-overtime':
        return baseRate * Number(selectedCompany.holidayRegularOvertimeRate);
      case 'holiday-special-overtime':
        return baseRate * Number(selectedCompany.holidaySpecialOvertimeRate);
      case 'vacation-leave':
      case 'sick-leave':
        return baseRate;
      default:
        return baseRate;
    }
  };

  const resetForm = () => {
    onOpenChange(false);
    setHours('8');
    setNotes('');
    setType('regular');
    setDate(new Date());
  };

  const handleSave = () => {
    if (date && companyId && selectedCompany) {
      const numHours = Number(hours);
      const regHours = Number(selectedCompany.regularHours || 8);
      const dateStr = format(date, 'yyyy-MM-dd');

      if (isEditing && editEntry) {
        // Update existing entry
        const rate = calculateRate(type);
        updateEntry.mutate({
          id: editEntry.id,
          entry: {
            companyId,
            date: dateStr,
            hours: numHours.toString(),
            rate: rate.toString(),
            type: type,
            notes
          }
        }, {
          onSuccess: resetForm
        });
      } else {
        // Create new entry
        if (type.includes('leave')) {
          const rate = calculateRate(type);
          createEntry.mutate({
            companyId,
            date: dateStr,
            hours: numHours.toString(),
            rate: rate.toString(),
            type: type,
            notes
          }, {
            onSuccess: resetForm
          });
        } else if (selectedCompany.overtimeEnabled && numHours > regHours && (type === 'regular' || type === 'holiday-regular' || type === 'holiday-special')) {
          // Auto-split Overtime (only if overtime is enabled)
          const regularPart = regHours;
          const overtimePart = numHours - regHours;
          
          let otType = 'overtime';
          if (type === 'holiday-regular') otType = 'holiday-regular-overtime';
          if (type === 'holiday-special') otType = 'holiday-special-overtime';

          const regularRate = calculateRate(type);
          const overtimeRate = calculateRate(otType);

          // Add Regular Part
          createEntry.mutate({
            companyId,
            date: dateStr,
            hours: regularPart.toString(),
            rate: regularRate.toString(),
            type: type,
            notes
          });
          
          // Add OT Part
          createEntry.mutate({
            companyId,
            date: dateStr,
            hours: overtimePart.toFixed(2),
            rate: overtimeRate.toString(),
            type: otType,
            notes: `${notes} (Auto OT)`
          }, {
            onSuccess: resetForm
          });
        } else {
          // Regular entry
          const rate = calculateRate(type);
          createEntry.mutate({
            companyId,
            date: dateStr,
            hours: numHours.toString(),
            rate: rate.toString(),
            type: type,
            notes
          }, {
            onSuccess: resetForm
          });
        }
      }
    }
  };

  const handleDelete = () => {
    if (editEntry) {
      deleteEntry.mutate(editEntry.id, {
        onSuccess: resetForm
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Time Entry' : 'Quick Add Time'}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label>Company</Label>
            <Select value={companyId} onValueChange={setCompanyId} disabled={isEditing}>
              <SelectTrigger>
                <SelectValue placeholder="Select company" />
              </SelectTrigger>
              <SelectContent>
                {companies.filter(c => !c.archived).map((company) => (
                  <SelectItem key={company.id} value={company.id}>
                    {company.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label>Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant={"outline"}
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !date && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date ? format(date, "PPP") : <span>Pick a date</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto min-w-[320px] p-0" align="center" sideOffset={4}>
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={setDate}
                  initialFocus
                  className="[--cell-size:2.75rem] sm:[--cell-size:3rem] p-4"
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label>Hours</Label>
              <Input 
                type="number" 
                value={hours} 
                onChange={e => setHours(e.target.value)}
                data-testid="input-hours"
              />
            </div>
            <div className="grid gap-2">
              <Label>Type</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger data-testid="select-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="regular">Regular</SelectItem>
                  {selectedCompany?.overtimeEnabled && (
                    <SelectItem value="overtime">Overtime</SelectItem>
                  )}
                  <SelectItem value="holiday-regular">Regular Holiday</SelectItem>
                  <SelectItem value="holiday-special">Special Holiday</SelectItem>
                  {selectedCompany?.overtimeEnabled && (
                    <>
                      <SelectItem value="holiday-regular-overtime">Reg. Holiday OT</SelectItem>
                      <SelectItem value="holiday-special-overtime">Spc. Holiday OT</SelectItem>
                    </>
                  )}
                  <SelectItem value="vacation-leave">Vacation Leave</SelectItem>
                  <SelectItem value="sick-leave">Sick Leave</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          {type === 'vacation-leave' && selectedCompany && (
             <div className="text-sm text-muted-foreground">
                Remaining Vacation: {getRemainingLeaves('vacation').toFixed(1)} days
             </div>
          )}
          {type === 'sick-leave' && selectedCompany && (
             <div className="text-sm text-muted-foreground">
                Remaining Sick: {getRemainingLeaves('sick').toFixed(1)} days
             </div>
          )}

          <div className="grid gap-2">
            <Label>Notes</Label>
            <Textarea 
              value={notes} 
              onChange={e => setNotes(e.target.value)} 
              placeholder="What did you work on?"
              data-testid="input-notes"
            />
          </div>
        </div>
        <DialogFooter className="flex-col sm:flex-row gap-2">
          {isEditing && (
            <Button 
              variant="destructive" 
              onClick={handleDelete}
              className="w-full sm:w-auto sm:mr-auto"
              data-testid="button-delete-entry"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </Button>
          )}
          <Button onClick={handleSave} data-testid="button-save-entry">
            {isEditing ? 'Update Entry' : 'Save Entry'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
