"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";

export function TrustLensLogo({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 select-none focus:outline-none"
      aria-label="TrustLens Home"
    >
      <Image
        src="/trustlens-logo.png"
        alt=""
        width={581}
        height={704}
        className="h-7 w-auto shrink-0"
        aria-hidden="true"
      />
      <span className="text-[20px] font-bold tracking-[-0.02em] text-[#0B56A4]">
        TrustLens
      </span>
    </Link>
  );
}
