"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Lock, Mail, ShieldAlert, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Redirect if already logged in client-side
  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => {
        if (res.ok) {
          router.push("/dashboard");
        }
      })
      .catch(() => {});
  }, [router]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!email || !password) {
      setError("Please fill in all fields");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Login failed");
      }

      router.push("/welcome");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = () => {
    setEmail("ranjan@example.com");
    setPassword("password123");
    setLoading(true);
    setError(null);
    setTimeout(async () => {
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "ranjan@example.com", password: "password123" }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Login failed");
        }

        router.push("/welcome");
        router.refresh();
      } catch (err: any) {
        setError(err.message);
        setLoading(false);
      }
    }, 600);
  };

  return (
    <div className="space-y-8 font-satoshi">
      {/* Headings */}
      <div className="space-y-2">
        <span className="font-mono text-[9px] font-bold text-[#D6A34A] bg-[#111111] px-2.5 py-1 rounded-full uppercase tracking-widest">
          Auth.Interface.Access
        </span>
        <h2 className="text-[32px] font-black tracking-tight leading-tight text-[#111111]">
          Client Sign In
        </h2>
        <p className="text-xs text-[#757575] font-medium">
          Manage your home construction project dashboard
        </p>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="flex items-center gap-2.5 rounded-xl border border-red-500/10 bg-red-500/5 p-4 text-xs font-semibold text-red-500">
          <ShieldAlert className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Login Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#757575] block">
            Email Address
          </label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-[#111111]/30" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#D9D9D9] bg-white pl-11 pr-4 py-3 text-sm transition-all focus:border-[#D6A34A] focus:outline-none placeholder:text-gray-300"
              placeholder="e.g. ranjan@example.com"
              disabled={loading}
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#757575] block">
              Security Password
            </label>
          </div>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-[#111111]/30" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[#D9D9D9] bg-white pl-11 pr-4 py-3 text-sm transition-all focus:border-[#D6A34A] focus:outline-none placeholder:text-gray-300"
              placeholder="••••••••••••"
              disabled={loading}
              required
            />
          </div>
        </div>

        <Button
          type="submit"
          className="w-full rounded-xl bg-[#111111] hover:bg-[#2E2E2E] text-[#ffffff] font-bold transition-all py-3 flex items-center justify-center gap-2 text-sm shadow-md mt-6 cursor-pointer"
          style={{ color: "#ffffff", height: "48px" }}
          disabled={loading}
        >
          {loading ? "Authenticating..." : "Access Dashboard"}
          {!loading && <ArrowRight className="size-4" />}
        </Button>
      </form>

      {/* Divider */}
      <div className="relative flex py-2 items-center">
        <div className="flex-grow border-t border-[#ECECEC]"></div>
        <span className="flex-shrink mx-4 text-[9px] font-mono font-bold uppercase text-[#757575]">
          Demo Testing Sandbox
        </span>
        <div className="flex-grow border-t border-[#ECECEC]"></div>
      </div>

      {/* Demo Quick login button */}
      <button
        type="button"
        onClick={handleDemoLogin}
        className="w-full rounded-xl border border-[#D6A34A] bg-[#F5EBD8]/35 text-[#111111] font-bold hover:bg-[#F5EBD8] transition-all py-3 flex items-center justify-center gap-2.5 text-xs shadow-sm cursor-pointer border-dashed"
        style={{ height: "48px" }}
        disabled={loading}
      >
        <Sparkles className="size-4.5 text-[#D6A34A]" />
        <span>1-Click Demo Login (Ranjan Ojha)</span>
      </button>

      {/* Toggle to Signup */}
      <div className="text-center text-xs text-[#757575] font-semibold">
        <span>Don't have a project profile yet? </span>
        <Link
          href="/signup"
          className="font-bold text-[#111111] hover:underline"
        >
          Get Started ↗
        </Link>
      </div>
    </div>
  );
}
