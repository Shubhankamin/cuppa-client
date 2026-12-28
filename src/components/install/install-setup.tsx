"use client";

import { useEffect } from "react";
import { setUpInstall } from "@/lib/install";

export function InstallSetup() {
  useEffect(setUpInstall, []);
  return null;
}
