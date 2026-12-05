"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

const BRAND_MARK_INTERVAL_MS = 5 * 60_000;

/** Persistent home control: cross-fades between the eye mark and the NeverSleep wordmark. */
export function BrandHome() {
  const [showWordmark, setShowWordmark] = useState(false);

  useEffect(() => {
    const interval = window.setInterval(() => setShowWordmark((current) => !current), BRAND_MARK_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, []);

  return <Link className="brand-home" href="/" aria-label="NeverSleep home">
    <span className={`wordmark-visual ${showWordmark ? "is-wordmark" : "is-mark"}`}>
      <Image className="wordmark-image wordmark-image-mark" src="/neversleep-eye-left.png" alt="" width={29} height={28} priority aria-hidden="true" />
      <Image className="wordmark-image wordmark-image-wordmark" src="/neversleep-wordmark.svg" alt="" width={100} height={40} priority aria-hidden="true" />
    </span>
    <span className="sr-only">NeverSleep home</span>
  </Link>;
}
