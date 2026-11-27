"use client";
import { useEffect } from "react";
import { pageTitle } from "./brand";

export function useDocTitle(title?: string) {
  useEffect(() => {
    document.title = pageTitle(title);
  }, [title]);
}
