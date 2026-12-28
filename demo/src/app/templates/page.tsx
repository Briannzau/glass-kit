import { redirect } from 'next/navigation'

// Theme Studio and Templates are one Appearance page now.
export default function TemplatesPage() {
  redirect('/appearance')
}
