import { currentAdmin } from "@/lib/session";
import { listAdmins } from "@/lib/admins";
import SettingsClient from "./SettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const me = await currentAdmin();
  const admins = await listAdmins();
  return <SettingsClient email={me?.email ?? ""} admins={admins} />;
}