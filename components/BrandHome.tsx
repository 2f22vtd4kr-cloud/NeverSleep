"use client";

import Image from "next/image";
import Link from "next/link";

/** The supplied NeverSleep eye is the permanent brand mark. */
export function BrandHome() {
  return <Link className="brand-home" href="/" aria-label="NeverSleep home">
    <Image
      className="brand-home-eye"
      src="/neversleep-eye-left.png"
      alt=""
      width={44}
      height={44}
      priority
      aria-hidden="true"
    />
    <span className="sr-only">NeverSleep home</span>
  </Link>;
}
