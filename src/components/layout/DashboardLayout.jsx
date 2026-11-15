import React from 'react';
import Header from './Header';
import AlertBanner from '../alerts/AlertBanner';

export default function DashboardLayout({ system, children }) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header system={system} />
      <AlertBanner system={system} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {children}
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-400">
        P01 Smart Plant Pot ({system.potId}) · Group 17 Design Project · View-Only Client
      </footer>
    </div>
  );
}