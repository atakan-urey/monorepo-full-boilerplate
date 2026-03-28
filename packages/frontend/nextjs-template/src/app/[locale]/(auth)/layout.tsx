import type { ReactNode } from 'react';

import { BlankLayout } from '@/components/layouts/BlankLayout';

interface AuthGroupLayoutProps {
  children: ReactNode;
}

export default function AuthGroupLayout({ children }: AuthGroupLayoutProps) {
  return <BlankLayout>{children}</BlankLayout>;
}
