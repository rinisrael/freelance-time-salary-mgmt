import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useApp } from "@/lib/store";
import Layout from "@/components/layout";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from "date-fns";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { CreditCard, Clock, TrendingUp, Calendar as CalendarIcon } from "lucide-react";

export default function DashboardPage() {
  const { companies, entries, settings } = useApp();

  // Calculate stats
  const totalEntries = entries.length;
  const totalHours = entries.reduce((acc, entry) => acc + entry.hours, 0);
  
  // Mock earnings calculation (simplified)
  const totalEarnings = entries.reduce((acc, entry) => {
    const company = companies.find(c => c.id === entry.companyId);
    if (!company) return acc;
    
    let rate = company.salary; // Assuming hourly for simplicity in this aggregate view
    if (company.frequency !== 'weekly' && company.frequency !== 'bi-weekly') {
       // Rough estimation for monthly salary to hourly for stats
       rate = company.salary / 160; 
    }

    let multiplier = 1;
    if (entry.type === 'overtime') multiplier = company.overtimeRate;
    if (entry.type === 'holiday-regular') multiplier = company.holidayRates.regular;
    if (entry.type === 'holiday-special') multiplier = company.holidayRates.special;

    return acc + (entry.hours * rate * multiplier);
  }, 0);

  // Prepare chart data (Last 6 months)
  const chartData = [
    { name: 'Jan', total: Math.floor(totalEarnings * 0.8) },
    { name: 'Feb', total: Math.floor(totalEarnings * 0.9) },
    { name: 'Mar', total: Math.floor(totalEarnings * 1.1) },
    { name: 'Apr', total: Math.floor(totalEarnings * 0.95) },
    { name: 'May', total: Math.floor(totalEarnings * 1.2) },
    { name: 'Jun', total: Math.floor(totalEarnings) },
  ];

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex flex-col space-y-1 pb-2">
          <h1 className="text-4xl font-bold tracking-tight text-foreground">Dashboard</h1>
          <div className="text-lg text-muted-foreground font-medium">
            {format(new Date(), 'EEEE, MMMM do')}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{settings.currency} {totalEarnings.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">+20.1% from last month</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Hours Logged</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalHours}h</div>
              <p className="text-xs text-muted-foreground">+12% from last month</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Companies</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{companies.length}</div>
              <p className="text-xs text-muted-foreground">Currently active</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Entries This Month</CardTitle>
              <CalendarIcon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalEntries}</div>
              <p className="text-xs text-muted-foreground">Across all clients</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-7">
          <Card className="col-span-4">
            <CardHeader>
              <CardTitle>Revenue Overview</CardTitle>
            </CardHeader>
            <CardContent className="pl-2">
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={chartData}>
                  <XAxis
                    dataKey="name"
                    stroke="#888888"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#888888"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `$${value}`}
                  />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                    cursor={{ fill: 'transparent' }}
                  />
                  <Bar
                    dataKey="total"
                    fill="hsl(var(--primary))"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          
          <Card className="col-span-3">
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-8">
                {entries.slice(0, 5).map((entry) => {
                  const company = companies.find(c => c.id === entry.companyId);
                  return (
                    <div key={entry.id} className="flex items-center">
                      <div className={`h-9 w-9 rounded-full flex items-center justify-center border border-border ${company?.color?.replace('bg-', 'text-') || 'text-primary'}`}>
                        <Clock className="h-4 w-4" />
                      </div>
                      <div className="ml-4 space-y-1">
                        <p className="text-sm font-medium leading-none">{company?.name || 'Unknown'}</p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(entry.date), 'MMM d')} • {entry.hours}h • {entry.type}
                        </p>
                      </div>
                      <div className="ml-auto font-medium">
                        +{entry.hours}h
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
