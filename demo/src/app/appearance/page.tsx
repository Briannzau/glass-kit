'use client'

import Shell from '@/components/Shell'
import Appearance from '@/glass/components/theme/Appearance'
import { StudioPreview, WidgetVariantGallery } from '@/glass/components/theme/StudioPreview'
import { widgets } from '@/glass/widgets/registry'

export default function AppearancePage() {
  return (
    <Shell title="Appearance" subtitle="Theme, background, panels, motion and type. Changes apply everywhere and stay in this browser.">
      <Appearance preview={<StudioPreview />} widgets={<WidgetVariantGallery registry={widgets} />} />
    </Shell>
  )
}
