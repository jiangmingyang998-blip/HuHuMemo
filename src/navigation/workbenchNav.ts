import {
  BarChart3,
  CalendarDays,
  CreditCard,
  Dumbbell,
  Flower2,
  LucideIcon,
  Newspaper,
  PawPrint,
  PiggyBank,
  Receipt,
  Scale,
  Settings,
  Shirt,
  Sparkles,
  Wallet
} from "lucide-react-native";
import { ModuleId } from "@/types/models";

export type NavGroupId = "daily" | "work" | "pet" | "money";

export interface WorkbenchNavItem {
  id: string;
  group: NavGroupId;
  label: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  module: ModuleId;
  tab?: string;
}

export interface PageMeta {
  title: string;
  subtitle: string;
  icon: LucideIcon;
}

export const navGroups: Array<{ id: NavGroupId; label: string }> = [
  { id: "daily", label: "Daily" },
  { id: "work", label: "Work" },
  { id: "pet", label: "Pet" },
  { id: "money", label: "Money" }
];

export const petDailyTabs = ["宠物档案", "体重", "洗澡", "驱虫"];

export const workbenchNavItems: WorkbenchNavItem[] = [
  {
    id: "weight",
    group: "daily",
    label: "减肥",
    title: "减肥",
    subtitle: "记录每一次变化，慢慢靠近目标。",
    icon: Scale,
    module: "life",
    tab: "减肥"
  },
  {
    id: "fitness",
    group: "daily",
    label: "健身",
    title: "健身",
    subtitle: "按自己的节奏完成每一次打卡。",
    icon: Dumbbell,
    module: "life",
    tab: "健身"
  },
  {
    id: "anniversary",
    group: "daily",
    label: "纪念",
    title: "纪念",
    subtitle: "把重要的日子轻轻收进小宇宙。",
    icon: Sparkles,
    module: "life",
    tab: "纪念日"
  },
  {
    id: "outfit",
    group: "daily",
    label: "穿搭",
    title: "穿搭",
    subtitle: "看看天气，再决定今天怎么穿。",
    icon: Shirt,
    module: "life",
    tab: "穿搭"
  },
  {
    id: "cycle",
    group: "daily",
    label: "美柚",
    title: "美柚",
    subtitle: "经期和私密记录，都安心放在这里。",
    icon: Flower2,
    module: "life",
    tab: "经期"
  },
  {
    id: "schedule",
    group: "work",
    label: "排班",
    title: "排班",
    subtitle: "整理自己的工作节奏。",
    icon: CalendarDays,
    module: "work",
    tab: "排班"
  },
  {
    id: "income",
    group: "work",
    label: "收入",
    title: "收入",
    subtitle: "工时、时薪和月收入都记在这里。",
    icon: Wallet,
    module: "work",
    tab: "工时收入"
  },
  {
    id: "pet-daily",
    group: "pet",
    label: "日常",
    title: "日常",
    subtitle: "档案、体重、洗澡和驱虫都在这里。",
    icon: PawPrint,
    module: "pets",
    tab: "宠物档案"
  },
  {
    id: "pet-expense",
    group: "pet",
    label: "开销",
    title: "开销",
    subtitle: "把每一笔宠物花费记录清楚。",
    icon: Receipt,
    module: "pets",
    tab: "开销"
  },
  {
    id: "ledger",
    group: "money",
    label: "记账",
    title: "记账",
    subtitle: "一笔一笔记下日常收支。",
    icon: CreditCard,
    module: "finance",
    tab: "账本"
  },
  {
    id: "budget",
    group: "money",
    label: "预算",
    title: "预算",
    subtitle: "把这个月的钱温柔地分好。",
    icon: BarChart3,
    module: "finance",
    tab: "预算"
  },
  {
    id: "saving",
    group: "money",
    label: "存钱",
    title: "存钱",
    subtitle: "一点一点靠近自己的小心愿。",
    icon: PiggyBank,
    module: "finance",
    tab: "存钱"
  },
  {
    id: "news",
    group: "money",
    label: "资讯",
    title: "资讯",
    subtitle: "看看今天值得收藏的简报。",
    icon: Newspaper,
    module: "work",
    tab: "每日资讯"
  }
];

export const settingsNavItem: WorkbenchNavItem = {
  id: "settings",
  group: "money",
  label: "设置",
  title: "设置",
  subtitle: "主题、提醒、隐私和基础资料。",
  icon: Settings,
  module: "settings"
};

export const homePageMeta: PageMeta = {
  title: "我的工作台",
  subtitle: "记录属于自己的小宇宙",
  icon: Sparkles
};

const extraPageMeta: Record<string, PageMeta> = {
  "life:饮食": {
    title: "饮食",
    subtitle: "记录每一餐，温柔对待身体。",
    icon: Sparkles
  },
  "work:待办": {
    title: "待办",
    subtitle: "把今天要做的事慢慢排好。",
    icon: Sparkles
  },
  "finance:账户": {
    title: "账户",
    subtitle: "现金、银行卡和电子钱包。",
    icon: Wallet
  },
  "finance:AI记账": {
    title: "AI记账",
    subtitle: "用一句话记下收支。",
    icon: Sparkles
  }
};

export const isPetDailyTab = (tab?: string) => Boolean(tab && petDailyTabs.includes(tab));

export const matchNavItem = (moduleId: ModuleId, tab?: string) => {
  if (moduleId === "settings") {
    return settingsNavItem;
  }

  if (moduleId === "pets" && isPetDailyTab(tab)) {
    return workbenchNavItems.find((item) => item.id === "pet-daily");
  }

  return workbenchNavItems.find((item) => item.module === moduleId && item.tab === tab);
};

export const getPageMeta = (moduleId: ModuleId, tab?: string): PageMeta => {
  if (moduleId === "dashboard") {
    return homePageMeta;
  }

  const item = matchNavItem(moduleId, tab);
  if (item) {
    return item;
  }

  return extraPageMeta[`${moduleId}:${tab ?? ""}`] ?? {
    title: "个人工作台",
    subtitle: "温柔记录每一天",
    icon: Sparkles
  };
};
