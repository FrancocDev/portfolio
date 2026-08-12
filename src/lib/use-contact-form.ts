import { useState } from "react";
import { WEB3FORMS_KEY } from "@/lib/web3forms-config";

export type ContactFormStatus = "idle" | "submitting" | "success" | "error";

interface ContactFormValues {
  name: string;
  email: string;
  message: string;
}

interface UseContactFormOptions {
  onSuccess?: (values: ContactFormValues) => void;
}

export function useContactForm({ onSuccess }: UseContactFormOptions = {}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [status, setStatus] = useState<ContactFormStatus>("idle");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Honeypot check — silently drop bot submissions
    if (honeypot) return;

    if (!name.trim() || !email.trim() || !message.trim()) {
      setError("Please fill in all fields.");
      return;
    }

    if (!WEB3FORMS_KEY) {
      setStatus("error");
      setError("Contact form is not configured.");
      return;
    }

    setStatus("submitting");
    setError("");

    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          name,
          email,
          message,
          subject: `New contact from ${name}`,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || data.success === false) {
        throw new Error(data.message || "Failed to send message.");
      }

      setStatus("success");
      onSuccess?.({ name, email, message });
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  };

  return {
    name,
    setName,
    email,
    setEmail,
    message,
    setMessage,
    honeypot,
    setHoneypot,
    status,
    setStatus,
    error,
    handleSubmit,
  };
}
