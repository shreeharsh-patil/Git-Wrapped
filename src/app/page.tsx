import { Landing } from "@/components/landing/landing";
import { authConfigured } from "@/lib/auth/session";

export default function HomePage() {
  return <Landing authEnabled={authConfigured()} />;
}
