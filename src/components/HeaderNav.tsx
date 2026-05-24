"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { api } from "@/lib/client-api";
import type { User } from "@/types/domain";

type MeResponse = {
  user: User | null;
};

export function HeaderNav() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    api<MeResponse>("/api/auth/me")
      .then((response) => setUser(response.user))
      .catch(() => setUser(null));
  }, []);

  const isAdmin = user?.role === "ADMIN";

  return (
    <nav className="nav-actions" aria-label="Primary navigation">
      <Link href="/account">Account</Link>
      {!isAdmin ? <Link href="/checkout">Checkout</Link> : null}
      <Link href="/admin" className="admin-link">
        <ShieldCheck size={16} />
        Admin
      </Link>
    </nav>
  );
}
