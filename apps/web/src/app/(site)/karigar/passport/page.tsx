import type { Metadata } from "next";
import { PassportBuilderPage } from "@/features/explore/PassportBuilder";

export const metadata: Metadata = { title: "Tola · Work Passport" };

export default function Page() {
  return <PassportBuilderPage />;
}
