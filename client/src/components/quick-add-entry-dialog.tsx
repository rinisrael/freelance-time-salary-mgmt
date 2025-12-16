import { useState, useEffect } from "react";
import { format } from "date-fns";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface QuickAddEntryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialDate?: Date;
  initialCompanyId?: string;
}

export function QuickAddEntryDialog({ open, onOpenChange, initialDate, initialCompanyId }: QuickAddEntryDialogProps) {
  const { companies, addEntry, entries } = useApp();
  const [companyId, setCompanyId] = useState<string>(initialCompanyId || "");
  const [date, setDate] = useState<Date | undefined>(initialDate || new Date());
  const [hours, setHours] = useState('8');
  const [type, setType] = useState('regular');
  const [notes, setNotes] = useState('');

  // Set default company when dialog opens or companies change
  useEffect(() => {
    if (open) {
      if (initialDate) setDate(initialDate);
      if (initialCompanyId) setCompanyId(initialCompanyId);
      else if (companies.length > 0 && !companyId) {
         // Filter out archived if selecting default
         const active = companies.find(c => c.status !== 'archived');
         if (active) setCompanyId(active.id);
      }
    }
  }, [open, companies, companyId, initialDate, initialCompanyId]);

  const selectedCompany = companies.find(c => c.id === companyId);
  
  // Calculate remaining leave credits if type is leave
  const getRemainingLeaves = (leaveType: 'vacation' | 'sick') => {
    if (!selectedCompany) return 0;
    const used = entries
      .filter(e => e.companyId === companyId && e.type === `${leaveType}-leave`)
      .reduce((acc, e) => acc + e.hours, 0); // Assuming 1 day = 8 hours, or just tracking hours?
      // Usually credits are in days, but input is hours. Let's assume credits are in Days.
      // So used / regularHours = days used.
    
    const daysUsed = used / (selectedCompany.regularHours || 8);
    const total = leaveType === 'vacation' ? selectedCompany.leaveCredits.vacation : selectedCompany.leaveCredits.sick;
    return Math.max(0, total - daysUsed);
  };

  const handleSave = () => {
    if (date && companyId && selectedCompany) {
      const numHours = Number(hours);
      const regHours = selectedCompany.regularHours || 8;

      if (type.includes('leave')) {
        addEntry({
          companyId,
          date: date,
          hours: numHours,
          type: type as any,
          notes
        });
      } else if (numHours > regHours && (type === 'regular' || type === 'holiday-regular' || type === 'holiday-special')) {
         // Auto-split Overtime
         const regularPart = regHours;
         const overtimePart = numHours - regHours;
         
         let otType = 'overtime';
         if (type === 'holiday-regular') otType = 'holiday-regular-overtime';
         if (type === 'holiday-special') otType = 'holiday-special-overtime';

         // Add Regular Part
         addEntry({
           companyId, date, hours: regularPart, type: type as any, notes
         });
         // Add OT Part
         addEntry({
           companyId, date, hours: Number(overtimePart.toFixed(2)), type: otType as any, notes: `${notes} (Auto OT)`
         });
      } else {
         // Regular entry
         addEntry({
          companyId,
          date: date,
          hours: numHours,
          type: type as any,
          notes
        });
      }

      onOpenChange(false);
      setHours('8');
      setNotes('');
      setDate(new Date());
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Quick Add Time</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label>Company</Label>
            <Select value={companyId} onValueChange={setCompanyId}>
              <SelectTrigger>
                <SelectValue placeholder="Select company" />
              </SelectTrigger>
              <SelectContent>
                {companies.filter(c => c.status !== 'archived').map((company) => (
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
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={setDate}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label>Hours</Label>
              <Input type="number" value={hours} onChange={e => setHours(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label>Type</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="regular">Regular</SelectItem>
                  <SelectItem value="overtime">Overtime</SelectItem>
                  <SelectItem value="holiday-regular">Regular Holiday</SelectItem>
                  <SelectItem value="holiday-special">Special Holiday</SelectItem>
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
            />
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleSave}>Save Entry</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
