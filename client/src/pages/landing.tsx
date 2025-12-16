import { Button } from "@/components/ui/button";
import { TrendingUp, Calendar, Shield } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-50">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto text-center">
          <div className="mb-8">
            <img src="/logo.svg" alt="FreelanceTime" className="w-20 h-20 mx-auto mb-4" />
            <h1 className="text-5xl font-bold mb-4">FreelanceTime</h1>
            <p className="text-xl text-gray-600 mb-8">
              Track your time across multiple companies with automatic overtime calculation and leave management
            </p>
          </div>

          <div className="space-y-4">
            <Button
              size="lg"
              className="text-lg px-8 py-6"
              onClick={() => window.location.href = "/api/login"}
              data-testid="button-login"
            >
              Get Started
            </Button>
            <p className="text-sm text-gray-500">
              Sign in with Google, GitHub, Apple, or email and password
            </p>
          </div>

          <div className="mt-16 grid md:grid-cols-3 gap-8">
            <div className="p-6 bg-white rounded-xl shadow-sm">
              <TrendingUp className="w-12 h-12 mx-auto text-blue-600 mb-4" />
              <h3 className="text-lg font-semibold mb-2">Multi-Company Support</h3>
              <p className="text-gray-600">
                Track time for multiple clients with different pay rates and schedules
              </p>
            </div>

            <div className="p-6 bg-white rounded-xl shadow-sm">
              <Calendar className="w-12 h-12 mx-auto text-blue-600 mb-4" />
              <h3 className="text-lg font-semibold mb-2">Auto Overtime</h3>
              <p className="text-gray-600">
                Automatically split entries into regular and overtime based on your configured hours
              </p>
            </div>

            <div className="p-6 bg-white rounded-xl shadow-sm">
              <Shield className="w-12 h-12 mx-auto text-blue-600 mb-4" />
              <h3 className="text-lg font-semibold mb-2">Leave Tracking</h3>
              <p className="text-gray-600">
                Manage vacation and sick leave credits with automatic balance updates
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
