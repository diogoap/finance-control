export interface NavItem {
  key: string;
  to: string;
  icon: string;
  labelKey: string;
  /** Shorter label for the phone bottom bar, where space is tight */
  shortLabelKey?: string;
  /** Sidebar section */
  group: 'money' | 'manage';
  /** Shown as its own tab in the phone bottom bar (the rest go under "More") */
  tab: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { key: 'home', to: '/', icon: 'pi pi-home', labelKey: 'navbar.items.home', group: 'money', tab: true },
  { key: 'expenses', to: '/expenses', icon: 'pi pi-arrow-up-right', labelKey: 'navbar.items.expenses', group: 'money', tab: true },
  { key: 'incomes', to: '/incomes', icon: 'pi pi-arrow-down-left', labelKey: 'navbar.items.incomes', group: 'money', tab: true },
  { key: 'transfers', to: '/transfers', icon: 'pi pi-arrow-right-arrow-left', labelKey: 'navbar.items.transfers', shortLabelKey: 'ui.nav.transfersShort', group: 'money', tab: true },
  { key: 'loans', to: '/loans', icon: 'pi pi-money-bill', labelKey: 'navbar.items.loans', group: 'money', tab: false },
  { key: 'categories', to: '/categories', icon: 'pi pi-tags', labelKey: 'navbar.items.categories', group: 'manage', tab: false },
  { key: 'accounts', to: '/accounts', icon: 'pi pi-building-columns', labelKey: 'navbar.items.accounts', group: 'manage', tab: false },
];
