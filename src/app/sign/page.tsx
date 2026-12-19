import { notFound } from "next/navigation";
import SignPad from "./SignPad";

// Dev-only page for recording the signature. Hidden in production.
export default function SignPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <SignPad />;
}
