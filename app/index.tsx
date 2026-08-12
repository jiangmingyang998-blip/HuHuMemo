import { AppErrorBoundary } from "@/components/AppErrorBoundary";
import { WorkbenchApp } from "@/screens/WorkbenchApp";

export default function Index() {
  return (
    <AppErrorBoundary>
      <WorkbenchApp />
    </AppErrorBoundary>
  );
}
