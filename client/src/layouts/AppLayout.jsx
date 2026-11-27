import React from "react";
import { Outlet } from "react-router-dom";
import Header from "../components/Header.jsx";

export default function AppLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans">
      <Header />
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 md:py-10">
        <Outlet />
      </main>
      <footer className="border-t border-slate-200/80 bg-white py-4 px-4 sm:px-6 text-center text-xs text-slate-500">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Vehicle Number Lookup System · Internal Campus Parking Registry</span>
          <span>Confidential Employee &amp; Vehicle Verification Portal</span>
        </div>
      </footer>
    </div>
  );
}
