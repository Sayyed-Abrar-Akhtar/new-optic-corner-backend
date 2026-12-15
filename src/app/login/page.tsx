"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, User, Eye, EyeOff, ShieldAlert } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(data.error || "Unable to sign in.");
        setIsLoading(false);
        return;
      }
      router.replace("/");
    } catch {
      setErrorMessage("Unable to reach the admin server. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <main className="h-[100dvh] w-full overflow-hidden bg-[var(--noc-canvas)] text-[var(--noc-ink)] flex flex-col items-center justify-center gap-5 px-4 py-3 sm:px-6 relative">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_60%_at_50%_50%,rgba(39,135,131,0.14),rgba(255,255,255,0))]" />
      
      <div className="w-full sm:max-w-md relative z-10 text-center space-y-2 shrink-0">
        <span className="text-4xl select-none">🛡️</span>
        <h2 className="text-3xl font-extrabold tracking-tight text-[var(--noc-ink)] uppercase">
          NOC Admin Portal
        </h2>
        <p className="text-sm text-[var(--noc-muted)]">
          New Optic Corner Control Desk
        </p>
      </div>

      <div className="w-full sm:max-w-md relative z-10 shrink-0">
        <div className="bg-[var(--noc-surface)] border border-[var(--noc-border)] py-6 px-6 shadow-xl rounded-3xl space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block text-[var(--noc-ink-soft)] font-bold mb-1.5 uppercase tracking-wide">
                Admin Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[var(--noc-muted)]">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  placeholder="admin"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-[var(--noc-surface)] border border-[var(--noc-border-strong)] text-[var(--noc-ink)] placeholder:text-[var(--noc-muted)] rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--noc-focus)] focus:border-transparent transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-[var(--noc-ink-soft)] font-bold mb-1.5 uppercase tracking-wide">
                Security Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[var(--noc-muted)]">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[var(--noc-surface)] border border-[var(--noc-border-strong)] text-[var(--noc-ink)] placeholder:text-[var(--noc-muted)] rounded-xl pl-10 pr-10 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--noc-focus)] focus:border-transparent transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-[var(--noc-muted)] hover:text-[var(--noc-ink)]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="bg-[color-mix(in_srgb,var(--noc-danger)_10%,var(--noc-surface))] border border-[color-mix(in_srgb,var(--noc-danger)_35%,var(--noc-border))] text-[var(--noc-danger)] p-3 rounded-xl flex items-start space-x-2 text-[11px] font-bold">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[var(--noc-brand)] hover:bg-[var(--noc-brand-hover)] disabled:opacity-60 text-white font-bold py-3.5 px-4 rounded-xl transition-all shadow-lg hover:shadow-[var(--noc-brand)]/20 text-sm cursor-pointer"
            >
              {isLoading ? "Authenticating Session..." : "Secure Login Portal"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
