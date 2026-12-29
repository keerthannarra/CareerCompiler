import React from 'react';
import { AppShell } from '../../components/AppShell';

export default function TemplatesLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
