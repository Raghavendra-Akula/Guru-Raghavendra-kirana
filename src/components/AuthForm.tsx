"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn, Mail, Phone, UserPlus } from "lucide-react";
import { api } from "@/lib/client-api";
import type { User } from "@/types/domain";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string;
            callback: (response: { credential: string }) => void;
          }) => void;
          renderButton: (
            element: HTMLElement,
            options: { theme: string; size: string; width?: string }
          ) => void;
        };
      };
    };
  }
}

type AuthResponse = {
  user: User;
};

type OtpRequestResponse = {
  message: string;
  devCode?: string;
};

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: ""
  });
  const [otpPhone, setOtpPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [devCode, setDevCode] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!googleClientId) return;
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => {
      const container = document.getElementById("google-signin");
      if (!container || !window.google) return;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          try {
            await api<AuthResponse>("/api/auth/google", {
              method: "POST",
              body: JSON.stringify({ credential: response.credential })
            });
            router.push("/");
            router.refresh();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Google sign-in failed.");
          }
        }
      });
      window.google.accounts.id.renderButton(container, {
        theme: "outline",
        size: "large",
        width: "100%"
      });
    };
    document.head.appendChild(script);
    return () => {
      script.remove();
    };
  }, [googleClientId, router]);

  async function submitEmailAuth(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      await api<AuthResponse>(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
        method: "POST",
        body: JSON.stringify(form)
      });
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  async function requestOtp() {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await api<OtpRequestResponse>("/api/auth/otp/request", {
        method: "POST",
        body: JSON.stringify({ phone: otpPhone })
      });
      setDevCode(response.devCode || "");
      setMessage(response.devCode ? `OTP: ${response.devCode}` : response.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send OTP.");
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp() {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      await api<AuthResponse>("/api/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ phone: otpPhone, code: otpCode || devCode })
      });
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-wrap">
      <section className="auth-card stack">
        <div>
          <h1>{mode === "login" ? "Sign in" : "Create account"}</h1>
          <p className="muted">
            {mode === "login"
              ? "Access your cart, orders, and saved addresses."
              : "Start ordering groceries with saved addresses and order history."}
          </p>
        </div>

        {error ? <div className="alert">{error}</div> : null}
        {message ? <div className="success">{message}</div> : null}

        <form className="stack" onSubmit={submitEmailAuth}>
          {mode === "register" ? (
            <label>
              Name
              <input
                className="input"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                required
              />
            </label>
          ) : null}
          <label>
            Email
            <input
              className="input"
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              required
            />
          </label>
          {mode === "register" ? (
            <label>
              Phone
              <input
                className="input"
                value={form.phone}
                onChange={(event) => setForm({ ...form, phone: event.target.value })}
                inputMode="numeric"
              />
            </label>
          ) : null}
          <label>
            Password
            <input
              className="input"
              type="password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              required
            />
          </label>
          <button className="btn" disabled={loading}>
            {mode === "login" ? <LogIn size={18} /> : <UserPlus size={18} />}
            {mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>

        {googleClientId ? <div id="google-signin" /> : null}

        <div className="panel stack">
          <strong className="icon-text">
            <Phone size={17} />
            Phone OTP
          </strong>
          <input
            className="input"
            value={otpPhone}
            onChange={(event) => setOtpPhone(event.target.value)}
            inputMode="numeric"
            placeholder="10 digit mobile"
          />
          <div className="row">
            <input
              className="input"
              value={otpCode}
              onChange={(event) => setOtpCode(event.target.value)}
              inputMode="numeric"
              placeholder="OTP"
            />
            <button className="btn-secondary" type="button" onClick={requestOtp} disabled={loading}>
              <Mail size={16} />
              Send
            </button>
          </div>
          <button className="btn" type="button" onClick={verifyOtp} disabled={loading}>
            <LogIn size={18} />
            Verify
          </button>
        </div>

        <div className="muted">
          {mode === "login" ? (
            <>
              New customer? <Link href="/register">Create account</Link>
            </>
          ) : (
            <>
              Already registered? <Link href="/login">Sign in</Link>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
