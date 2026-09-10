"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, ArrowLeft } from "lucide-react";
import { markCreatedViaDemoForm } from "@/lib/demo";

export default function DemoComingSoonPage() {
  const [projectName, setProjectName] = useState("");
  const [location, setLocation] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const [otpSent, setOtpSent] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);

  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 10);
    setPhone(digitsOnly);
  };

  const handleSendOtp = async () => {
    if (!projectName.trim() || !location.trim()) {
      setStatusMessage({ type: "error", text: "Please enter a project name and location" });
      return;
    }

    if (phone.length !== 10) {
      setStatusMessage({ type: "error", text: "Please enter a valid 10-digit phone number" });
      return;
    }

    setIsSendingOtp(true);
    setStatusMessage(null);

    const formattedPhone = phone.startsWith("+") ? phone : `+91${phone}`;

    try {
      const res = await fetch("/api/demo-project/otp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phone: formattedPhone,
          projectName: projectName.trim(),
          location: location.trim(),
        }),
      });

      if (!res.ok) {
        let errorMessage = "Failed to send OTP. Please try again.";
        try {
          const errorData = await res.json();
          errorMessage = errorData?.message || errorData?.error || errorData?.detail || errorMessage;
        } catch {
          // use fallback
        }
        setStatusMessage({ type: "error", text: errorMessage });
        return;
      }

      setOtpSent(true);
      setResendTimer(60);
      setStatusMessage({ type: "success", text: `OTP sent successfully to ${formattedPhone}` });
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 100);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Network error. Please check your connection.";
      setStatusMessage({ type: "error", text: message });
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    const cleanValue = value.replace(/\D/g, "");
    if (!cleanValue && value !== "") return;

    const newOtp = [...otp];

    if (cleanValue.length > 1) {
      // Pasted full OTP or multiple digits
      const digits = cleanValue.slice(0, 6).split("");
      digits.forEach((d, i) => {
        if (i < 6) newOtp[i] = d;
      });
      setOtp(newOtp);
      const nextIndex = Math.min(digits.length, 5);
      otpInputRefs.current[nextIndex]?.focus();
      return;
    }

    newOtp[index] = cleanValue.slice(-1);
    setOtp(newOtp);

    // Auto advance to next input
    if (cleanValue && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasteData) return;

    const newOtp = [...otp];
    pasteData.split("").forEach((char, i) => {
      if (i < 6) newOtp[i] = char;
    });
    setOtp(newOtp);
    const targetIndex = Math.min(pasteData.length, 5);
    otpInputRefs.current[targetIndex]?.focus();
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullOtp = otp.join("");

    if (phone.length !== 10) {
      setStatusMessage({ type: "error", text: "Please enter a valid 10-digit phone number." });
      return;
    }

    if (fullOtp.length < 6) {
      setStatusMessage({ type: "error", text: "Please enter the complete 6-digit OTP code." });
      return;
    }

    setIsVerifying(true);
    setStatusMessage(null);

    const formattedPhone = phone.startsWith("+") ? phone : `+91${phone}`;

    try {
      const res = await fetch("/api/demo-project/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: formattedPhone,
          code: fullOtp,
        }),
      });

      if (res.ok) {
        const data = await res.json().catch(() => null);
        const pid = data?.id || data?.projectId || data?.project?.id || "";
        markCreatedViaDemoForm(pid);

        setIsVerified(true);
        setStatusMessage({
          type: "success",
          text: "Demo Project successfully created! Redirecting to dashboard...",
        });

        setTimeout(() => {
          if (pid) {
            window.location.href = `/dashboard?project=${encodeURIComponent(pid)}`;
          } else {
            window.location.href = "/dashboard";
          }
        }, 1200);
      } else {
        let errorMessage = "Invalid or expired OTP code. Please try again.";
        try {
          const errData = await res.json();
          errorMessage = errData?.message || errData?.error || errData?.detail || errorMessage;
        } catch {
          // use fallback
        }
        setStatusMessage({ type: "error", text: errorMessage });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Network error. Please check your connection.";
      setStatusMessage({ type: "error", text: message });
    } finally {
      setIsVerifying(false);
    }
  };

  const formatDisplayPhone = (rawPhone: string) => {
    const cleaned = rawPhone.trim();
    if (!cleaned) return "+91 8005510570";
    if (cleaned.startsWith("+")) return cleaned;
    // If entered as 10 digit or similar without country code
    return `+91 ${cleaned}`;
  };

  const displayPhone = formatDisplayPhone(phone);

  return (
    <section className="relative isolate flex min-h-[calc(100dvh-92px)] flex-1 items-center justify-center overflow-hidden rounded-[26px] bg-[#120B16] px-4 py-6 font-sans sm:px-6">
      {/* Background with luxury villa image and moody overlays */}
      <Image
        src="/images/hero-villa-construction.webp"
        alt=""
        fill
        className="pointer-events-none -z-30 object-cover object-center opacity-40 blur-[1px]"
        priority
      />
      <div
        className="pointer-events-none absolute inset-0 -z-20 bg-[linear-gradient(180deg,rgba(18,11,22,0.65)_0%,rgba(14,7,18,0.85)_50%,rgba(10,5,13,0.95)_100%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_35%,rgba(212,163,89,0.12),transparent_60%)]"
        aria-hidden="true"
      />

      {/* Main Card with exact matte deep onyx black color matching swatch */}
      <div className="relative w-full max-w-[470px] overflow-hidden rounded-[26px] border border-white/10 bg-[#121315]/95 px-6 py-6 text-left shadow-[0_25px_60px_rgba(0,0,0,0.8)] backdrop-blur-2xl sm:px-8 sm:py-7">
        {isVerified ? (
          <div className="py-6 text-center">
            <div className="mx-auto mb-3 grid size-14 place-items-center rounded-full bg-[#C9A24D]/15 text-[#DDB05B]">
              <CheckCircle2 className="size-8" />
            </div>
            <h2 className="font-serif text-xl font-medium text-[#DDB05B] sm:text-2xl">
              Registration Received!
            </h2>
            <p className="mt-2 text-xs leading-5 text-white/80 sm:text-sm">
              {statusMessage?.text}
            </p>
            <div className="mt-6 flex justify-center">
              <Link
                href="/dashboard"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#C9A24D] px-5 text-xs font-bold text-[#0A0A0B] shadow-[0_0_15px_rgba(201,162,77,0.25)] transition-all hover:bg-[#D4A34A] hover:scale-[1.02] sm:text-sm"
              >
                Go to Dashboard
              </Link>
            </div>
          </div>
        ) : (
          <div>
            {/* Title */}
            <h1 className="font-serif text-[24px] font-bold tracking-tight text-white sm:text-[30px]">
              Create Your Demo Project
            </h1>

            <form onSubmit={handleVerify} className="mt-5 flex flex-col gap-3.5 sm:gap-4">
              {/* Field 1: Enter Your Project Name */}
              <div className="flex flex-col gap-0.5">
                <label className="text-[12.5px] font-medium text-[#DDB05B] sm:text-[13.5px]">
                  Enter Your Project Name
                </label>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="Eg:- Villa Serenity"
                  className="w-full border-b border-white/35 bg-transparent pb-1.5 pt-0.5 text-[13px] text-white placeholder:italic placeholder:text-white/45 focus:border-[#DDB05B] focus:outline-none sm:text-[14px]"
                />
              </div>

              {/* Field 2: Enter Location */}
              <div className="flex flex-col gap-0.5">
                <label className="text-[12.5px] font-medium text-[#DDB05B] sm:text-[13.5px]">
                  Enter Location
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Eg:- Bihar, Patna"
                  className="w-full border-b border-white/35 bg-transparent pb-1.5 pt-0.5 text-[13px] text-white placeholder:italic placeholder:text-white/45 focus:border-[#DDB05B] focus:outline-none sm:text-[14px]"
                />
              </div>

              {/* Field 3: Enter Phone Number */}
              <div className="flex flex-col gap-0.5">
                <label className="text-[12.5px] font-medium text-[#DDB05B] sm:text-[13.5px]">
                  Enter Phone Number
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={10}
                    value={phone}
                    onChange={handlePhoneChange}
                    placeholder="Eg:- +91 xxxx-xxx-xxx"
                    className="min-w-0 flex-1 border-b border-white/35 bg-transparent pb-1.5 pt-0.5 text-[13px] text-white placeholder:italic placeholder:text-white/45 focus:border-[#DDB05B] focus:outline-none sm:text-[14px]"
                  />
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={resendTimer > 0 || isSendingOtp}
                    className="shrink-0 rounded-xl bg-[#C9A24D] px-3.5 py-1.5 text-[11px] font-semibold text-[#0A0A0B] shadow-[0_0_12px_rgba(201,162,77,0.22)] transition-all duration-300 hover:bg-[#D4A34A] hover:scale-[1.02] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSendingOtp
                      ? "Sending..."
                      : resendTimer > 0
                      ? `Resend (${resendTimer}s)`
                      : "Send OTP"}
                  </button>
                </div>
              </div>

              {/* OTP Section */}
              <div className="mt-1 flex flex-col items-center">
                {/* 6 Digit Underline Inputs */}
                <div
                  className="flex w-full items-center justify-between gap-2 px-1 pt-1 sm:gap-2.5 sm:px-1"
                  onPaste={handleOtpPaste}
                >
                  {otp.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        otpInputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      className="h-8 w-full max-w-[48px] border-b-2 border-white/45 bg-transparent text-center text-base font-bold text-white transition-colors focus:border-[#DDB05B] focus:outline-none sm:h-9 sm:text-lg"
                      aria-label={`Digit ${idx + 1}`}
                    />
                  ))}
                </div>
              </div>

              {/* Status/Error message */}
              {statusMessage && (
                <p
                  className={`text-center text-[11.5px] sm:text-xs ${
                    statusMessage.type === "error"
                      ? "text-red-400"
                      : statusMessage.type === "success"
                      ? "text-emerald-400"
                      : "text-[#DDB05B]"
                  }`}
                >
                  {statusMessage.text}
                </p>
              )}

              {/* Verify and Create Project Button */}
              <button
                type="submit"
                disabled={isVerifying}
                className="mt-1 flex h-10 w-full items-center justify-center rounded-xl bg-[#C9A24D] text-[13px] font-semibold text-[#0A0A0B] shadow-[0_0_15px_rgba(201,162,77,0.25)] transition-all duration-300 hover:bg-[#D4A34A] hover:scale-[1.01] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:h-11"
              >
                {isVerifying ? "Verifying and Creating Project..." : "Verify and Create Project"}
              </button>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}
