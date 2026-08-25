import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Bath, HeartPulse, PawPrint, ShieldPlus } from "lucide-react-native";
import {
  Card,
  EmptyState,
  MiniBarChart,
  Pill,
  RecordSection,
  ScreenScroll,
  SectionTitle,
  SegmentedControl,
  StatCard
} from "@/components/ui";
import { petDailyTabs } from "@/navigation/workbenchNav";
import { useWorkbenchStore } from "@/store/useWorkbenchStore";
import { theme } from "@/theme";
import { Pet, PetBathRecord, PetDewormRecord, PetExpense, PetWeightRecord } from "@/types/models";
import { daysUntil, todayISO } from "@/utils/date";
import { money } from "@/utils/stats";

export const PetsScreen = () => {
  const state = useWorkbenchStore();
  const activeTab = state.activeTabs.pets ?? petDailyTabs[0];
  const setActiveTab = state.setActiveTab;
  const monthExpense = state.petExpenses.reduce((sum, item) => sum + item.amount, 0);
  const dueBaths = state.petBathRecords.filter((item) => daysUntil(item.nextReminderDate) <= 3).length;
  const dueDeworms = state.petDewormRecords.filter((item) => daysUntil(item.nextReminderDate) <= 5).length;
  const showDailyTabs = petDailyTabs.includes(activeTab);

  return (
    <ScreenScroll>
      {showDailyTabs ? (
        <SegmentedControl options={petDailyTabs} value={activeTab} onChange={(value) => setActiveTab("pets", value)} />
      ) : null}
      <View style={styles.statGrid}>
        <StatCard label="宠物数量" value={`${state.pets.length}`} hint="多宠物独立档案" tone="mint" />
        <StatCard label="本期养宠开销" value={money(monthExpense)} hint="按宠物/分类/月统计" tone="yellow" />
        <StatCard label="近期提醒" value={`${dueBaths + dueDeworms}`} hint="洗澡与驱虫" tone="pink" />
      </View>

      {activeTab === "宠物档案" ? <PetProfilesPanel /> : null}
      {activeTab === "开销" ? <PetExpensesPanel /> : null}
      {activeTab === "体重" ? <PetWeightPanel /> : null}
      {activeTab === "洗澡" ? <PetBathPanel /> : null}
      {activeTab === "驱虫" ? <PetDewormPanel /> : null}
    </ScreenScroll>
  );
};

const PetProfilesPanel = () => {
  const state = useWorkbenchStore();

  return (
    <>
      {!state.pets.length ? (
        <EmptyState title="还没有添加宠物" description="在下方添加宠物档案，所有宠物数据都在 Pet 模块内管理。" />
      ) : (
      <View style={styles.petGrid}>
        {state.pets.map((pet) => (
          <Card key={pet.id} tone="mint" style={styles.petCard}>
            <View style={styles.petHeader}>
              <View style={styles.avatar}>
                <PawPrint size={24} color={theme.color.roseText} />
              </View>
              <View style={styles.petInfo}>
                <Text style={styles.petName}>{pet.name}</Text>
                <Text style={styles.petSub}>{pet.type} · {pet.breed} · {pet.gender}</Text>
              </View>
            </View>
            <View style={styles.petTags}>
              <Pill tone="yellow">生日 {pet.birthday}</Pill>
              <Pill tone="pink">到家 {pet.adoptionDate}</Pill>
              <Pill tone="mint">{pet.neutered ? "已绝育" : "未绝育"}</Pill>
            </View>
            <Text style={styles.petNote}>{pet.note}</Text>
          </Card>
        ))}
      </View>
      )}
      <RecordSection<Pet>
        title="宠物档案"
        description="姓名、头像、类型、品种、生日、到家日与备注"
        collectionKey="pets"
        records={state.pets}
        fields={[
          { name: "name", label: "姓名" },
          { name: "avatar", label: "头像标识" },
          { name: "type", label: "类型" },
          { name: "breed", label: "品种" },
          { name: "gender", label: "性别" },
          { name: "birthday", label: "生日", type: "date" },
          { name: "adoptionDate", label: "到家日期", type: "date" },
          { name: "neutered", label: "已绝育", type: "boolean" },
          { name: "note", label: "备注", type: "multiline" }
        ]}
        getInitialValues={() => ({ name: "", avatar: "star-pet", type: "猫", breed: "", gender: "妹妹", birthday: todayISO(), adoptionDate: todayISO(), neutered: false, note: "" })}
        toFormValues={(record) => ({
          name: record.name,
          avatar: record.avatar ?? "",
          type: record.type,
          breed: record.breed,
          gender: record.gender,
          birthday: record.birthday,
          adoptionDate: record.adoptionDate,
          neutered: record.neutered,
          note: record.note ?? ""
        })}
        buildRecord={(values) => ({
          name: String(values.name),
          avatar: String(values.avatar ?? ""),
          type: String(values.type),
          breed: String(values.breed),
          gender: String(values.gender),
          birthday: String(values.birthday),
          adoptionDate: String(values.adoptionDate),
          neutered: Boolean(values.neutered),
          note: String(values.note ?? "")
        })}
        getTitle={(record) => record.name}
        getSubtitle={(record) => `${record.type} · ${record.breed} · ${record.gender}`}
        getMeta={(record) => record.note ?? ""}
      />
    </>
  );
};

const PetExpensesPanel = () => {
  const state = useWorkbenchStore();
  const petOptions = state.pets.map((pet) => pet.id);
  const petName = (id: string) => state.pets.find((pet) => pet.id === id)?.name ?? id;
  const categoryTotals = state.petExpenses.reduce<Record<string, number>>((acc, item) => {
    acc[item.category] = (acc[item.category] ?? 0) + item.amount;
    return acc;
  }, {});

  return (
    <>
      <Card tone="yellow">
        <SectionTitle title="分类开销" subtitle="开销统计先用轻量图表展示" />
        <MiniBarChart values={Object.values(categoryTotals)} labels={Object.keys(categoryTotals)} />
      </Card>
      <RecordSection<PetExpense>
        title="养宠开销"
        description="主粮、零食、用品、医疗、洗护、驱虫、疫苗等"
        collectionKey="petExpenses"
        records={state.petExpenses}
        fields={[
          { name: "petId", label: "宠物", type: "select", options: petOptions },
          { name: "amount", label: "金额", type: "number" },
          { name: "category", label: "分类", type: "select", options: ["主粮", "零食", "用品", "医疗", "洗护", "驱虫", "疫苗", "寄养", "其他"] },
          { name: "expenseDate", label: "日期", type: "date" },
          { name: "note", label: "备注", type: "multiline" },
          { name: "receiptImage", label: "图片凭证预留" }
        ]}
        getInitialValues={() => ({ petId: petOptions[0] ?? "", amount: "", category: "主粮", expenseDate: todayISO(), note: "", receiptImage: "" })}
        toFormValues={(record) => ({
          petId: record.petId,
          amount: String(record.amount),
          category: record.category,
          expenseDate: record.expenseDate,
          note: record.note ?? "",
          receiptImage: record.receiptImage ?? ""
        })}
        buildRecord={(values) => ({
          petId: String(values.petId),
          amount: Number(values.amount),
          category: String(values.category),
          expenseDate: String(values.expenseDate),
          note: String(values.note ?? ""),
          receiptImage: String(values.receiptImage ?? "")
        })}
        getTitle={(record) => `${petName(record.petId)} · ${money(record.amount)}`}
        getSubtitle={(record) => `${record.category} · ${record.expenseDate}`}
        getMeta={(record) => record.note ?? ""}
      />
    </>
  );
};

const PetWeightPanel = () => {
  const state = useWorkbenchStore();
  const petOptions = state.pets.map((pet) => pet.id);
  const petName = (id: string) => state.pets.find((pet) => pet.id === id)?.name ?? id;

  return (
    <>
      <Card tone="mint">
        <SectionTitle title="宠物体重趋势" subtitle="每只宠物数据互相隔离" />
        <MiniBarChart values={state.petWeightRecords.map((item) => item.weight)} labels={state.petWeightRecords.map((item) => petName(item.petId))} />
      </Card>
      <RecordSection<PetWeightRecord>
        title="宠物体重"
        description="记录最近体重、变化和健康范围扩展"
        collectionKey="petWeightRecords"
        records={state.petWeightRecords}
        fields={[
          { name: "petId", label: "宠物", type: "select", options: petOptions },
          { name: "weight", label: "体重/kg", type: "number" },
          { name: "recordDate", label: "日期", type: "date" },
          { name: "note", label: "备注", type: "multiline" }
        ]}
        getInitialValues={() => ({ petId: petOptions[0] ?? "", weight: "", recordDate: todayISO(), note: "" })}
        toFormValues={(record) => ({
          petId: record.petId,
          weight: String(record.weight),
          recordDate: record.recordDate,
          note: record.note ?? ""
        })}
        buildRecord={(values) => ({
          petId: String(values.petId),
          weight: Number(values.weight),
          recordDate: String(values.recordDate),
          note: String(values.note ?? "")
        })}
        getTitle={(record) => `${petName(record.petId)} · ${record.weight} kg`}
        getSubtitle={(record) => record.recordDate}
        getMeta={(record) => record.note ?? ""}
      />
    </>
  );
};

const PetBathPanel = () => {
  const state = useWorkbenchStore();
  const petOptions = state.pets.map((pet) => pet.id);
  const petName = (id: string) => state.pets.find((pet) => pet.id === id)?.name ?? id;

  return (
    <RecordSection<PetBathRecord>
      title="洗澡记录"
      description="洗澡日期、方式、费用、下次提醒和历史记录"
      collectionKey="petBathRecords"
      records={state.petBathRecords}
      fields={[
        { name: "petId", label: "宠物", type: "select", options: petOptions },
        { name: "bathDate", label: "洗澡日期", type: "date" },
        { name: "bathType", label: "方式" },
        { name: "amount", label: "费用", type: "number" },
        { name: "nextReminderDate", label: "下次提醒", type: "date" },
        { name: "note", label: "备注", type: "multiline" }
      ]}
      getInitialValues={() => ({ petId: petOptions[0] ?? "", bathDate: todayISO(), bathType: "到店洗护", amount: "", nextReminderDate: todayISO(), note: "" })}
      toFormValues={(record) => ({
        petId: record.petId,
        bathDate: record.bathDate,
        bathType: record.bathType,
        amount: String(record.amount),
        nextReminderDate: record.nextReminderDate,
        note: record.note ?? ""
      })}
      buildRecord={(values) => ({
        petId: String(values.petId),
        bathDate: String(values.bathDate),
        bathType: String(values.bathType),
        amount: Number(values.amount),
        nextReminderDate: String(values.nextReminderDate),
        note: String(values.note ?? "")
      })}
      getTitle={(record) => `${petName(record.petId)} · ${record.bathType}`}
      getSubtitle={(record) => `洗澡 ${record.bathDate} · 下次 ${record.nextReminderDate}`}
      getMeta={(record) => daysUntil(record.nextReminderDate) < 0 ? "已逾期" : `还有 ${daysUntil(record.nextReminderDate)} 天`}
      renderExtra={(record) => (
        <View style={styles.inlineIcon}>
          <Bath size={16} color={theme.color.roseText} />
          <Text style={styles.inlineIconText}>{money(record.amount)}</Text>
        </View>
      )}
    />
  );
};

const PetDewormPanel = () => {
  const state = useWorkbenchStore();
  const petOptions = state.pets.map((pet) => pet.id);
  const petName = (id: string) => state.pets.find((pet) => pet.id === id)?.name ?? id;

  return (
    <RecordSection<PetDewormRecord>
      title="驱虫记录"
      description="体内/体外驱虫、药品、剂量、费用和提醒"
      collectionKey="petDewormRecords"
      records={state.petDewormRecords}
      fields={[
        { name: "petId", label: "宠物", type: "select", options: petOptions },
        { name: "dewormType", label: "类型", type: "select", options: ["体内", "体外"] },
        { name: "medicineName", label: "药品名称" },
        { name: "dosage", label: "剂量" },
        { name: "amount", label: "费用", type: "number" },
        { name: "dewormDate", label: "驱虫日期", type: "date" },
        { name: "nextReminderDate", label: "下次提醒", type: "date" },
        { name: "note", label: "备注", type: "multiline" }
      ]}
      getInitialValues={() => ({ petId: petOptions[0] ?? "", dewormType: "体外", medicineName: "", dosage: "", amount: "", dewormDate: todayISO(), nextReminderDate: todayISO(), note: "" })}
      toFormValues={(record) => ({
        petId: record.petId,
        dewormType: record.dewormType,
        medicineName: record.medicineName,
        dosage: record.dosage,
        amount: String(record.amount),
        dewormDate: record.dewormDate,
        nextReminderDate: record.nextReminderDate,
        note: record.note ?? ""
      })}
      buildRecord={(values) => ({
        petId: String(values.petId),
        dewormType: values.dewormType,
        medicineName: String(values.medicineName),
        dosage: String(values.dosage),
        amount: Number(values.amount),
        dewormDate: String(values.dewormDate),
        nextReminderDate: String(values.nextReminderDate),
        note: String(values.note ?? "")
      })}
      getTitle={(record) => `${petName(record.petId)} · ${record.dewormType}驱虫`}
      getSubtitle={(record) => `${record.medicineName} · ${record.dewormDate}`}
      getMeta={(record) => daysUntil(record.nextReminderDate) <= 0 ? "到期提醒" : `还有 ${daysUntil(record.nextReminderDate)} 天`}
      renderExtra={(record) => (
        <View style={styles.inlineIcon}>
          <ShieldPlus size={16} color={theme.color.roseText} />
          <Text style={styles.inlineIconText}>{record.dosage}</Text>
        </View>
      )}
    />
  );
};

const styles = StyleSheet.create({
  statGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.lg
  },
  petGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.lg
  },
  petCard: {
    flex: 1,
    minWidth: 260
  },
  petHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: theme.spacing.md
  },
  avatar: {
    alignItems: "center",
    backgroundColor: theme.color.blush,
    borderRadius: 20,
    height: 50,
    justifyContent: "center",
    width: 50
  },
  petInfo: {
    flex: 1
  },
  petName: {
    color: theme.color.cocoa,
    fontSize: 20,
    fontWeight: "900"
  },
  petSub: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    marginTop: 3
  },
  petTags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: theme.spacing.md
  },
  petNote: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.body,
    lineHeight: 21,
    marginTop: theme.spacing.md
  },
  inlineIcon: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6
  },
  inlineIconText: {
    color: theme.color.roseText,
    fontSize: theme.text.small,
    fontWeight: "800"
  }
});
