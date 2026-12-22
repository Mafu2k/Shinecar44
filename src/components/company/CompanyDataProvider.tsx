"use client";

import { createContext, useContext, type ReactNode } from "react";
import { FALLBACK_COMPANY, type CompanyData } from "@/content/company";

const CompanyDataContext = createContext<CompanyData>(FALLBACK_COMPANY);

export function CompanyDataProvider({ value, children }: { value: CompanyData; children: ReactNode }) {
  return <CompanyDataContext value={value}>{children}</CompanyDataContext>;
}

export function useCompanyData(): CompanyData {
  return useContext(CompanyDataContext);
}
