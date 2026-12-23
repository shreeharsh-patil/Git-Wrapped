"use client";

import { createContext, useContext, type ReactNode } from "react";
import { MotionConfig } from "motion/react";

interface MotionPreferencesValue {
  enabled: true;
  osPrefersReduced: false;
  preference: "on";
}

const MotionPreferencesContext = createContext<MotionPreferencesValue>({
  enabled: true,
  osPrefersReduced: false,
  preference: "on",
});

/**
 * FX are permanently enabled across the site with no toggle button.
 */
export function MotionPreferencesProvider({ children }: { children: ReactNode }) {
  return (
    <MotionPreferencesContext.Provider value={{ enabled: true, osPrefersReduced: false, preference: "on" }}>
      <MotionConfig reducedMotion="never">{children}</MotionConfig>
    </MotionPreferencesContext.Provider>
  );
}

export function useMotionEnabled(): boolean {
  return useContext(MotionPreferencesContext).enabled;
}

export function useMotionPreferences(): MotionPreferencesValue {
  return useContext(MotionPreferencesContext);
}
