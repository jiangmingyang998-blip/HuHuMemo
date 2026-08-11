import dayjs from "dayjs";
import { AIParsedTransaction, AILedgerParseResult, BudgetBucket, LedgerTransaction } from "@/types/models";
import { todayISO } from "@/utils/date";

const categoryRules: Array<{ category: string; keywords: string[]; bucketHint?: string }> = [
  { category: "餐饮", keywords: ["饭", "午餐", "午饭", "晚饭", "早餐", "奶茶", "咖啡", "吃", "餐"], bucketHint: "日常生活" },
  { category: "宠物", keywords: ["猫", "狗", "宠物", "猫粮", "狗粮", "驱虫", "洗澡"], bucketHint: "成长与陪伴" },
  { category: "交通", keywords: ["地铁", "打车", "公交", "油费", "停车"], bucketHint: "日常生活" },
  { category: "购物", keywords: ["买", "衣服", "鞋", "护肤", "日用品"], bucketHint: "快乐备用" },
  { category: "工资", keywords: ["工资", "薪水", "到账", "奖金", "收入"], bucketHint: "长期储蓄" },
  { category: "健身", keywords: ["健身", "瑜伽", "课程", "运动"], bucketHint: "成长与陪伴" }
];

const incomeKeywords = ["工资", "收入", "到账", "奖金", "报销", "红包"];

const splitSegments = (rawText: string) =>
  rawText
    .split(/[，,。；;\n]+/)
    .map((segment) => segment.trim())
    .filter(Boolean);

const parseAmount = (segment: string) => {
  const match = segment.match(/(\d+(?:\.\d+)?)\s*(元|块|rmb|RMB|¥)?/);
  return match ? Number(match[1]) : 0;
};

const parseDate = (segment: string) => {
  if (segment.includes("昨天")) return dayjs().subtract(1, "day").format("YYYY-MM-DD");
  if (segment.includes("前天")) return dayjs().subtract(2, "day").format("YYYY-MM-DD");
  if (segment.includes("明天")) return dayjs().add(1, "day").format("YYYY-MM-DD");
  const explicit = segment.match(/(\d{1,2})[月/-](\d{1,2})/);
  if (explicit) {
    return dayjs(`${dayjs().year()}-${explicit[1]}-${explicit[2]}`).format("YYYY-MM-DD");
  }
  return todayISO();
};

const inferCategory = (segment: string) => {
  const hit = categoryRules.find((rule) => rule.keywords.some((keyword) => segment.includes(keyword)));
  return hit ?? categoryRules[0];
};

const inferBudgetBucketId = (hint: string | undefined, buckets: BudgetBucket[]) => {
  if (!hint) return undefined;
  return buckets.find((bucket) => bucket.name === hint)?.id;
};

export const parseLedgerText = (rawText: string, accountId: string | undefined, buckets: BudgetBucket[]): AILedgerParseResult => {
  const segments = splitSegments(rawText);
  const parsedTransactions: AIParsedTransaction[] = segments.map((segment, index) => {
    const amount = parseAmount(segment);
    const categoryRule = inferCategory(segment);
    const type = incomeKeywords.some((keyword) => segment.includes(keyword)) ? "income" : "expense";
    const missingFields = [
      !amount ? "amount" : "",
      !categoryRule.category ? "category" : "",
      !accountId ? "accountId" : ""
    ].filter(Boolean);

    return {
      id: `ai-${Date.now()}-${index}`,
      type,
      amount,
      category: categoryRule.category,
      accountId,
      budgetBucketId: type === "expense" ? inferBudgetBucketId(categoryRule.bucketHint, buckets) : undefined,
      date: parseDate(segment),
      note: segment.replace(/\d+(?:\.\d+)?\s*(元|块|rmb|RMB|¥)?/g, "").trim() || categoryRule.category,
      confidence: missingFields.length ? 0.58 : 0.86,
      missingFields
    };
  });

  const allMissingFields = [...new Set(parsedTransactions.flatMap((item) => item.missingFields))];
  return {
    rawText,
    parsedTransactions,
    confidence: parsedTransactions.length
      ? Math.round((parsedTransactions.reduce((sum, item) => sum + item.confidence, 0) / parsedTransactions.length) * 100) / 100
      : 0,
    missingFields: allMissingFields,
    confirmationStatus: parsedTransactions.length ? "needs-confirmation" : "idle"
  };
};

export const parsedToTransaction = (item: AIParsedTransaction): Omit<LedgerTransaction, "id" | "createdAt" | "updatedAt"> => ({
  type: item.type,
  amount: item.amount,
  category: item.category,
  accountId: item.accountId ?? "account-1",
  budgetBucketId: item.budgetBucketId,
  date: item.date,
  note: item.note,
  sourceType: "ai",
  aiRawText: item.note,
  status: "confirmed"
});
