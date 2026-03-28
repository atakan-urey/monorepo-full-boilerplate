import type { ReactNode } from 'react';

import { LandingLayout } from '@/components/layouts/LandingLayout';

interface LandingGroupLayoutProps {
  children: ReactNode;
}

export default function LandingGroupLayout({ children }: LandingGroupLayoutProps) {
  return <LandingLayout>{children}</LandingLayout>;
}
