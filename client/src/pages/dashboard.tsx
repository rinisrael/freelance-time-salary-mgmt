import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCompanies } from "@/hooks/use-companies";
import { useTimeEntries } from "@/hooks/use-time-entries";
import Layout from "@/components/layout";
import { format, startOfMonth, endOfMonth, isWithinInterval } from "date-fns";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { CreditCard, Clock, TrendingUp, Calendar as CalendarIcon, Wallet } from "lucide-react";

export default function DashboardPage() {
  const { data: companies = [], isLoading: loadingCompanies } = useCompanies();
  const { data: entries = [], isLoading: loadingEntries } = useTimeEntries();

  if (loadingCompanies || loadingEntries) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading...</p>
          </div>
        </div>
      </Layout>
    );
  }

  // Filter active companies
  const activeCompanies = companies.filter(c => !c.archived);

  // Calculate stats
  const totalEntries = entries.length;
  const totalHours = entries.reduce((acc, entry) => acc + parseFloat(entry.hours), 0);
  
  // Calculate earnings (hours × rate)
  const totalEarnings = entries.reduce((acc, entry) => {
    return acc + (parseFloat(entry.hours) * parseFloat(entry.rate));
  }, 0);

  // Calculate current month's net salary
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  
  const monthlyData = activeCompanies.map(company => {
    const monthEntries = entries.filter(e => 
      e.companyId === company.id && 
      isWithinInterval(new Date(e.date), { start: monthStart, end: monthEnd })
    );
    
    const grossEarnings = monthEntries.reduce((acc, e) => 
      acc + (parseFloat(e.hours) * parseFloat(e.rate)), 0
    );
    
    // Calculate deductions if enabled
    let totalDeductions = 0;
    if (company.deductionsEnabled) {
      if (company.hdmfEnabled) totalDeductions += parseFloat(company.hdmfAmount?.toString() || "0");
      if (company.sssEnabled) totalDeductions += parseFloat(company.sssAmount?.toString() || "0");
      if (company.sssWispEnabled) totalDeductions += parseFloat(company.sssWispAmount?.toString() || "0");
      if (company.philhealthEnabled) totalDeductions += parseFloat(company.philhealthAmount?.toString() || "0");
      if (company.retirementEnabled) totalDeductions += parseFloat(company.retirementAmount?.toString() || "0");
    }
    
    return { grossEarnings, totalDeductions, netEarnings: grossEarnings - totalDeductions };
  });
  
  const monthlyGross = monthlyData.reduce((acc, d) => acc + d.grossEarnings, 0);
  const monthlyDeductions = monthlyData.reduce((acc, d) => acc + d.totalDeductions, 0);
  const monthlyNet = monthlyData.reduce((acc, d) => acc + d.netEarnings, 0);

  // Simple chart data placeholder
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

        <Card className="bg-gradient-to-r from-primary/10 to-primary/5 border-primary/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-lg font-semibold">Net Salary This Month</CardTitle>
            <Wallet className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-primary" data-testid="text-monthly-net">
              ₱{monthlyNet.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="flex gap-4 mt-2 text-sm">
              <span className="text-muted-foreground">
                Gross: ₱{monthlyGross.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
              {monthlyDeductions > 0 && (
                <span className="text-red-600">
                  Deductions: -₱{monthlyDeductions.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1">{format(now, 'MMMM yyyy')}</p>
          </CardContent>
        </Card>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-total-revenue">
                ₱{totalEarnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <p className="text-xs text-muted-foreground">All-time earnings</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Hours Logged</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-total-hours">{totalHours.toFixed(1)}h</div>
              <p className="text-xs text-muted-foreground">Total tracked time</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Companies</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-active-companies">{activeCompanies.length}</div>
              <p className="text-xs text-muted-foreground">Currently active</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Entries</CardTitle>
              <CalendarIcon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-total-entries">{totalEntries}</div>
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
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="col-span-3">
            <CardHeader>
              <CardTitle>Recent Companies</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {activeCompanies.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No companies yet. Add one to get started!
                  </p>
                ) : (
                  activeCompanies.slice(0, 5).map((company) => {
                    const companyEntries = entries.filter(e => e.companyId === company.id);
                    const companyHours = companyEntries.reduce((acc, e) => acc + parseFloat(e.hours), 0);
                    const companyEarnings = companyEntries.reduce((acc, e) => acc + parseFloat(e.hours) * parseFloat(e.rate), 0);

                    return (
                      <div key={company.id} className="flex items-center">
                        <div className="flex-1 space-y-1">
                          <p className="text-sm font-medium leading-none">{company.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {companyHours.toFixed(1)}h logged
                          </p>
                        </div>
                        <div className="text-sm font-medium">
                          ${companyEarnings.toFixed(2)}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
