import Sidebar from "./Sidebar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="md:grid md:min-h-screen md:grid-cols-[224px_1fr]">
      <Sidebar />
      <div className="min-w-0">{children}</div>
    </div>
  );
}