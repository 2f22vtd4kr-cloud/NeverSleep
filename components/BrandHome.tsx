"use client";

import Image from "next/image";
import Link from "next/link";

/** The supplied NeverSleep eye is the permanent brand mark. */
export function BrandHome() {
  return <Link className="brand-home" href="/" aria-label="NeverSleep home">
    <Image className="brand-home-eye" src="/neversleep-eye-logo.png" alt="" width={36} height={36} priority aria-hidden="true" />
    <Image className="brand-home-wordmark" src="/neversleep-wordmark.svg" alt="" width={88} height={36} priority aria-hidden="true" />
    <span className="sr-only">NeverSleep home</span>
  </Link>;
}
