import { PaywallGate } from '@/components/paywall-gate'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <PaywallGate>{children}</PaywallGate>
}
