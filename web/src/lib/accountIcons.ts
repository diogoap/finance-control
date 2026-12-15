import type { Component } from 'vue';
import {
  Banknote,
  Bitcoin,
  Briefcase,
  Building,
  Car,
  ChartLine,
  CircleDollarSign,
  Coins,
  CreditCard,
  Euro,
  Gift,
  Globe,
  HandCoins,
  House,
  Landmark,
  PiggyBank,
  Plane,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Store,
  Vault,
  Wallet,
} from '@lucide/vue';

/** The account fields needed to draw its icon. */
export interface AccountLook {
  _id?: string;
  name?: string;
  icon?: string | null;
  color?: string | null;
  imageVersion?: string | null;
}

export interface AccountIconOption {
  /** Stored on the account (`icon`). */
  key: string;
  /** i18n key under `accounts.icons`. */
  label: string;
  component: Component;
}

export const ACCOUNT_ICONS: AccountIconOption[] = [
  { key: 'landmark', label: 'bank', component: Landmark },
  { key: 'credit-card', label: 'creditCard', component: CreditCard },
  { key: 'wallet', label: 'wallet', component: Wallet },
  { key: 'piggy-bank', label: 'savings', component: PiggyBank },
  { key: 'banknote', label: 'cash', component: Banknote },
  { key: 'coins', label: 'coins', component: Coins },
  { key: 'hand-coins', label: 'lending', component: HandCoins },
  { key: 'vault', label: 'safe', component: Vault },
  { key: 'chart-line', label: 'investments', component: ChartLine },
  { key: 'bitcoin', label: 'crypto', component: Bitcoin },
  { key: 'circle-dollar-sign', label: 'dollar', component: CircleDollarSign },
  { key: 'euro', label: 'euro', component: Euro },
  { key: 'smartphone', label: 'digitalWallet', component: Smartphone },
  { key: 'globe', label: 'international', component: Globe },
  { key: 'plane', label: 'travel', component: Plane },
  { key: 'briefcase', label: 'work', component: Briefcase },
  { key: 'building', label: 'company', component: Building },
  { key: 'store', label: 'store', component: Store },
  { key: 'shopping-bag', label: 'shopping', component: ShoppingBag },
  { key: 'house', label: 'home', component: House },
  { key: 'car', label: 'car', component: Car },
  { key: 'gift', label: 'gift', component: Gift },
  { key: 'shield-check', label: 'insurance', component: ShieldCheck },
];

const iconsByKey = new Map(ACCOUNT_ICONS.map((o) => [o.key, o.component]));

// `sm` follows the table row density; `lg` matches the leading badge of phone list cards.
export const ACCOUNT_ICON_SIZES = {
  xs: '1.125rem',
  sm: 'var(--fc-avatar-size)',
  md: '1.75rem',
  lg: 'var(--fc-leading-size)',
} as const;

export type AccountIconSize = keyof typeof ACCOUNT_ICON_SIZES;

export interface AccountColorOption {
  /** i18n key under `accounts.colors`. */
  label: string;
  hex: string;
}

export const ACCOUNT_COLORS: AccountColorOption[] = [
  { label: 'green', hex: '#047857' },
  { label: 'teal', hex: '#0f766e' },
  { label: 'sky', hex: '#0369a1' },
  { label: 'blue', hex: '#1d4ed8' },
  { label: 'indigo', hex: '#4338ca' },
  { label: 'violet', hex: '#6d28d9' },
  { label: 'magenta', hex: '#a21caf' },
  { label: 'pink', hex: '#be185d' },
  { label: 'red', hex: '#dc2626' },
  { label: 'orange', hex: '#c2410c' },
  { label: 'yellow', hex: '#facc15' },
  { label: 'gray', hex: '#52525b' },
  { label: 'black', hex: '#18181b' },
];

// Accounts without a chosen colour get one of these, picked from the name.
const AUTO_COLORS = ACCOUNT_COLORS.filter((c) => !['yellow', 'gray', 'black'].includes(c.label)).map((c) => c.hex);

const HEX = /^#[0-9a-f]{6}$/i;
const DARK_TEXT = '#18181b';
const LIGHT_TEXT = '#ffffff';

export function accountIconComponent(key: string | null | undefined): Component | null {
  return (key && iconsByKey.get(key)) || null;
}

export function autoAccountColor(name: string | undefined): string {
  let hash = 0;
  for (const ch of (name ?? '').trim().toLowerCase()) hash = (hash * 31 + ch.codePointAt(0)!) | 0;
  return AUTO_COLORS[Math.abs(hash) % AUTO_COLORS.length];
}

export function accountColor(account: AccountLook): string {
  return account.color && HEX.test(account.color) ? account.color : autoAccountColor(account.name);
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** White or near-black, whichever reads better on the given background. */
export function readableTextOn(hex: string): string {
  const l = luminance(hex);
  const onWhite = 1.05 / (l + 0.05);
  const onDark = (l + 0.05) / (luminance(DARK_TEXT) + 0.05);
  return onWhite >= onDark ? LIGHT_TEXT : DARK_TEXT;
}

/** One letter per word, at most two: "Main checking" → "MC", "Wallet" → "W". */
export function accountInitials(name: string | undefined): string {
  const words = (name ?? '').split(/\s+/).filter((w) => /^[\p{L}\p{N}]/u.test(w));
  return words
    .slice(0, 2)
    .map((w) => Array.from(w)[0].toUpperCase())
    .join('');
}

interface WithAccounts {
  _account?: AccountLook | null;
  detail?: { _account?: AccountLook | null }[];
}

/** Distinct accounts of an expense or income, in the order its lines use them. */
export function accountsOf(entry: WithAccounts): AccountLook[] {
  if (!entry.detail?.length) return entry._account ? [entry._account] : [];
  const seen = new Set<string>();
  const out: AccountLook[] = [];
  for (const line of entry.detail) {
    const account = line._account;
    if (!account) continue;
    const id = account._id ?? account.name ?? '';
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(account);
  }
  return out;
}
