"use client";
import { Button } from "@/components/ui/button";

import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { applicationReceiptSchema, workflowRequest } from "./api";
import { buttonClass, fieldClass } from "./ui";

export default function FranchiseApplication() {
  const key = useRef<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const mutation = useMutation({
    mutationFn: () => {
      key.current ??= crypto.randomUUID();
      return workflowRequest(
        "franchise/applications",
        applicationReceiptSchema,
        {
          idempotencyKey: key.current,
          name: name.trim(),
          phone: phone.trim(),
          ...(city.trim() ? { city: city.trim() } : {}),
        },
      );
    },
  });
  const changed = () => {
    key.current = null;
    mutation.reset();
  };
  if (mutation.isSuccess)
    return (
      <section
        aria-label="Franchise application receipt"
        className="space-y-3 rounded-2xl border border-[#C9A24D]/30 bg-[#111010] p-6 text-left text-white feature-workspace"
      >
        <h2 className="text-xl font-semibold">Application received</h2>
        <p role="status" className="workspace-state">
          Your application was saved. Reference:{" "}
          <span className="break-all font-mono">{mutation.data.reference}</span>
        </p>
        <p className="text-sm text-white/65">
          This receipt confirms capture for review. It does not approve a
          franchise, reserve territory or collect payment.
        </p>
      </section>
    );
  return (
    <form
      aria-label="Franchise application"
      className="feature-workspace w-full space-y-5 rounded-2xl border border-[#C9A24D]/30 bg-[#111010] p-6 text-left text-white"
      onSubmit={(event) => {
        event.preventDefault();
        if (!mutation.isPending) mutation.mutate();
      }}
    >
      <h2 className="text-xl font-semibold">Request a franchise review</h2>
      <p className="text-sm text-white/65">
        Share your details for an application review. Commercial terms,
        eligibility and territory availability are confirmed separately.
      </p>
      <fieldset
        disabled={mutation.isPending}
        className="grid gap-4 sm:grid-cols-2"
      >
        <label>
          Your name
          <input
            required
            autoComplete="name"
            maxLength={120}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              changed();
            }}
            className={fieldClass}
          />
        </label>
        <label>
          Contact phone
          <input
            required
            type="tel"
            autoComplete="tel"
            maxLength={40}
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value);
              changed();
            }}
            className={fieldClass}
          />
        </label>
        <label className="sm:col-span-2">
          City (optional)
          <input
            autoComplete="address-level2"
            maxLength={120}
            value={city}
            onChange={(event) => {
              setCity(event.target.value);
              changed();
            }}
            className={fieldClass}
          />
        </label>
        <Button
          dark
          variant="primary"
          className={`${buttonClass} justify-self-start`}
        >
          {mutation.isPending
            ? "Saving application…"
            : "Submit franchise application"}
        </Button>
      </fieldset>
      {mutation.isError && (
        <p role="alert" className="workspace-state text-sm text-amber-200">
          {mutation.error.message} Your details are retained; unchanged retries
          reuse the same application key.
        </p>
      )}
    </form>
  );
}
