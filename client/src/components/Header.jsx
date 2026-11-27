import React from "react";
import { CarFront, ShieldCheck } from "lucide-react";
import { useHealthCheck } from "../hooks/useHealthCheck.js";

export default function Header() {
  const { isLoading, isConnected, message } = useHealthCheck();

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      <div className="max-w-5xl mx-auto flex items-center justify-between h-16 px-4 sm:px-6">
        {/* Brand & Title */}
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-emerald-700 text-white shadow-sm">
            <CarFront className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold tracking-tight text-slate-900 text-base sm:text-lg block leading-tight">
              Vehicle Number Lookup System
            </span>
            <span className="text-xs text-slate-500 hidden sm:block">
              Campus Parking Registration Verification
            </span>
          </div>
        </div>

        {/* Status Badges */}
        <div className="flex items-center gap-2.5">
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border ${
              isLoading
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : isConnected
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-rose-50 text-rose-700 border-rose-200"
            }`}
            title={`Backend status: ${message}`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isLoading
                  ? "bg-amber-500 animate-pulse"
                  : isConnected
                  ? "bg-emerald-500"
                  : "bg-rose-500"
              }`}
            />
            <span className="hidden sm:inline font-medium text-slate-500">System:</span>
            <span>{isLoading ? "Checking..." : isConnected ? "Online" : "Offline"}</span>
          </div>

          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-100 border border-slate-200 text-slate-700">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
            <span>Authorized Internal Use</span>
          </div>
        </div>
      </div>
    </header>
  );
}
