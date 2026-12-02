
"use client";

import { useActionState } from "react";
import {
  saveSocialLinks,
  type SocialLinksState,
} from "./actions";

const initialState: SocialLinksState = {};

const fields = [
  { name: "twitter", label: "Twitter / X" },
  { name: "telegram", label: "Telegram" },
  { name: "discord", label: "Discord" },
  { name: "instagram", label: "Instagram" },
  { name: "linkedin", label: "LinkedIn" },
  { name: "youtube", label: "YouTube" },
] as const;

export default function SocialMediaForm({
  initialLinks,
}: {
  initialLinks: Record<string, string>;
}) {
  const [state, formAction, pending] = useActionState(
    saveSocialLinks,
    initialState
  );

  return (
    <form action={formAction} className="space-y-6">
      <div className="grid gap-5 md:grid-cols-2">
        {fields.map((field) => (
          <div key={field.name}>
            <label
              htmlFor={field.name}
              className="mb-2 block text-sm font-medium text-gray-300"
            >
              {field.label}
            </label>

            <input
              id={field.name}
              name={field.name}
              type="url"
              defaultValue={initialLinks[field.name] || ""}
              placeholder={`https://${field.name}.com/your-page`}
              className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none transition focus:border-[#D9C266]"
            />
          </div>
        ))}
      </div>

      {state.error && (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
          {state.error}
        </p>
      )}

      {state.success && (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
          Social media links saved successfully!
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-xl bg-[#D9C266] px-7 py-3 font-semibold text-black transition hover:bg-[#e8d58d] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Saving..." : "Save Social Links"}
      </button>
    </form>
  );
}
