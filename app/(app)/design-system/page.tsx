import { requireAuth } from "@/lib/auth";
import { DesignSystemShowcase } from "@/components/design-system/design-system-showcase";

export const dynamic = "force-dynamic";

export default async function DesignSystemPage() {
  await requireAuth();
  return <DesignSystemShowcase />;
}
