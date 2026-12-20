import {
  Building2Icon,
  HistoryIcon,
  HomeIcon,
  GiftIcon,
  PackageIcon,
  StarIcon,
  ReceiptTextIcon,
  UsersRoundIcon,
  WalletIcon,
  ShoppingCartIcon,
  TruckIcon,
  UsersIcon,
  ShieldIcon,
  UserCogIcon,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  /** Only active on this exact path (section roots such as /admin). */
  exact?: boolean;
}

// Menu items are added with the modules that own them (items, stock sessions, orders, driver
// locations, points, rewards — PRD phases 1–4). The shell hides what the user may not open.

/** Admin Console sidebar (Admin Organisasi and drivers). */
export const ADMIN_NAV: NavItem[] = [
  { title: "Beranda", href: "/admin", icon: HomeIcon, exact: true },
  { title: "Sesi stok", href: "/admin/stock-sessions", icon: TruckIcon },
  { title: "Kasir", href: "/admin/cashier", icon: ShoppingCartIcon },
  { title: "Pesanan", href: "/admin/orders", icon: ReceiptTextIcon },
  { title: "Pelanggan", href: "/admin/customers", icon: UsersRoundIcon },
  { title: "Poin item", href: "/admin/points", icon: StarIcon },
  { title: "Reward", href: "/admin/rewards", icon: GiftIcon },
  { title: "Driver", href: "/admin/drivers", icon: UsersIcon },
  { title: "Item", href: "/admin/items", icon: PackageIcon },
  { title: "Gaji driver", href: "/admin/payroll", icon: WalletIcon },
  { title: "Log aktivitas", href: "/admin/activity-logs", icon: HistoryIcon },
];

/** Platform Console sidebar (platform employees). */
export const PLATFORM_NAV: NavItem[] = [
  { title: "Monitoring", href: "/platform", icon: HomeIcon, exact: true },
  { title: "Organisasi", href: "/platform/organizations", icon: Building2Icon },
  { title: "Peran", href: "/platform/roles", icon: ShieldIcon },
  { title: "Pengguna", href: "/platform/users", icon: UserCogIcon },
];
