import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useApp } from "@/lib/store";
import { useLocation } from "wouter";
import logo from "@assets/generated_images/minimalist_abstract_geometric_logo_for_finance_app.png";

export default function LoginPage() {
  const { login } = useApp();
  const [, setLocation] = useLocation();

  const handleLogin = (provider: 'google' | 'microsoft') => {
    login(provider);
    setLocation('/dashboard');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md border-border/50 shadow-xl">
        <CardHeader className="text-center space-y-4">
          <div className="flex justify-center mb-4">
             <img src={logo} alt="Logo" className="h-16 w-16 object-contain" />
          </div>
          <CardTitle className="text-2xl font-display font-bold">Welcome back</CardTitle>
          <CardDescription>
            Sign in to manage your freelance timesheets and invoices
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button 
            variant="outline" 
            className="w-full py-6 text-base font-medium relative hover:bg-muted/50 transition-all" 
            onClick={() => handleLogin('google')}
          >
            <svg className="mr-2 h-5 w-5" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512"><path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"></path></svg>
            Continue with Google
          </Button>
          <Button 
            variant="outline" 
            className="w-full py-6 text-base font-medium relative hover:bg-muted/50 transition-all" 
            onClick={() => handleLogin('microsoft')}
          >
            <svg className="mr-2 h-5 w-5" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="microsoft" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512"><path fill="currentColor" d="M0 32h214.6v214.6H0V32zm233.4 0H448v214.6H233.4V32zM0 265.4h214.6V480H0V265.4zm233.4 0H448V480H233.4V265.4z"></path></svg>
            Continue with Microsoft
          </Button>
        </CardContent>
        <CardFooter className="justify-center text-sm text-muted-foreground">
          By clicking continue, you agree to our Terms of Service
        </CardFooter>
      </Card>
    </div>
  );
}
