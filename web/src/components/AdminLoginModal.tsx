"use client";

import React, { useState } from "react";
import { X, Lock, ShieldCheck, AlertCircle } from "lucide-react";

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [adminId, setAdminId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const validEmail = adminId.trim().toLowerCase() === "admin@ankurpaints.com" || adminId.trim().toLowerCase() === "admin";
    const validPass = password === "ankur@2026" || password === "admin123";

    if (validEmail && validPass) {
      setAdminId("");
      setPassword("");
      onSuccess();
      onClose();
    } else {
      setError("Invalid Admin credentials. Only authorized administrators can sign in here.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div className="relative w-full max-w-sm bg-white text-slate-900 rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-100">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center space-y-2 pb-5 border-b border-slate-100">
          <div className="w-12 h-12 rounded-2xl bg-[#0B132B] text-white flex items-center justify-center shadow-md">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-extrabold text-slate-900">Admin Portal Login</h3>
          <p className="text-xs text-slate-500">
            Restricted access for Ankur Paints Administrators only
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Admin ID / Email
            </label>
            <input
              type="text"
              required
              value={adminId}
              onChange={(e) => setAdminId(e.target.value)}
              placeholder="admin@ankurpaints.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B132B]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B132B]"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-[#0B132B] hover:bg-slate-800 text-white text-sm font-bold shadow-md transition-all cursor-pointer"
          >
            Sign In as Admin
          </button>

          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => {
                setAdminId("admin@ankurpaints.com");
                setPassword("ankur@2026");
              }}
              className="text-[11px] font-semibold text-slate-400 hover:text-slate-700 underline cursor-pointer"
            >
              Use Demo Admin Credentials
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
