import { ChevronLeft } from 'lucide-react'
import { HeaderButton } from '@/components/AppHeader'
import { useBack } from '@/hooks/useBack'

export function BackButton() {
  const back = useBack()
  return (
    <HeaderButton label="Back" onClick={back}>
      <ChevronLeft className="size-7" />
    </HeaderButton>
  )
}
