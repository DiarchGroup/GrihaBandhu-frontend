"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Lock, Mail, Phone, ShieldAlert, User } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) {
      setError("Please fill in all required fields");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, phone }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Registration failed");
      }

      router.push("/welcome");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 font-satoshi">
      {/* Headings */}
      <div className="space-y-2">
        <span className="font-mono text-[9px] font-bold text-[#D6A34A] bg-[#111111] px-2.5 py-1 rounded-full uppercase tracking-widest">
          Auth.Interface.Registration
        </span>
        <h2 className="text-[32px] font-black tracking-tight leading-tight text-[#111111]">
          Get Started
        </h2>
        <p className="text-xs text-[#757575] font-semibold">
          Create an account and start managing your construction portal
        </p>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="flex items-center gap-2.5 rounded-xl border border-red-500/10 bg-red-500/5 p-4 text-xs font-semibold text-red-500">
          <ShieldAlert className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Signup Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#757575] block">
            Full Name *
          </label>
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-[#111111]/30" />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[#D9D9D9] bg-white pl-11 pr-4 py-3 text-sm transition-all focus:border-[#D6A34A] focus:outline-none placeholder:text-gray-300"
              placeholder="e.g. Sumit Sharma"
              disabled={loading}
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#757575] block">
            Email Address *
          </label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-[#111111]/30" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#D9D9D9] bg-white pl-11 pr-4 py-3 text-sm transition-all focus:border-[#D6A34A] focus:outline-none placeholder:text-gray-300"
              placeholder="e.g. sumit@example.com"
              disabled={loading}
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#757575] block">
            Contact Number (Optional)
          </label>
          <div className="relative">
            <Phone className="absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-[#111111]/30" />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-[#D9D9D9] bg-white pl-11 pr-4 py-3 text-sm transition-all focus:border-[#D6A34A] focus:outline-none placeholder:text-gray-300"
              placeholder="e.g. +91 98765 43219"
              disabled={loading}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#757575] block">
            Security Password *
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-[#111111]/30" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[#D9D9D9] bg-white pl-11 pr-4 py-3 text-sm transition-all focus:border-[#D6A34A] focus:outline-none placeholder:text-gray-300"
              placeholder="Min. 6 characters"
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
          {loading ? "Creating Profile..." : "Register Account"}
          {!loading && <ArrowRight className="size-4" />}
        </Button>
      </form>

      {/* Toggle to Sign In */}
      <div className="text-center text-xs text-[#757575] font-semibold">
        <span>Already have an account? </span>
        <Link
          href="/login"
          className="font-bold text-[#111111] hover:underline"
        >
          Sign In ↗
        </Link>
      </div>
    </div>
  );
}
