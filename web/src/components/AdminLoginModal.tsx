"use client";

import React, { useState } from "react";
import { X, ShieldCheck, AlertCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleAdminGoogleLogin = async () => {
    setError("");
    setLoading(true);
    try {
      localStorage.setItem("ankur_login_intent", "admin");
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
          queryParams: {
            prompt: "select_account",
          },
        },
      });
      if (authError) {
        localStorage.removeItem("ankur_login_intent");
        setError(authError.message);
        setLoading(false);
      }
    } catch {
      localStorage.removeItem("ankur_login_intent");
      setError("Failed to start Admin Google Sign-In.");
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div className="relative w-full max-w-sm bg-white text-slate-900 rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-100">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center space-y-2 pb-5 border-b border-slate-100">
          <div className="w-12 h-12 rounded-2xl bg-[#0B132B] text-white flex items-center justify-center shadow-md">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-extrabold text-slate-900">Admin Portal Login</h3>
          <p className="text-xs text-slate-500">
            Sign in with your authorized Admin Google account
          </p>
        </div>

        <div className="mt-5 space-y-4">
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleAdminGoogleLogin}
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#0B132B] hover:bg-slate-800 text-white text-sm font-bold shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            {loading ? (
              <span>Redirecting to Google...</span>
            ) : (
              <span>Continue with Google (Admin)</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
