import React from "react";
import { primusCredentials } from "@/lib/secrets";
import { TwilightBackdrop } from "@/components/TwilightBackdrop";
import { Navbar } from "@/components/Navbar";
import { ExecutionDesk } from "@/components/ExecutionDesk";
import { Footer } from "@/components/Footer";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const mode = primusCredentials().live ? "live" : "preview";
  return (
    <div className="relative min-h-screen flex flex-col">
      <TwilightBackdrop />
      <Navbar mode={mode} />
      <div className="flex-1">
        <ExecutionDesk initialMode={mode} />
      </div>
      <Footer />
    </div>
  );
}
