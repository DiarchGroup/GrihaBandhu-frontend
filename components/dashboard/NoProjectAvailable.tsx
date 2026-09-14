"use client";

import React, { useState, useRef, useEffect } from "react";
import { Copy, Check, CheckCircle2, Loader2, Building2, MapPin, Phone, ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { markCreatedViaDemoForm } from "@/lib/demo";

interface NoProjectAvailableProps {
  userName?: string;
  email?: string;
  phone?: string;
  onRetry?: () => void | Promise<void>;
}

type ContactType = "email" | "phone";



export default function NoProjectAvailable({
  userName,
  email = "info@grihabandhu.com",
  phone = "+91 90318 45736",
  onRetry: _onRetry,
}: NoProjectAvailableProps) {
  const [copiedContact, setCopiedContact] = useState<ContactType | null>(null);
  const [currentName, setCurrentName] = useState(userName || "");
  const [showHouseTour, setShowHouseTour] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      sessionStorage.removeItem("grihabandhu_house_tour_seen");
      localStorage.removeItem("grihabandhu_house_tour_seen");
    } catch {}
    setShowHouseTour(true);
  }, []);

  const dismissHouseTour = () => {
    setShowHouseTour(false);
  };

  // Auto-dismiss after 10 seconds if the user doesn't click Next or Skip
  useEffect(() => {
    if (!showHouseTour) return;
    const timer = setTimeout(() => {
      dismissHouseTour();
    }, 10000);
    return () => clearTimeout(timer);
  }, [showHouseTour]);

  useEffect(() => {
    if (userName) {
      setCurrentName(userName);
      return;
    }
    fetch("/api/v1/auth/me", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const u = data?.user ?? data?.data ?? data;
        const resolved =
          u?.name ||
          [u?.firstName ?? u?.first_name, u?.lastName ?? u?.last_name].filter(Boolean).join(" ") ||
          u?.email?.split("@")[0] ||
          "";
        if (resolved) setCurrentName(resolved);
      })
      .catch(() => {});
  }, [userName]);

  // Demo Project Form State
  const [projectName, setProjectName] = useState("");
  const [location, setLocation] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const [otpSent, setOtpSent] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);

  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const otpRef = useRef<string[]>(["", "", "", "", "", ""]);
  const isVerifyingRef = useRef(false);
  const autoVerifyTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (autoVerifyTimeoutRef.current) {
        clearTimeout(autoVerifyTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const checkCompleted = () => {
      try {
        if (sessionStorage.getItem("grihabandhu_demo_project_completed") === "true") {
          sessionStorage.removeItem("grihabandhu_demo_project_completed");
          window.location.replace("/");
          return true;
        }
      } catch {}
      return false;
    };

    if (checkCompleted()) return;

    try {
      document.cookie = "grb_demo_project_id=; path=/; max-age=0";
      document.cookie = "grb_demo_project_name=; path=/; max-age=0";
      document.cookie = "grb_demo_project_location=; path=/; max-age=0";
      localStorage.removeItem("grihabandhu_last_demo_form_project_id");
      sessionStorage.removeItem("grihabandhu_last_demo_form_project_id");
    } catch {}

    const onPageShow = () => {
      checkCompleted();
    };

    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

  const copyContact = async (type: ContactType, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedContact(type);
      window.setTimeout(() => setCopiedContact(null), 1800);
    } catch {
      setCopiedContact(null);
    }
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 10);
    setFormPhone(digitsOnly);
    if (otpSent) {
      if (autoVerifyTimeoutRef.current) {
        clearTimeout(autoVerifyTimeoutRef.current);
        autoVerifyTimeoutRef.current = null;
      }
      setOtpSent(false);
      otpRef.current = ["", "", "", "", "", ""];
      setOtp(["", "", "", "", "", ""]);
      setStatusMessage(null);
    }
  };

  const handleSendOtp = async (): Promise<boolean> => {
    if (!projectName.trim() || !location.trim()) {
      setStatusMessage({ type: "error", text: "Please enter your Project Name and Location first." });
      return false;
    }

    if (formPhone.length !== 10) {
      setStatusMessage({ type: "error", text: "Please enter a valid 10-digit phone number." });
      return false;
    }

    setIsSendingOtp(true);
    setStatusMessage({ type: "info", text: "Sending verification code..." });

    const formattedPhone = formPhone.startsWith("+") ? formPhone : `+91${formPhone}`;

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
          // fallback
        }
        setStatusMessage({ type: "error", text: errorMessage });
        return false;
      }

      const successData = await res.json().catch(() => null);
      setOtpSent(true);
      setResendTimer(60);
      setStatusMessage({ type: "success", text: `OTP sent successfully to ${formPhone}` });

      const devCode = successData?.code || successData?.otp || successData?.data?.code || successData?.data?.otp;
      if (devCode && typeof devCode === "string" && devCode.length === 6) {
        const splitCode = devCode.split("");
        otpRef.current = splitCode;
        setOtp(splitCode);
      } else {
        setTimeout(() => {
          otpInputRefs.current[0]?.focus();
        }, 100);
      }
      return true;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Network error. Please check your connection.";
      setStatusMessage({ type: "error", text: message });
      return false;
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (isVerifyingRef.current) return;
    const cleanValue = value.replace(/\D/g, "");
    if (!cleanValue && value !== "") return;

    if (autoVerifyTimeoutRef.current) {
      clearTimeout(autoVerifyTimeoutRef.current);
      autoVerifyTimeoutRef.current = null;
    }

    const newOtp = [...otpRef.current];

    if (cleanValue.length > 1) {
      const digits = cleanValue.slice(0, 6).split("");
      digits.forEach((d, i) => {
        if (i < 6) newOtp[i] = d;
      });
      otpRef.current = newOtp;
      setOtp(newOtp);
      const nextIndex = Math.min(digits.length, 5);
      otpInputRefs.current[nextIndex]?.focus();

      const fullCode = newOtp.join("");
      if (fullCode.length === 6 && !newOtp.includes("")) {
        if (!otpSent) {
          setStatusMessage({
            type: "error",
            text: "Please click 'Send OTP' first to receive your verification code.",
          });
          return;
        }
        otpInputRefs.current[5]?.blur();
        autoVerifyTimeoutRef.current = setTimeout(() => {
          handleVerify(undefined, fullCode);
        }, 80);
      }
      return;
    }

    newOtp[index] = cleanValue.slice(-1);
    otpRef.current = newOtp;
    setOtp(newOtp);

    if (cleanValue && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }

    const fullCode = newOtp.join("");
    if (fullCode.length === 6 && !newOtp.includes("")) {
      if (!otpSent) {
        setStatusMessage({
          type: "error",
          text: "Please click 'Send OTP' first to receive your verification code.",
        });
        return;
      }
      otpInputRefs.current[index]?.blur();
      autoVerifyTimeoutRef.current = setTimeout(() => {
        handleVerify(undefined, fullCode);
      }, 80);
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    if (isVerifyingRef.current) return;
    e.preventDefault();
    const pasteData = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasteData) return;

    if (autoVerifyTimeoutRef.current) {
      clearTimeout(autoVerifyTimeoutRef.current);
      autoVerifyTimeoutRef.current = null;
    }

    const newOtp = [...otpRef.current];
    pasteData.split("").forEach((char, i) => {
      if (i < 6) newOtp[i] = char;
    });
    otpRef.current = newOtp;
    setOtp(newOtp);
    const targetIndex = Math.min(pasteData.length, 5);
    otpInputRefs.current[targetIndex]?.focus();

    const fullCode = newOtp.join("");
    if (fullCode.length === 6 && !newOtp.includes("")) {
      if (!otpSent) {
        setStatusMessage({
          type: "error",
          text: "Please click 'Send OTP' first to receive your verification code.",
        });
        return;
      }
      otpInputRefs.current[5]?.blur();
      autoVerifyTimeoutRef.current = setTimeout(() => {
        handleVerify(undefined, fullCode);
      }, 80);
    }
  };

  const handleVerify = async (e?: React.FormEvent, customOtp?: string) => {
    if (e) e.preventDefault();
    if (autoVerifyTimeoutRef.current) {
      clearTimeout(autoVerifyTimeoutRef.current);
      autoVerifyTimeoutRef.current = null;
    }
    if (isVerifyingRef.current) return;

    if (!projectName.trim() || !location.trim()) {
      setStatusMessage({ type: "error", text: "Please enter your Project Name and Location first." });
      return;
    }

    if (formPhone.length !== 10) {
      setStatusMessage({ type: "error", text: "Please enter a valid 10-digit phone number." });
      return;
    }

    if (!otpSent) {
      setStatusMessage({ type: "info", text: "Sending verification code first..." });
      const sent = await handleSendOtp();
      if (!sent) return;
      setStatusMessage({
        type: "info",
        text: `Verification code sent to ${formPhone}. Enter the code received to continue.`,
      });
      return;
    }

    const fullOtp = (customOtp || otpRef.current.join("") || otp.join("")).trim();

    if (fullOtp.length < 6) {
      setStatusMessage({ type: "error", text: "Please enter the complete 6-digit OTP code." });
      return;
    }

    isVerifyingRef.current = true;
    setIsVerifying(true);
    setStatusMessage(null);

    const formattedPhone = formPhone.startsWith("+") ? formPhone : `+91${formPhone}`;

    try {
      const res = await fetch("/api/demo-project/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: formattedPhone,
          code: fullOtp,
          projectName: projectName.trim(),
          location: location.trim(),
        }),
      });

      if (res.ok) {
        const data = await res.json().catch(() => null);
        const pid = data?.id || data?.projectId || data?.project?.id || "";
        if (pid) {
          markCreatedViaDemoForm(pid);
        }

        try {
          sessionStorage.setItem("grihabandhu_demo_project_completed", "true");
        } catch {}

        setIsVerified(true);
        setStatusMessage({
          type: "success",
          text: "Demo Project successfully created! Redirecting to AI Planner...",
        });

        setTimeout(() => {
          const target = pid ? `/ai-planner?project=${encodeURIComponent(pid)}` : "/ai-planner";
          window.location.replace(target);
        }, 1000);
      } else {
        let errorMessage = "Invalid or expired OTP code. Please try again.";
        try {
          const errData = await res.json();
          errorMessage = errData?.message || errData?.error || errData?.detail || errorMessage;
        } catch {
          // fallback
        }
        if (errorMessage.toLowerCase().includes("no pending verification")) {
          setOtpSent(false);
          errorMessage = "No active OTP request found for this phone number. Please click 'Send OTP' to request a new code.";
        } else if (errorMessage.toLowerCase().includes("internal server error") || res.status >= 500) {
          errorMessage = "Verification failed or code expired. Please check your code or request a new OTP.";
        }
        setStatusMessage({ type: "error", text: errorMessage });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Network error. Please check your connection.";
      setStatusMessage({ type: "error", text: message });
    } finally {
      isVerifyingRef.current = false;
      setIsVerifying(false);
    }
  };

  return (
    <div className="-mx-4 -mt-6 -mb-12 sm:-mx-8 flex-1 flex flex-col">
      <section
        className="relative isolate flex h-full min-h-[calc(100vh-84px)] w-full flex-1 flex-col items-center justify-center overflow-hidden border-t border-white/[0.04] bg-[#0B0B0C] px-4 py-8 font-sans sm:px-8 md:px-16 lg:px-32"
        aria-labelledby="no-project-title"
      >
      <Image
        src="/images/hero-villa-construction.webp"
        alt=""
        fill
        className="pointer-events-none -z-30 object-cover object-center opacity-30 grayscale mix-blend-luminosity"
        priority
      />
      <div className="lux-dark-bg-overlay" aria-hidden="true" />
      <div className="lux-dark-bg-glow" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-28 bg-gradient-to-t from-black/80 to-transparent" aria-hidden="true" />

      {/* 1% subtle blue-tinted backdrop blur when house tour dialog is active */}
      {showHouseTour && (
        <div
          onClick={dismissHouseTour}
          className="fixed inset-0 z-40 bg-[#081730]/35 backdrop-blur-[2.5px] transition-opacity duration-300 cursor-pointer"
          aria-label="Dismiss tour"
        />
      )}

      <div className={`lux-dark-card relative my-auto w-full max-w-[880px] p-6 sm:p-7 md:p-8 mx-auto transition-all duration-300 ${showHouseTour ? "z-50" : "z-10"}`}>
        <div className="flex flex-col lg:flex-row items-stretch gap-6 lg:gap-8">
          {/* Left Column: No Project Available (Equal 50% space) */}
          <div className="flex flex-1 basis-0 min-w-0 flex-col justify-between">
            <div>
              <div className="flex items-center gap-4 sm:gap-5">
                <div className="w-[60px] sm:w-[68px] shrink-0 text-[#C9A24D]" aria-hidden="true">
                  <ConstructionMark />
                </div>

                <h1
                  id="no-project-title"
                  className="font-[Canela,serif] text-[24px] sm:text-[28px] font-medium leading-[1.12] text-white"
                >
                  Hi, <span className="text-[#E5C158]">{currentName || "there"}</span>
                </h1>
              </div>

              <div className="mt-4 flex flex-col gap-1.5">
                <h2 className="font-[Canela,serif] text-[18px] sm:text-[20px] font-medium text-white leading-snug">
                  Let&apos;s create your Demo  project
                </h2>
                <p className="max-w-[460px] text-[13px] sm:text-[13.5px] leading-relaxed text-white/70">
                  You don&apos;t have a project yet. Create a demo project to explore GrihaBandhu&apos;s construction management features and experience the full platform.
                </p>
              </div>

              {/* House illustration centered on the left side with tour dialog overlay on the bottom-right */}
              <div className={`relative my-4 flex w-full items-center justify-center transition-all duration-300 ${showHouseTour ? "z-50" : ""}`}>
                {/* House image */}
                <div className={`relative flex items-center justify-center transition-all duration-300 ${showHouseTour ? "scale-105" : ""}`}>
                  {showHouseTour && (
                    <div className="pointer-events-none absolute inset-0 -m-4 rounded-full bg-[radial-gradient(circle,_rgba(229,193,88,0.35)_0%,_rgba(201,162,77,0.15)_50%,_transparent_70%)] blur-xl" />
                  )}
                  <img
                    src="/house-sketch.png"
                    alt="GrihaBandhu home illustration"
                    className={`relative z-10 mx-auto w-full max-w-[250px] sm:max-w-[280px] h-auto object-contain transition-all duration-300 ${
                      showHouseTour
                        ? "drop-shadow-[0_8px_30px_rgba(229,193,88,0.5)]"
                        : "drop-shadow-[0_6px_20px_rgba(201,162,77,0.2)]"
                    }`}
                  />
                </div>

                {/* Redesigned Architectural Tour Dialog Box */}
                {showHouseTour && (
                  <div className="absolute z-50 animate-slideDownFromTop select-none pointer-events-auto left-1/2 -translate-x-1/2 -bottom-36 sm:translate-x-0 sm:bottom-auto sm:top-[44%] sm:-translate-y-1/2 sm:-left-28 md:-left-36 lg:-left-40 w-[88vw] max-w-[300px] sm:w-[300px]">
                    <div className="relative rounded-2xl bg-[#111113] border border-[#E5C158] p-4 sm:p-4.5 text-left shadow-[0_12px_40px_rgba(0,0,0,0.85),0_0_20px_rgba(229,193,88,0.12)] !font-sans">
                      {/* Description */}
                      <p className="mb-3.5 text-[12px] sm:text-[12.5px] leading-[1.5] text-white/90 !font-sans font-normal">
                        Create your demo project and use AI Planner to design a plan based on your requirements.
                      </p>

                      {/* Actions row: Skip & Next button */}
                      <div className="flex items-center justify-between pt-0.5">
                        <button
                          type="button"
                          onClick={dismissHouseTour}
                          className="text-[11.5px] font-medium text-white/50 hover:text-white transition-colors cursor-pointer !font-sans"
                        >
                          Skip
                        </button>
                        <button
                          type="button"
                          onClick={dismissHouseTour}
                          className="inline-flex h-7 items-center justify-center gap-1 rounded-full bg-[#E5C158] hover:bg-[#F3CE65] px-3.5 text-[11.5px] font-semibold text-[#0A0A0B] shadow-[0_2px_10px_rgba(229,193,88,0.3)] active:scale-95 transition-all cursor-pointer !font-sans"
                        >
                          <span className="!font-sans">Next</span>
                          <span aria-hidden="true" className="!font-sans">&rarr;</span>
                        </button>
                      </div>

                      {/* Architectural blueprint connector line with node dots pointing to house */}
                      <div className="hidden sm:block pointer-events-none absolute -right-9 top-[48%] -translate-y-1/2 w-10 h-8">
                        <svg className="w-full h-full overflow-visible" viewBox="0 0 38 32" fill="none">
                          <line
                            x1="2"
                            y1="6"
                            x2="32"
                            y2="28"
                            stroke="#E5C158"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                          />
                          <circle cx="2" cy="6" r="3.5" fill="#E5C158" />
                          <circle cx="32" cy="28" r="4" fill="#E5C158" />
                          <circle cx="32" cy="28" r="7" fill="#E5C158" fillOpacity="0.25" />
                        </svg>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 border-t border-white/10 pt-6">
              <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.14em] text-[#C9A24D]/70">
                Administrator Contact
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-1.5">
                <ContactCard
                  type="email"
                  label="Email"
                  value={email}
                  href={`mailto:${email}`}
                  copied={copiedContact === "email"}
                  onCopy={() => copyContact("email", email)}
                />
                <ContactCard
                  type="phone"
                  label="Phone"
                  value={phone}
                  href={`tel:${phone.replace(/\s+/g, "")}`}
                  copied={copiedContact === "phone"}
                  onCopy={() => copyContact("phone", phone)}
                />
              </div>
            </div>
          </div>

          {/* Right Column: Try Demo Project (Equal 50% space) */}
          <div className="flex flex-1 basis-0 min-w-0 flex-col justify-between border-t border-white/10 pt-6 lg:border-t-0 lg:border-l lg:border-white/10 lg:pt-0 lg:pl-8">
            {isVerified ? (
              <div className="my-auto py-6 text-center">
                <div className="mx-auto mb-3 grid size-14 place-items-center rounded-full bg-[#C9A24D]/15 text-[#DDB05B]">
                  <CheckCircle2 className="size-8" />
                </div>
                <h2 className="font-[Canela,serif] text-xl font-medium text-[#DDB05B] sm:text-2xl">
                  Registration Received!
                </h2>
                <p className="mt-2 text-xs leading-5 text-white/80 sm:text-sm">
                  {statusMessage?.text}
                </p>
                <div className="mt-6 flex justify-center">
                  <Link
                    href="/ai-planner"
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#C9A24D] px-5 text-xs font-bold text-[#0A0A0B] shadow-[0_0_15px_rgba(201,162,77,0.25)] transition-all hover:bg-[#D4A34A] hover:scale-[1.02] sm:text-sm"
                  >
                    Go to AI Planner
                  </Link>
                </div>
              </div>
            ) : (
              <div className="my-auto">
                <div className="mb-3">
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#E5C158]">
                    Demo Project Setup
                  </span>
                </div>

                <form onSubmit={handleVerify} className="flex flex-col gap-3.5 sm:gap-4">
                  {/* Field 1: Project Name */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11.5px] font-medium tracking-wide text-white/70">
                      Project Name <span className="text-[#E5C158] ml-0.5">*</span>
                    </label>
                    <div className="group relative flex h-11 items-center rounded-md border border-white/12 bg-[#121215] px-3.5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)] transition-all duration-200 hover:border-white/25 focus-within:border-[#E5C158] focus-within:bg-[#151519] focus-within:ring-2 focus-within:ring-[#E5C158]/20">
                      <Building2 className="size-4 shrink-0 text-[#E5C158]/70 transition-colors group-focus-within:text-[#E5C158] mr-2.5" />
                      <input
                        type="text"
                        value={projectName}
                        onChange={(e) => setProjectName(e.target.value)}
                        placeholder="e.g. Villa Serenity"
                        className="w-full bg-transparent text-[13px] text-white placeholder:text-white/30 focus:outline-none sm:text-[13.5px]"
                      />
                    </div>
                  </div>

                  {/* Field 2: Location */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11.5px] font-medium tracking-wide text-white/70">
                      Location <span className="text-[#E5C158] ml-0.5">*</span>
                    </label>
                    <div className="group relative flex h-11 items-center rounded-md border border-white/12 bg-[#121215] px-3.5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)] transition-all duration-200 hover:border-white/25 focus-within:border-[#E5C158] focus-within:bg-[#151519] focus-within:ring-2 focus-within:ring-[#E5C158]/20">
                      <MapPin className="size-4 shrink-0 text-[#E5C158]/70 transition-colors group-focus-within:text-[#E5C158] mr-2.5" />
                      <input
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="e.g. Patna, Bihar"
                        className="w-full bg-transparent text-[13px] text-white placeholder:text-white/30 focus:outline-none sm:text-[13.5px]"
                      />
                    </div>
                  </div>

                  {/* Field 3: Phone Number */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11.5px] font-medium tracking-wide text-white/70">
                      Phone Number <span className="text-[#E5C158] ml-0.5">*</span>
                    </label>
                    <div className="flex items-center gap-2.5">
                      <div className="group relative flex h-11 flex-1 items-center rounded-md border border-white/12 bg-[#121215] px-3.5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)] transition-all duration-200 hover:border-white/25 focus-within:border-[#E5C158] focus-within:bg-[#151519] focus-within:ring-2 focus-within:ring-[#E5C158]/20">
                        <Phone className="size-4 shrink-0 text-[#E5C158]/70 transition-colors group-focus-within:text-[#E5C158] mr-2.5" />
                        <input
                          type="tel"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={10}
                          value={formPhone}
                          onChange={handlePhoneChange}
                          placeholder="e.g. 98765 43210"
                          className="w-full bg-transparent text-[13px] text-white placeholder:text-white/30 focus:outline-none sm:text-[13.5px]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleSendOtp}
                        disabled={resendTimer > 0 || isSendingOtp}
                        className={`shrink-0 flex h-11 items-center justify-center rounded-md px-4 text-[11.5px] font-bold uppercase tracking-wider text-[#0A0A0B] transition-all duration-200 cursor-pointer ${
                          resendTimer > 0 || isSendingOtp
                            ? "bg-gradient-to-r from-[#E5C158]/50 to-[#C9A24D]/50 opacity-50 cursor-not-allowed"
                            : !otpSent && formPhone.length === 10
                            ? "bg-gradient-to-r from-[#E5C158] to-[#C9A24D] shadow-[0_0_16px_rgba(229,193,88,0.5)] hover:brightness-110 hover:scale-[1.02] active:scale-95 ring-2 ring-[#E5C158]/50"
                            : "bg-gradient-to-r from-[#E5C158] to-[#C9A24D] shadow-[0_2px_10px_rgba(229,193,88,0.25)] hover:brightness-110 hover:scale-[1.02] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                        }`}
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
                    <div className="w-full flex items-center justify-between mb-2 px-1">
                      <span className="text-[11px] font-medium tracking-wide text-white/60">
                        Enter Verification Code
                      </span>
                    </div>
                    <div
                      className="flex w-full items-center justify-center gap-2 sm:gap-2.5"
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
                          disabled={isVerifying}
                          value={digit}
                          onChange={(e) => handleOtpChange(idx, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                          className={`size-10 sm:size-11 rounded-md border text-center text-base sm:text-lg font-bold transition-all duration-200 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed ${
                            digit
                              ? "border-[#E5C158] bg-[#E5C158]/12 text-[#E5C158] shadow-[0_0_12px_rgba(229,193,88,0.2)]"
                              : "border-white/15 bg-[#121215] text-white hover:border-white/30 focus:border-[#E5C158] focus:bg-[#161619] focus:ring-2 focus:ring-[#E5C158]/25 shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)]"
                          }`}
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
                    className="group relative mt-2 flex h-11 sm:h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-md bg-gradient-to-r from-[#E5C158] via-[#DDB05B] to-[#C9A24D] text-[13px] font-bold text-[#0A0A0B] shadow-[0_4px_20px_rgba(229,193,88,0.3)] transition-all duration-300 hover:shadow-[0_6px_28px_rgba(229,193,88,0.45)] hover:scale-[1.01] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer sm:text-[13.5px]"
                  >
                    <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full" />
                    {isVerifying ? (
                      <>
                        <Loader2 className="size-4 animate-spin text-[#0A0A0B]" />
                        <span>Verifying & Creating...</span>
                      </>
                    ) : (
                      <>
                        <span>Verify and Create Project</span>
                        <ArrowRight className="size-4 text-[#0A0A0B] transition-transform duration-300 group-hover:translate-x-0.5" />
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
    </div>
  );
}

function ContactCard({
  type,
  label,
  value,
  href,
  copied,
  onCopy,
}: {
  type: ContactType;
  label: string;
  value: string;
  href: string;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div className={`group flex min-w-0 items-end gap-2 ${type === "phone" ? "sm:border-l sm:border-white/10 sm:pl-3" : "sm:pr-1"}`}>
      <a
        href={href}
        className="min-w-0 flex-1 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24D]/30"
      >
        <span className="block text-[11px] text-white/40">
          {label}
        </span>
        <span className="mt-0.5 block text-[12px] font-medium text-white sm:text-[13px] whitespace-nowrap">
          {value}
        </span>
      </a>
      <button
        type="button"
        onClick={onCopy}
        aria-label={`Copy ${label.toLowerCase()} address`}
        className="grid size-7 shrink-0 place-items-center rounded-[7px] text-white/30 transition-[color,background-color,opacity] duration-200 hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24D]/30 cursor-pointer"
      >
        {copied ? (
          <Check className="size-3.5 text-[#C9A24D]" aria-hidden="true" />
        ) : (
          <Copy className="size-3.5" aria-hidden="true" />
        )}
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? `${label} copied` : ""}
      </span>
    </div>
  );
}

function ConstructionMark() {
  return (
    <svg viewBox="0 0 120 64" className="h-auto w-full" fill="none">
      <path d="M4 59.5h112M24 59V22l22-12 22 12v37M46 10v49M68 30h21v29M89 39h16v20" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M30 28h10m-10 9h10m-10 9h10m12-25h10m-10 9h10m-10 9h10m12 0h10m-10 9h10m10-2h6" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
      <path d="M10 50V5m0 0h78M10 5l10 7M10 5 3 12m85-7-6 6M82 11v15m-3 0h6l-3 5-3-5Z" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 17h7l-7 8h7l-7 8h7l-7 8h7" stroke="currentColor" strokeWidth=".9" strokeLinecap="round" />
    </svg>
  );
}
