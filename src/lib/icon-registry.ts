// Icon registry — maps string names to Lucide icon components.
// Used to serialize/deserialize homepage sections for DB storage.
import {
  LayoutTemplate, Image as ImageIcon, Layers, Flame, Trophy, Zap, Grid3x3, Quote,
  HelpCircle, Navigation, Sparkles, Bell, MousePointerClick, Star, type LucideIcon,
} from 'lucide-react'

export const ICON_REGISTRY: Record<string, LucideIcon> = {
  hero: ImageIcon,
  sliders: Layers,
  featured: Star,
  trending: Flame,
  bestvalue: Trophy,
  flash: Zap,
  categories: Grid3x3,
  testimonials: Quote,
  faq: HelpCircle,
  footer: LayoutTemplate,
  navigation: Navigation,
  promo: Sparkles,
  popups: MousePointerClick,
  announcement: Bell,
}

export function resolveIcon(name: string): LucideIcon {
  return ICON_REGISTRY[name] || ImageIcon
}
