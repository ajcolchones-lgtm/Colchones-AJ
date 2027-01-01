import {
  Award,
  CheckCircle2,
  Clock,
  CreditCard,
  HeartHandshake,
  MapPin,
  MessageCircle,
  Package,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';

export const BENEFIT_ICON_OPTIONS = [
  'Truck',
  'ShieldCheck',
  'MessageCircle',
  'Sparkles',
  'CreditCard',
  'Clock',
  'Award',
  'HeartHandshake',
  'Package',
  'MapPin',
  'CheckCircle2',
  'Star',
] as const;

export function DynamicIcon({ name, size = 20 }: { name: string; size?: number }) {
  switch (name) {
    case 'Truck':
      return <Truck size={size} />;
    case 'ShieldCheck':
      return <ShieldCheck size={size} />;
    case 'MessageCircle':
      return <MessageCircle size={size} />;
    case 'Sparkles':
      return <Sparkles size={size} />;
    case 'CreditCard':
      return <CreditCard size={size} />;
    case 'Clock':
      return <Clock size={size} />;
    case 'Award':
      return <Award size={size} />;
    case 'HeartHandshake':
      return <HeartHandshake size={size} />;
    case 'Package':
      return <Package size={size} />;
    case 'MapPin':
      return <MapPin size={size} />;
    case 'CheckCircle2':
      return <CheckCircle2 size={size} />;
    case 'Star':
      return <Star size={size} />;
    default:
      return <ShieldCheck size={size} />;
  }
}
