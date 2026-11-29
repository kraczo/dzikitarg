import React from 'react';
import { ShieldCheck } from 'lucide-react';
import AuthLayout from '@/components/AuthLayout';

export default function OAuthConsent() {
  return <AuthLayout icon={ShieldCheck} title="Autoryzacja niedostępna" subtitle="Ta nieaktywna integracja platformowa nie jest częścią dzikitarg.pl." />;
}
