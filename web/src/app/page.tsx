"use client";

import React, { useState, useEffect } from "react";
import { ColourNavbar } from "@/components/ColourNavbar";
import { ColourHero } from "@/components/ColourHero";
import { CansLineupStrip } from "@/components/CansLineupStrip";
import { WhyAnkurSection } from "@/components/WhyAnkurSection";
import { PaintRangeSection } from "@/components/PaintRangeSection";
import { ApprovedSpacesShowcase } from "@/components/ApprovedSpacesShowcase";
import { ColourfulSplashBanner } from "@/components/ColourfulSplashBanner";
import { ColourFooter } from "@/components/ColourFooter";
import { GoogleAuthModal } from "@/components/GoogleAuthModal";
import { AdminLoginModal } from "@/components/AdminLoginModal";
import { UserDashboard } from "@/components/UserDashboard";
import { AdminDashboard } from "@/components/AdminDashboard";
import { supabase } from "@/lib/supabase";

export default function Home() {
  const [googleAuthOpen, setGoogleAuthOpen] = useState(false);
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeView, setActiveView] = useState<"landing" | "user-dashboard" | "admin-dashboard">("landing");

  const [currentUser, setCurrentUser] = useState<{
    id: string;
    name: string;
    email: string;
    avatar: string;
    role?: string;
  } | null>(null);

  useEffect(() => {
    // 1. Check Supabase Google Auth session
    const syncSupabaseUser = async (sessionUser: { id: string; email?: string; user_metadata?: Record<string, string> } | null) => {
      if (!sessionUser?.email) return;
      const emailLower = sessionUser.email.toLowerCase();
      const intent = localStorage.getItem("ankur_login_intent");

      if (intent === "admin") {
        localStorage.removeItem("ankur_login_intent");
        let isAllowed = emailLower === "vinayaksingh2077@gmail.com";
        if (!isAllowed) {
          const { data } = await supabase
            .from("team_members")
            .select("email")
            .ilike("email", emailLower);
          if (data && data.length > 0) isAllowed = true;
        }
        if (isAllowed) {
          setIsAdmin(true);
          setActiveView("admin-dashboard");
          return;
        } else {
          alert("Access denied. This email is not registered as an Admin.");
          await supabase.auth.signOut();
          return;
        }
      }

      const fullName =
        sessionUser.user_metadata?.full_name ||
        sessionUser.user_metadata?.name ||
        sessionUser.email.split("@")[0];
      setCurrentUser({
        id: sessionUser.id,
        name: fullName,
        email: sessionUser.email,
        avatar: fullName[0]?.toUpperCase() || "U",
        role: "Google Account User",
      });
      setActiveView("user-dashboard");
    };

    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        syncSupabaseUser(data.session.user);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        syncSupabaseUser(session.user);
      }
    });

    // 2. Check Admin session cookie
    fetch("/api/admin/session")
      .then((r) => r.json())
      .then((d) => {
        if (d.authenticated) setIsAdmin(true);
      })
      .catch(() => {});

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleDirectGoogleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
        queryParams: {
          prompt: "select_account",
        },
      },
    });
  };

  if (activeView === "user-dashboard" && currentUser) {
    return (
      <UserDashboard
        user={currentUser}
        onLogout={async () => {
          await supabase.auth.signOut();
          setCurrentUser(null);
          setActiveView("landing");
        }}
        onBackToSite={() => setActiveView("landing")}
      />
    );
  }

  if (activeView === "admin-dashboard" && isAdmin) {
    return (
      <AdminDashboard
        onLogout={async () => {
          await fetch("/api/admin/logout", { method: "POST" });
          setIsAdmin(false);
          setActiveView("landing");
        }}
        onBackToSite={() => setActiveView("landing")}
      />
    );
  }

  return (
    <main className="min-h-screen bg-white text-slate-800 flex flex-col selection:bg-[#E8501E] selection:text-white">
      {/* 1. Header with Vector SVG Ankur Logo & Admin/Google Login */}
      <ColourNavbar
        onOpenGoogleAuth={handleDirectGoogleLogin}
        onOpenAdminLogin={() => {
          if (isAdmin) {
            setActiveView("admin-dashboard");
          } else {
            setAdminLoginOpen(true);
          }
        }}
        currentUser={currentUser}
        onLogout={async () => {
          await supabase.auth.signOut();
          setCurrentUser(null);
        }}
      />

      {/* 2. Master Hero: Official Ankur Paints Master Lineup Banner */}
      <ColourHero />

      {/* 3. 4 Trust & Quality Pillars Strip */}
      <CansLineupStrip />

      {/* 4. "Why Ankur Paints? More Than Just Paint — It's a Feeling" + 4 Badges */}
      <WhyAnkurSection />

      {/* 5. "Explore Our Paint Range" with 4 Category Visual Cards */}
      <PaintRangeSection />

      {/* 6. Approved Spaces Showcase: Penthouse Interior & Contemporary Villa */}
      <ApprovedSpacesShowcase />

      {/* 7. Full-Color Rainbow Splash Wave Banner: "LET'S COLOUR YOUR WORLD" */}
      <ColourfulSplashBanner onOpenGoogleAuth={handleDirectGoogleLogin} />

      {/* 8. Dark Luxury Footer */}
      <ColourFooter />

      {/* 9. Interactive Google OAuth Account Chooser Modal */}
      <GoogleAuthModal
        isOpen={googleAuthOpen}
        onClose={() => setGoogleAuthOpen(false)}
      />

      {/* 10. Admin-Only Login Modal */}
      <AdminLoginModal
        isOpen={adminLoginOpen}
        onClose={() => setAdminLoginOpen(false)}
        onSuccess={() => {
          setIsAdmin(true);
          setActiveView("admin-dashboard");
        }}
      />
    </main>
  );
}
