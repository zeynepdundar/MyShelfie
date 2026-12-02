"use client";

import { LegalDocumentPage } from "@/components/legal/legal-document";
import { supportContent } from "@/components/legal/support-content";

/** Destek sayfası (App Store "Support URL"). */
export function SupportPage() {
  return <LegalDocumentPage content={supportContent} />;
}
