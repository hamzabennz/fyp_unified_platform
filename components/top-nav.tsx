"use client";

import Link from "next/link";
import { Moon, Sun, Shield } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";

export function TopNav({ right }: { right?: React.ReactNode }) {
  const { theme, toggleTheme } = useTheme();
  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/80 backdrop-blur">
      <div className="flex h-14 items-center justify-between px-4 md:px-6">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-purple-400 text-white">
            <Shield className="h-4 w-4" />
          </div>
          <span className="font-semibold tracking-tight">
            FYP Investigation Platform
          </span>
        </Link>
        <div className="flex items-center gap-2">
          {right}
          <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </header>
  );
}
