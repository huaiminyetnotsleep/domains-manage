import { SettingsPageClient } from '@/components/settings/SettingsPageClient'
import { DataBoundary } from '@/components/common/DataSourceError'
import { getNotificationSettingsPageData } from '@/lib/data/settings'

export default function SettingsPage() {
  return (
    <DataBoundary load={() => getNotificationSettingsPageData()}>
      {(notificationSettings) => <SettingsPageClient notificationSettings={notificationSettings} />}
    </DataBoundary>
  )
}
