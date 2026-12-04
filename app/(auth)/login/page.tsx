import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { LoginPageClient } from '@/components/login/LoginPageClient'
import { SettingsHydrator } from '@/components/settings/SettingsHydrator'
import { hasAccessSession } from '@/lib/auth/access-server'
import { isPasskeyLoginAvailable } from '@/lib/auth/passkey'
import { getProjectTitles } from '@/lib/data/settings'

export async function generateMetadata(): Promise<Metadata> {
  const { subtitle } = await getProjectTitles()
  return {
    title: `登录 | ${subtitle}`,
    description: `输入访问秘钥以进入 ${subtitle}`,
  }
}

export default async function LoginPage() {
  if (await hasAccessSession()) {
    redirect('/dashboard')
  }

  const [projectTitles, passkeyAvailable] = await Promise.all([
    getProjectTitles(),
    isPasskeyLoginAvailable().catch(() => false),
  ])

  return (
    <>
      <SettingsHydrator projectTitles={projectTitles} />
      <LoginPageClient passkeyAvailable={passkeyAvailable} />
    </>
  )
}
