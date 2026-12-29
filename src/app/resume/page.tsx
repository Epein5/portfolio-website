import type { Metadata } from "next";
import Resume from "@/components/Resume";

export const metadata: Metadata = {
  title: "Aayush Gautam · Engineering résumé",
  description: "Full Stack Engineer at Oncefound in Kathmandu. Explore Aayush’s AI projects, technical decisions, experience, and contact details.",
};

export default function ResumePage() {
  return (
    <main className="min-h-dvh bg-[#101725] px-5 py-10 scheme-dark sm:px-10 sm:py-16">
      <Resume standalone />
    </main>
  );
}
