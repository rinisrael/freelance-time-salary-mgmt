import { useState } from "react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, getDay } from "date-fns";
import { Company, TimeEntry, useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar as CalendarIcon, List, Plus, ChevronLeft, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface TimesheetViewProps {
  company: Company;
}

export function TimesheetView({ company }: TimesheetViewProps) {
  const { entries, addEntry, updateEntry, deleteEntry } = useApp();
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const companyEntries = entries.filter(e => e.companyId === company.id);

  const days = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  });

  const nextMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
  const prevMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));

  const handleDayClick = (date: Date) => {
    setSelectedDate(date);
    setIsDialogOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={prevMonth}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-lg font-semibold w-32 text-center">
            {format(currentMonth, 'MMMM yyyy')}
          </span>
          <Button variant="outline" size="icon" onClick={nextMonth}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex items-center gap-2 bg-muted p-1 rounded-lg">
          <Button 
            variant={viewMode === 'calendar' ? 'secondary' : 'ghost'} 
            size="sm"
            onClick={() => setViewMode('calendar')}
          >
            <CalendarIcon className="h-4 w-4 mr-2" />
            Calendar
          </Button>
          <Button 
            variant={viewMode === 'list' ? 'secondary' : 'ghost'} 
            size="sm"
            onClick={() => setViewMode('list')}
          >
            <List className="h-4 w-4 mr-2" />
            List
          </Button>
        </div>
      </div>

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
            const totalHours = dayEntries.reduce((acc, e) => acc + e.hours, 0);
            
            return (
              <div 
                key={day.toISOString()} 
                className={`bg-background min-h-32 p-2 hover:bg-muted/50 cursor-pointer transition-colors border-t group relative ${isSameDay(day, new Date()) ? 'bg-blue-50/50' : ''}`}
                onClick={() => handleDayClick(day)}
              >
                <div className="flex justify-between items-start">
                  <span className={`text-sm font-medium h-7 w-7 flex items-center justify-center rounded-full ${isSameDay(day, new Date()) ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}>
                    {format(day, 'd')}
                  </span>
                  {totalHours > 0 && (
                    <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                      {totalHours}h
                    </span>
                  )}
                </div>
                <div className="mt-2 space-y-1">
                  {dayEntries.map(entry => (
                    <div key={entry.id} className="text-xs truncate px-1.5 py-0.5 rounded bg-muted text-foreground border border-border/50">
                       {entry.type === 'regular' ? '' : <span className="text-[10px] font-bold text-amber-600 mr-1 uppercase">{entry.type.charAt(0)}</span>}
                       {entry.notes || 'Worked'}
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
                    <tr key={entry.id} className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                      <td className="p-4 align-middle">{format(new Date(entry.date), 'MMM d, yyyy')}</td>
                      <td className="p-4 align-middle capitalize">{entry.type.replace('-', ' ')}</td>
                      <td className="p-4 align-middle">{entry.hours}h</td>
                      <td className="p-4 align-middle text-muted-foreground">{entry.notes || '-'}</td>
                      <td className="p-4 align-middle text-right">
                         <Button variant="ghost" size="sm" onClick={() => deleteEntry(entry.id)}>Delete</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
             </div>
          </CardContent>
        </Card>
      )}

      <EntryDialog 
        open={isDialogOpen} 
        onOpenChange={setIsDialogOpen} 
        date={selectedDate} 
        companyId={company.id}
        addEntry={addEntry}
      />
    </div>
  );
}

function EntryDialog({ open, onOpenChange, date, companyId, addEntry }: any) {
  const [hours, setHours] = useState('8');
  const [type, setType] = useState('regular');
  const [notes, setNotes] = useState('');

  const handleSave = () => {
    if (date) {
      addEntry({
        companyId,
        date: date,
        hours: Number(hours),
        type,
        notes
      });
      onOpenChange(false);
      setHours('8');
      setNotes('');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Time Entry - {date ? format(date, 'MMM d') : ''}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Hours Worked</Label>
              <Input type="number" value={hours} onChange={e => setHours(e.target.value)} />
            </div>
            <div className="space-y-2">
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
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Notes</Label>
            <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="What did you work on?" />
          </div>
          <Button onClick={handleSave} className="w-full">Save Entry</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
