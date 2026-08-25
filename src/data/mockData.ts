import { addDays, monthKey, todayISO } from "@/utils/date";
import { WorkbenchData } from "@/types/models";

const today = todayISO();
const currentMonth = monthKey(today);

export const demoWorkbenchData: WorkbenchData = {
  weightGoal: {
    startWeight: 68,
    targetWeight: 58,
    unit: "kg"
  },
  weightRecords: [
    { id: "weight-1", recordDate: addDays(today, -4), weight: 66.8, note: "晚饭少油", createdAt: today },
    { id: "weight-2", recordDate: addDays(today, -3), weight: 66.4, note: "有氧 30 分钟", createdAt: today },
    { id: "weight-3", recordDate: addDays(today, -2), weight: 66.2, note: "保持饮水", createdAt: today },
    { id: "weight-4", recordDate: addDays(today, -1), weight: 65.9, note: "睡眠不错", createdAt: today },
    { id: "weight-5", recordDate: today, weight: 65.7, note: "继续慢慢来", createdAt: today }
  ],
  mealRecords: [
    { id: "meal-1", mealType: "早餐", foodName: "燕麦酸奶碗", quantity: "1 碗", calories: 320, mealDate: today, note: "加蓝莓" },
    { id: "meal-2", mealType: "午餐", foodName: "鸡胸肉蔬菜饭", quantity: "1 份", calories: 520, mealDate: today, note: "少酱" },
    { id: "meal-3", mealType: "加餐", foodName: "无糖拿铁", quantity: "1 杯", calories: 110, mealDate: today, note: "下午" }
  ],
  trainingRecords: [
    {
      id: "training-1",
      trainingDate: today,
      bodyPart: "腰腹",
      duration: 25,
      completed: false,
      note: "核心稳定训练",
      bilibiliUrl: "https://www.bilibili.com/video/BV1xx411c7mD"
    },
    {
      id: "training-2",
      trainingDate: addDays(today, -1),
      bodyPart: "肩背",
      duration: 35,
      completed: true,
      note: "拉伸做完整",
      bilibiliUrl: "https://www.bilibili.com/video/BV1GJ411x7h7"
    }
  ],
  periodRecords: [
    {
      id: "period-1",
      startDate: addDays(today, -24),
      endDate: addDays(today, -19),
      cycleLength: 29,
      symptoms: "轻微腹胀",
      mood: "平稳",
      note: "热敷有效"
    }
  ],
  sexRecords: [
    {
      id: "sex-1",
      recordDate: addDays(today, -8),
      note: "私密记录已受保护",
      tags: ["private"]
    }
  ],
  anniversaries: [
    {
      id: "anniversary-1",
      title: "和自己认真生活的第 100 天",
      date: addDays(today, 12),
      type: "倒数日",
      repeatType: "none",
      reminderEnabled: true,
      reminderDaysBefore: 3,
      note: "给自己买束花"
    },
    {
      id: "anniversary-2",
      title: "家人生日",
      date: addDays(today, 28),
      type: "倒数日",
      repeatType: "yearly",
      reminderEnabled: true,
      reminderDaysBefore: 7,
      note: "提前准备礼物"
    }
  ],
  outfitRecords: [
    {
      id: "outfit-1",
      date: today,
      city: "杭州",
      weather: "多云",
      temperature: 29,
      uvIndex: 6,
      outfitSuggestion: "浅色短袖 + 薄防晒衫 + 轻便运动鞋，包里放一把晴雨伞。",
      actualOutfit: "奶白 T 恤、浅粉半裙",
      note: "午后有点热"
    }
  ],
  pets: [
    {
      id: "pet-1",
      name: "奶盖",
      avatar: "star-cat",
      type: "猫",
      breed: "英短",
      gender: "妹妹",
      birthday: "2022-05-18",
      adoptionDate: "2022-08-20",
      neutered: true,
      note: "喜欢趴在电脑旁边"
    },
    {
      id: "pet-2",
      name: "布丁",
      avatar: "star-dog",
      type: "狗",
      breed: "比熊",
      gender: "弟弟",
      birthday: "2021-11-02",
      adoptionDate: "2022-01-16",
      neutered: true,
      note: "散步需要小零食鼓励"
    }
  ],
  petExpenses: [
    { id: "pet-expense-1", petId: "pet-1", amount: 186, category: "主粮", expenseDate: today, note: "猫粮 2kg" },
    { id: "pet-expense-2", petId: "pet-2", amount: 68, category: "洗护", expenseDate: addDays(today, -5), note: "修脚底毛" }
  ],
  petWeightRecords: [
    { id: "pet-weight-1", petId: "pet-1", weight: 4.3, recordDate: addDays(today, -7), note: "正常" },
    { id: "pet-weight-2", petId: "pet-2", weight: 6.8, recordDate: addDays(today, -3), note: "略重，控制零食" }
  ],
  petBathRecords: [
    {
      id: "pet-bath-1",
      petId: "pet-2",
      bathDate: addDays(today, -19),
      bathType: "到店洗护",
      amount: 88,
      nextReminderDate: addDays(today, 2),
      note: "这周末可安排"
    }
  ],
  petDewormRecords: [
    {
      id: "pet-deworm-1",
      petId: "pet-1",
      dewormType: "体外",
      medicineName: "大宠爱",
      dosage: "一支",
      amount: 72,
      dewormDate: addDays(today, -25),
      nextReminderDate: addDays(today, 5),
      note: "到期前提醒"
    }
  ],
  accounts: [
    { id: "account-1", name: "微信钱包", type: "digital", balance: 2400 },
    { id: "account-2", name: "工资卡", type: "card", balance: 12800 },
    { id: "account-3", name: "现金", type: "cash", balance: 600 }
  ],
  transactions: [
    {
      id: "txn-1",
      type: "expense",
      amount: 32,
      category: "餐饮",
      accountId: "account-1",
      budgetBucketId: "bucket-1",
      date: today,
      note: "午饭",
      sourceType: "manual",
      status: "confirmed"
    },
    {
      id: "txn-2",
      type: "income",
      amount: 15000,
      category: "工资",
      accountId: "account-2",
      date: addDays(today, -2),
      note: "本月工资",
      sourceType: "manual",
      status: "confirmed"
    },
    {
      id: "txn-3",
      type: "expense",
      amount: 180,
      category: "宠物",
      accountId: "account-1",
      budgetBucketId: "bucket-2",
      date: addDays(today, -1),
      note: "猫粮",
      sourceType: "ai",
      aiRawText: "给宠物买猫粮 180",
      status: "confirmed"
    }
  ],
  budgetPlans: [
    {
      id: "budget-plan-1",
      month: currentMonth,
      monthlyIncome: 15000,
      totalBudget: 15000,
      createdAt: today,
      updatedAt: today
    }
  ],
  budgetBuckets: [
    { id: "bucket-1", planId: "budget-plan-1", name: "日常生活", ratio: 40, plannedAmount: 6000, usedAmount: 1260, remainingAmount: 4740 },
    { id: "bucket-2", planId: "budget-plan-1", name: "成长与陪伴", ratio: 30, plannedAmount: 4500, usedAmount: 880, remainingAmount: 3620 },
    { id: "bucket-3", planId: "budget-plan-1", name: "长期储蓄", ratio: 20, plannedAmount: 3000, usedAmount: 1200, remainingAmount: 1800 },
    { id: "bucket-4", planId: "budget-plan-1", name: "快乐备用", ratio: 10, plannedAmount: 1500, usedAmount: 240, remainingAmount: 1260 }
  ],
  savingGoals: [
    {
      id: "saving-1",
      title: "旅行小金库",
      targetAmount: 12000,
      savedAmount: 4200,
      targetDate: "2026-12-31",
      coverImage: "star-wallet",
      note: "秋冬旅行基金",
      status: "active"
    },
    {
      id: "saving-2",
      title: "宠物健康备用金",
      targetAmount: 6000,
      savedAmount: 2100,
      targetDate: "2026-10-01",
      coverImage: "pet-care",
      note: "疫苗、体检、临时医疗",
      status: "active"
    }
  ],
  savingGoalTransactions: [
    { id: "saving-txn-1", goalId: "saving-1", type: "deposit", amount: 800, date: addDays(today, -6), sourceAccountId: "account-2", note: "工资后存入" }
  ],
  shifts: [
    {
      id: "shift-1",
      date: today,
      startTime: "09:00",
      endTime: "18:00",
      breakMinutes: 60,
      shiftType: "白班",
      hourlyRate: 38,
      overtimeMinutes: 0,
      allowance: 20,
      deduction: 0,
      note: "普通白班"
    },
    {
      id: "shift-2",
      date: addDays(today, 1),
      startTime: "21:00",
      endTime: "06:00",
      breakMinutes: 60,
      shiftType: "夜班",
      hourlyRate: 42,
      overtimeMinutes: 60,
      allowance: 35,
      deduction: 0,
      note: "跨天夜班"
    },
    {
      id: "shift-3",
      date: addDays(today, 2),
      startTime: "00:00",
      endTime: "00:00",
      breakMinutes: 0,
      shiftType: "休息",
      overtimeMinutes: 0,
      allowance: 0,
      deduction: 0,
      note: "休息日"
    }
  ],
  todos: [
    { id: "todo-1", title: "整理本周排班", description: "确认夜班补贴", date: today, dueTime: "20:00", priority: "高", category: "工作", completed: false, note: "" },
    { id: "todo-2", title: "给奶盖预约驱虫", description: "查看库存", date: addDays(today, 1), dueTime: "11:30", priority: "中", category: "宠物", completed: false, note: "" },
    { id: "todo-3", title: "晚饭后散步 30 分钟", description: "轻松完成即可", date: today, dueTime: "21:00", priority: "中", category: "健康", completed: false, note: "" }
  ],
  newsBriefs: [
    {
      id: "news-1",
      publishDate: today,
      title: "央行公开市场操作保持流动性合理充裕",
      summary: "今日财经简报保留来源与发布时间，摘要仅基于 mock 数据演示，后续接入白名单新闻源。",
      category: "经济",
      sourceName: "公开权威媒体白名单",
      sourceUrl: "https://www.pbc.gov.cn/",
      publishedAt: `${today} 09:30`,
      isRead: false,
      isSaved: false,
      importanceLevel: 4
    },
    {
      id: "news-2",
      publishDate: today,
      title: "多部门发布民生与消费相关政策提示",
      summary: "资讯模块会保留聚合、去重、稍后阅读与收藏结构；抓取失败时不会生成伪新闻。",
      category: "政治",
      sourceName: "政府公开信息源",
      sourceUrl: "https://www.gov.cn/",
      publishedAt: `${today} 10:20`,
      isRead: false,
      isSaved: true,
      importanceLevel: 3
    }
  ],
  reminderRules: [
    { id: "reminder-1", type: "period", title: "经期提醒", enabled: true, time: "21:00", daysBefore: 2 },
    { id: "reminder-2", type: "anniversary", title: "纪念日提醒", enabled: true, time: "09:00", daysBefore: 3 },
    { id: "reminder-3", type: "pet-bath", title: "宠物洗澡提醒", enabled: true, time: "10:00", daysBefore: 2 },
    { id: "reminder-4", type: "pet-deworm", title: "宠物驱虫提醒", enabled: true, time: "10:00", daysBefore: 3 },
    { id: "reminder-5", type: "todo", title: "待办截止提醒", enabled: true, time: "08:30", daysBefore: 0 },
    { id: "reminder-6", type: "budget", title: "预算超支提醒", enabled: true, time: "20:30", daysBefore: 0 },
    { id: "reminder-7", type: "news", title: "每日资讯推送", enabled: true, time: "08:00", daysBefore: 0 }
  ],
  settings: {
    themeMode: "cream-star",
    city: "杭州",
    weightUnit: "kg",
    defaultHourlyRate: 38,
    defaultNewsPushTime: "08:00",
    privateModeEnabled: true,
    biometricReserved: true,
    demoDataEnabled: true,
    demoDataNoticeSeen: false,
    budgetRatios: [40, 30, 20, 10],
    budgetBucketNames: ["日常生活", "成长与陪伴", "长期储蓄", "快乐备用"]
  },
  weather: {
    city: "杭州",
    weather: "多云",
    temperature: 29,
    feelsLike: 32,
    uvIndex: 6,
    rainChance: 35,
    windLevel: "2级",
    outfitSuggestion: "浅色短袖、薄防晒衫、舒适运动鞋，午后记得补防晒。",
    updatedAt: `${today} 08:10`,
    configured: true
  }
};

/** @deprecated Use demoWorkbenchData */
export const initialWorkbenchData = demoWorkbenchData;
