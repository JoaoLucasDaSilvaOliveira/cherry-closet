"use client";

import dynamic from "next/dynamic";

const CherryApp = dynamic(() => import("../../src/cherry-app.jsx"), {
  ssr: false,
});

export default function SpaShell() {
  return <CherryApp />;
}
