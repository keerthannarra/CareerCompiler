import React from 'react';
import { AppShell } from '../../components/AppShell';

export default function TailorLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
