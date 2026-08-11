import React, { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { Database, Palette, ShieldCheck, Sparkles } from "lucide-react-native";
import {
  Card,
  Pill,
  ScreenScroll,
  SectionTitle,
  SegmentedControl,
  SoftButton,
  SwitchRow
} from "@/components/ui";
import { createBackupPayload, downloadBackup, selectBackupFile } from "@/services/backup";
import { sqliteSchemaDraft } from "@/services/storage";
import { pickWorkbenchData, useWorkbenchStore } from "@/store/useWorkbenchStore";
import { theme } from "@/theme";
import { todayISO } from "@/utils/date";

const tabs = ["主题", "提醒", "隐私", "基础资料"];

export const SettingsScreen = () => {
  const state = useWorkbenchStore();
  const activeTab = state.activeTabs.settings ?? tabs[0];
  const setActiveTab = state.setActiveTab;

  return (
    <ScreenScroll>
      <SegmentedControl options={tabs} value={activeTab} onChange={(value) => setActiveTab("settings", value)} />
      {activeTab === "主题" ? <ThemePanel /> : null}
      {activeTab === "提醒" ? <ReminderPanel /> : null}
      {activeTab === "隐私" ? <PrivacyPanel /> : null}
      {activeTab === "基础资料" ? <ProfilePanel /> : null}
    </ScreenScroll>
  );
};

const ThemePanel = () => (
  <>
    <Card tone="yellow">
      <SectionTitle title="主题与外观" subtitle="奶黄 / 奶白 / 浅粉是当前唯一正式主题，未来可扩展切换" />
      <View style={styles.themeGrid}>
        <ThemeSwatch color={theme.color.cream} label="奶黄色" />
        <ThemeSwatch color={theme.color.white} label="奶白色" />
        <ThemeSwatch color={theme.color.blush} label="浅粉色" />
      </View>
    </Card>
    <Card tone="pink">
      <SectionTitle title="星星人视觉系统" subtitle="图标、边框、标签、空状态和提示组件统一使用星星点缀" />
      <View style={styles.starRow}>
        <Sparkles size={34} color={theme.color.blushDeep} />
        <Palette size={34} color={theme.color.butter} />
        <Sparkles size={34} color={theme.color.mint} />
      </View>
    </Card>
  </>
);

const ThemeSwatch = ({ color, label }: { color: string; label: string }) => (
  <View style={styles.swatchCard}>
    <View style={[styles.swatch, { backgroundColor: color }]} />
    <Text style={styles.swatchLabel}>{label}</Text>
  </View>
);

const ReminderPanel = () => {
  const state = useWorkbenchStore();

  return (
    <Card tone="yellow">
      <SectionTitle title="通知与提醒" subtitle="统一提醒抽象覆盖经期、纪念日、宠物、待办、预算和新闻" />
      {state.reminderRules.map((rule) => (
        <SwitchRow
          key={rule.id}
          label={rule.title}
          description={`${rule.time} · 提前 ${rule.daysBefore} 天 · ${rule.type}`}
          value={rule.enabled}
          onValueChange={() => state.toggleReminderRule(rule.id)}
        />
      ))}
    </Card>
  );
};

const PrivacyPanel = () => {
  const state = useWorkbenchStore();
  const [backupStatus, setBackupStatus] = useState("");

  const exportBackup = () => {
    downloadBackup(createBackupPayload(pickWorkbenchData(state)));
    setBackupStatus("已生成本地 JSON 备份文件。");
  };

  const importBackup = async () => {
    try {
      const backup = await selectBackupFile();
      state.replaceData(backup.data);
      setBackupStatus(`已恢复 ${backup.exportedAt.slice(0, 10)} 的备份。`);
    } catch (error) {
      setBackupStatus(error instanceof Error ? error.message : "导入失败，请检查备份文件。");
    }
  };

  return (
    <>
      <Card tone="private">
        <SectionTitle title="数据与隐私" subtitle="私密模块保护已接入，生物识别和本地加密留好接口边界" />
        <SwitchRow
          label="启用私密模块保护"
          description="经期与 sex 记录默认需要解锁后展示"
          value={state.settings.privateModeEnabled}
          onValueChange={(value) => state.updateSettings({ privateModeEnabled: value })}
        />
        <SwitchRow
          label="生物识别预留"
          description="后续可接入 Face ID / Touch ID / Android Biometric"
          value={state.settings.biometricReserved}
          onValueChange={(value) => state.updateSettings({ biometricReserved: value })}
        />
      </Card>
      <Card>
        <SectionTitle title="本地存储方案" subtitle="Web 端优先使用 IndexedDB / Dexie，保留 SQLite 迁移草案" />
        <View style={styles.codeBox}>
          <Database size={18} color={theme.color.roseText} />
          <Text style={styles.codeText}>{sqliteSchemaDraft.trim()}</Text>
        </View>
      </Card>
      <Card tone="mint">
        <SectionTitle title="备份与恢复" subtitle="不需要账号，不接云数据库，所有数据继续留在设备本地" />
        <View style={styles.pillRow}>
          <Pill tone="mint">本地优先</Pill>
          <Pill tone="yellow">JSON 导出</Pill>
          <Pill tone="pink">文件导入</Pill>
          <Pill tone="sky">私密表隔离</Pill>
        </View>
        <View style={styles.actionRow}>
          <SoftButton label="导出数据备份" onPress={exportBackup} />
          <SoftButton label="导入数据恢复" onPress={importBackup} variant="secondary" />
          <SoftButton
            label="清除演示数据"
            onPress={() => {
              state.clearDemoData();
              setBackupStatus("已清空演示记录。现在可以从各模块新增自己的真实数据。");
            }}
            variant="danger"
          />
          <SoftButton
            label="恢复演示数据"
            onPress={() => {
              state.restoreDemoData();
              setBackupStatus("已恢复演示数据。");
            }}
            variant="ghost"
          />
        </View>
        {backupStatus ? <Text style={styles.statusText}>{backupStatus}</Text> : null}
      </Card>
    </>
  );
};

const ProfilePanel = () => {
  const state = useWorkbenchStore();
  const [city, setCity] = useState(state.settings.city);
  const [hourlyRate, setHourlyRate] = useState(String(state.settings.defaultHourlyRate));
  const [newsTime, setNewsTime] = useState(state.settings.defaultNewsPushTime);
  const [startWeight, setStartWeight] = useState(String(state.weightGoal.startWeight));
  const [targetWeight, setTargetWeight] = useState(String(state.weightGoal.targetWeight));
  const [weightUnit, setWeightUnit] = useState(state.weightGoal.unit);
  const [ratios, setRatios] = useState(state.settings.budgetRatios.join("/"));
  const [names, setNames] = useState(state.settings.budgetBucketNames.join("/"));
  const [weather, setWeather] = useState(state.weather.weather);
  const [temperature, setTemperature] = useState(String(state.weather.temperature));
  const [feelsLike, setFeelsLike] = useState(String(state.weather.feelsLike));
  const [uvIndex, setUvIndex] = useState(String(state.weather.uvIndex));
  const [rainChance, setRainChance] = useState(String(state.weather.rainChance));
  const [windLevel, setWindLevel] = useState(state.weather.windLevel);
  const [outfitSuggestion, setOutfitSuggestion] = useState(state.weather.outfitSuggestion);
  const [saveStatus, setSaveStatus] = useState("");

  const save = () => {
    const nextRatios = ratios.split("/").map((item) => Number(item.trim())) as [number, number, number, number];
    const nextNames = names.split("/").map((item) => item.trim()) as [string, string, string, string];
    const sum = nextRatios.reduce((acc, item) => acc + item, 0);
    state.updateSettings({
      city,
      defaultHourlyRate: Number(hourlyRate),
      defaultNewsPushTime: newsTime,
      weightUnit: weightUnit === "jin" ? "jin" : "kg",
      budgetRatios: sum === 100 && nextRatios.length === 4 ? nextRatios : state.settings.budgetRatios,
      budgetBucketNames: nextNames.length === 4 ? nextNames : state.settings.budgetBucketNames
    });
    state.updateWeightGoal({
      startWeight: Number(startWeight),
      targetWeight: Number(targetWeight),
      unit: weightUnit === "jin" ? "jin" : "kg"
    });
    state.updateWeather({
      city,
      weather,
      temperature: Number(temperature),
      feelsLike: Number(feelsLike),
      uvIndex: Number(uvIndex),
      rainChance: Number(rainChance),
      windLevel,
      outfitSuggestion,
      updatedAt: `${todayISO()} 手动更新`
    });
    setSaveStatus("已保存，首页和穿搭页会使用这份本地资料。");
  };

  return (
    <Card tone="yellow">
      <SectionTitle title="基础资料" subtitle="城市、体重单位、默认时薪、预算规则和新闻偏好" />
      <View style={styles.formGrid}>
        <SettingsInput label="城市 / 天气位置" value={city} onChange={setCity} />
        <SettingsInput label="天气" value={weather} onChange={setWeather} />
        <SettingsInput label="温度" value={temperature} onChange={setTemperature} keyboardType="numeric" />
        <SettingsInput label="体感温度" value={feelsLike} onChange={setFeelsLike} keyboardType="numeric" />
        <SettingsInput label="紫外线指数" value={uvIndex} onChange={setUvIndex} keyboardType="numeric" />
        <SettingsInput label="降雨概率" value={rainChance} onChange={setRainChance} keyboardType="numeric" />
        <SettingsInput label="风力" value={windLevel} onChange={setWindLevel} />
        <SettingsInput label="起始体重" value={startWeight} onChange={setStartWeight} keyboardType="numeric" />
        <SettingsInput label="目标体重" value={targetWeight} onChange={setTargetWeight} keyboardType="numeric" />
        <SettingsInput label="体重单位 kg / jin" value={weightUnit} onChange={(value) => setWeightUnit(value === "jin" ? "jin" : "kg")} />
        <SettingsInput label="默认时薪" value={hourlyRate} onChange={setHourlyRate} keyboardType="numeric" />
        <SettingsInput label="每日资讯推送时间" value={newsTime} onChange={setNewsTime} />
        <SettingsInput label="预算比例" value={ratios} onChange={setRatios} />
        <SettingsInput label="预算账户名称" value={names} onChange={setNames} />
        <SettingsInput label="今日穿搭建议" value={outfitSuggestion} onChange={setOutfitSuggestion} multiline />
      </View>
      <View style={styles.pillRow}>
        <Pill tone="pink">比例总和必须为 100</Pill>
        <Pill tone="mint">体重单位：{state.settings.weightUnit}</Pill>
      </View>
      <SoftButton label="保存基础资料" icon={<ShieldCheck size={16} color={theme.color.cocoa} />} onPress={save} />
      {saveStatus ? <Text style={styles.statusText}>{saveStatus}</Text> : null}
    </Card>
  );
};

const SettingsInput = ({
  label,
  value,
  onChange,
  keyboardType = "default",
  multiline = false
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  keyboardType?: "default" | "numeric";
  multiline?: boolean;
}) => (
  <View style={styles.inputWrap}>
    <Text style={styles.inputLabel}>{label}</Text>
    <TextInput
      value={value}
      onChangeText={onChange}
      keyboardType={keyboardType}
      multiline={multiline}
      style={[styles.input, multiline && styles.multilineInput]}
    />
  </View>
);

const styles = StyleSheet.create({
  themeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.lg
  },
  swatchCard: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.72)",
    borderColor: theme.color.line,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    gap: 10,
    padding: theme.spacing.lg,
    width: 150
  },
  swatch: {
    borderColor: theme.color.line,
    borderRadius: 999,
    borderWidth: 1,
    height: 54,
    width: 54
  },
  swatchLabel: {
    color: theme.color.cocoa,
    fontWeight: "900"
  },
  starRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: theme.spacing.lg
  },
  codeBox: {
    backgroundColor: "#FFF9EF",
    borderColor: theme.color.line,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    flexDirection: "row",
    gap: theme.spacing.md,
    padding: theme.spacing.md
  },
  codeText: {
    color: theme.color.cocoaSoft,
    flex: 1,
    fontFamily: "monospace",
    fontSize: theme.text.small,
    lineHeight: 18
  },
  pillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginVertical: theme.spacing.md
  },
  actionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm
  },
  statusText: {
    color: theme.color.roseText,
    fontSize: theme.text.small,
    fontWeight: "800",
    marginTop: theme.spacing.md
  },
  formGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.md
  },
  inputWrap: {
    flexGrow: 1,
    flexBasis: 240,
    gap: 6
  },
  inputLabel: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    fontWeight: "800"
  },
  input: {
    backgroundColor: theme.color.white,
    borderColor: theme.color.line,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    color: theme.color.cocoa,
    fontSize: theme.text.body,
    minHeight: 42,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  multilineInput: {
    minHeight: 88,
    textAlignVertical: "top"
  }
});
