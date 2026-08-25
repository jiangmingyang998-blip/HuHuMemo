import React, { ReactNode, useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  StyleProp,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  ViewStyle
} from "react-native";
import { Check, Pencil, Plus, Sparkles, Star, Trash2, X } from "lucide-react-native";
import { theme, softShadow } from "@/theme";
import { CollectionKey } from "@/types/models";
import { useWorkbenchStore } from "@/store/useWorkbenchStore";

export const ScreenScroll = ({ children }: { children: ReactNode }) => (
  <View style={styles.screen}>{children}</View>
);

export const Card = ({
  children,
  style,
  tone = "plain",
  onPress,
  accessibilityLabel
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: "plain" | "pink" | "yellow" | "mint" | "sky" | "private";
  onPress?: () => void;
  accessibilityLabel?: string;
}) => {
  const content = (
    <>
      <View pointerEvents="none" style={styles.cardStar}>
        <Star size={13} color={theme.color.blushDeep} fill={theme.color.blush} />
      </View>
      {children}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        hitSlop={4}
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          styles[`card_${tone}`],
          styles.clickableCard,
          pressed && styles.pressed,
          style
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View style={[styles.card, styles[`card_${tone}`], style]}>
      {content}
    </View>
  );
};

export const SectionTitle = ({
  title,
  subtitle,
  right
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) => (
  <View style={styles.sectionHeader}>
    <View style={styles.sectionTitleWrap}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
    </View>
    {right}
  </View>
);

export const Pill = ({ children, tone = "yellow" }: { children: ReactNode; tone?: "yellow" | "pink" | "mint" | "sky" | "plain" }) => (
  <View style={[styles.pill, styles[`pill_${tone}`]]}>
    <Sparkles size={12} color={theme.color.roseText} />
    <Text style={styles.pillText}>{children}</Text>
  </View>
);

export const SoftButton = ({
  label,
  icon,
  onPress,
  variant = "primary",
  disabled = false
}: {
  label: string;
  icon?: ReactNode;
  onPress: () => void;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  disabled?: boolean;
}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityState={{ disabled }}
    hitSlop={4}
    onPress={onPress}
    disabled={disabled}
    style={({ pressed }) => [
      styles.button,
      styles[`button_${variant}`],
      pressed && styles.pressed,
      disabled && styles.disabled
    ]}
  >
    {icon}
    <Text style={[styles.buttonText, variant === "ghost" && styles.buttonTextGhost, variant === "danger" && styles.buttonTextDanger]}>
      {label}
    </Text>
  </Pressable>
);

export const IconCircle = ({ children, tone = "yellow" }: { children: ReactNode; tone?: "yellow" | "pink" | "mint" | "sky" | "plain" }) => (
  <View style={[styles.iconCircle, styles[`icon_${tone}`]]}>{children}</View>
);

export const StatCard = ({
  label,
  value,
  hint,
  tone = "yellow",
  onPress
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "yellow" | "pink" | "mint" | "sky";
  onPress?: () => void;
}) => (
  <Card style={styles.statCard} tone={tone} onPress={onPress} accessibilityLabel={onPress ? `${label}，点按查看详情` : undefined}>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={styles.statValue}>{value}</Text>
    {hint ? <Text style={styles.statHint}>{hint}</Text> : null}
  </Card>
);

export const ProgressBar = ({ value, tone = "pink" }: { value: number; tone?: "pink" | "yellow" | "mint" | "sky" }) => (
  <View style={styles.progressTrack}>
    <View style={[styles.progressFill, styles[`progress_${tone}`], { width: `${Math.max(4, Math.min(100, value))}%` }]} />
  </View>
);

export const SegmentedControl = ({
  options,
  value,
  onChange
}: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) => (
  <View style={styles.segmented}>
    {options.map((option) => {
      const active = option === value;
      return (
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: active }}
          key={option}
          hitSlop={3}
          onPress={() => onChange(option)}
          style={[styles.segmentItem, active && styles.segmentItemActive]}
        >
          <Text style={[styles.segmentText, active && styles.segmentTextActive]} numberOfLines={1}>
            {option}
          </Text>
        </Pressable>
      );
    })}
  </View>
);

export const MiniBarChart = ({ values, labels, compact = false }: { values: number[]; labels?: string[]; compact?: boolean }) => {
  const max = Math.max(1, ...values);
  return (
    <View style={[styles.chartWrap, compact && styles.chartWrapCompact]}>
      {values.map((value, index) => (
        <View key={`${value}-${index}`} style={styles.chartItem}>
          <View style={[styles.chartColumnTrack, compact && styles.chartColumnTrackCompact]}>
            <View style={[styles.chartColumn, { height: `${Math.max(8, (value / max) * 100)}%` }]} />
          </View>
          {labels?.[index] ? <Text style={styles.chartLabel}>{labels[index]}</Text> : null}
        </View>
      ))}
    </View>
  );
};

export const EmptyState = ({ title, description }: { title: string; description?: string }) => (
  <Card tone="yellow" style={styles.empty}>
    <Sparkles size={26} color={theme.color.blushDeep} />
    <Text style={styles.emptyTitle}>{title}</Text>
    {description ? <Text style={styles.emptyDescription}>{description}</Text> : null}
  </Card>
);

type FormValues = Record<string, string | boolean>;

export type { FormValues };

export const ModuleFormModal = ({
  visible,
  title,
  subtitle,
  fields,
  values,
  onChange,
  onClose,
  onSubmit,
  submitLabel = "保存",
  error,
  saving = false
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  fields: FieldConfig[];
  values: FormValues;
  onChange: (values: FormValues) => void;
  onClose: () => void;
  onSubmit: () => void;
  submitLabel?: string;
  error?: string;
  saving?: boolean;
}) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View style={styles.modalOverlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="关闭" style={styles.modalBackdrop} onPress={onClose} />
      <View style={styles.modalCard}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>{title}</Text>
          {subtitle ? <Text style={styles.modalSubtitle}>{subtitle}</Text> : null}
        </View>
        {error ? <Text style={styles.modalError}>{error}</Text> : null}
        <View style={styles.fieldGrid}>
          {fields.map((field) => (
            <FormField
              key={field.name}
              field={field}
              value={values[field.name] ?? ""}
              onChange={(value) => onChange({ ...values, [field.name]: value })}
            />
          ))}
        </View>
        <View style={styles.formActions}>
          <SoftButton label="取消" onPress={onClose} variant="ghost" disabled={saving} />
          <SoftButton
            label={saving ? "保存中…" : submitLabel}
            icon={saving ? undefined : <Check size={15} color={theme.color.cocoa} />}
            onPress={onSubmit}
            disabled={saving}
          />
        </View>
      </View>
    </View>
  </Modal>
);

export const ConfirmModal = ({
  visible,
  title,
  message,
  confirmLabel = "确定",
  onClose,
  onConfirm,
  saving = false
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onClose: () => void;
  onConfirm: () => void;
  saving?: boolean;
}) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View style={styles.modalOverlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="关闭" style={styles.modalBackdrop} onPress={onClose} />
      <View style={styles.modalCard}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>{title}</Text>
          <Text style={styles.modalSubtitle}>{message}</Text>
        </View>
        <View style={styles.formActions}>
          <SoftButton label="取消" onPress={onClose} variant="ghost" disabled={saving} />
          <SoftButton label={saving ? "处理中…" : confirmLabel} onPress={onConfirm} variant="danger" disabled={saving} />
        </View>
      </View>
    </View>
  </Modal>
);

export const SwitchRow = ({
  label,
  description,
  value,
  onValueChange
}: {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) => (
  <View style={styles.switchRow}>
    <View style={styles.switchTextWrap}>
      <Text style={styles.switchLabel}>{label}</Text>
      {description ? <Text style={styles.switchDescription}>{description}</Text> : null}
    </View>
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ false: theme.color.line, true: theme.color.blush }}
      thumbColor={value ? theme.color.blushDeep : theme.color.white}
    />
  </View>
);

export interface FieldConfig {
  name: string;
  label: string;
  placeholder?: string;
  type?: "text" | "number" | "date" | "boolean" | "select" | "multiline";
  options?: string[];
}

interface RecordSectionProps<T extends { id: string }> {
  title: string;
  description?: string;
  collectionKey: CollectionKey;
  records: T[];
  fields: FieldConfig[];
  getInitialValues: () => FormValues;
  toFormValues: (record: T) => FormValues;
  buildRecord: (values: FormValues, editing?: T) => Record<string, unknown>;
  getTitle: (record: T) => string;
  getSubtitle?: (record: T) => string;
  getMeta?: (record: T) => string;
  renderExtra?: (record: T) => ReactNode;
  emptyText?: string;
}

export const RecordSection = <T extends { id: string }>({
  title,
  description,
  collectionKey,
  records,
  fields,
  getInitialValues,
  toFormValues,
  buildRecord,
  getTitle,
  getSubtitle,
  getMeta,
  renderExtra,
  emptyText
}: RecordSectionProps<T>) => {
  const addRecord = useWorkbenchStore((state) => state.addRecord);
  const updateRecord = useWorkbenchStore((state) => state.updateRecord);
  const deleteRecord = useWorkbenchStore((state) => state.deleteRecord);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<T | undefined>();
  const [values, setValues] = useState<FormValues>(getInitialValues());

  const submitLabel = editing ? "保存" : "新增";
  const formTitle = editing ? `编辑${title}` : `新增${title}`;

  const resetForm = () => {
    setValues(getInitialValues());
    setEditing(undefined);
    setFormOpen(false);
  };

  const submit = () => {
    const payload = buildRecord(values, editing);
    if (editing) {
      updateRecord(collectionKey, editing.id, payload);
    } else {
      addRecord(collectionKey, payload);
    }
    resetForm();
  };

  const sortedRecords = useMemo(() => records, [records]);

  return (
    <Card style={styles.recordSection}>
      <SectionTitle
        title={title}
        subtitle={description}
        right={
          <SoftButton
            label={formOpen ? "收起" : "新增"}
            icon={formOpen ? <X size={15} color={theme.color.cocoa} /> : <Plus size={15} color={theme.color.cocoa} />}
            onPress={() => {
              if (formOpen) {
                resetForm();
              } else {
                setFormOpen(true);
              }
            }}
            variant="secondary"
          />
        }
      />

      {formOpen ? (
        <View style={styles.formBox}>
          <Text style={styles.formTitle}>{formTitle}</Text>
          <View style={styles.fieldGrid}>
            {fields.map((field) => (
              <FormField
                key={field.name}
                field={field}
                value={values[field.name] ?? ""}
                onChange={(value) => setValues((prev) => ({ ...prev, [field.name]: value }))}
              />
            ))}
          </View>
          <View style={styles.formActions}>
            <SoftButton label="取消" onPress={resetForm} variant="ghost" />
            <SoftButton label={submitLabel} icon={<Check size={15} color={theme.color.cocoa} />} onPress={submit} />
          </View>
        </View>
      ) : null}

      <View style={styles.recordList}>
        {sortedRecords.length ? (
          sortedRecords.map((record) => (
            <View key={record.id} style={styles.recordItem}>
              <View style={styles.recordMain}>
                <Text style={styles.recordTitle}>{getTitle(record)}</Text>
                {getSubtitle ? <Text style={styles.recordSubtitle}>{getSubtitle(record)}</Text> : null}
                {getMeta ? <Text style={styles.recordMeta}>{getMeta(record)}</Text> : null}
                {renderExtra ? <View style={styles.recordExtra}>{renderExtra(record)}</View> : null}
              </View>
              <View style={styles.recordActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`编辑${getTitle(record)}`}
                  hitSlop={6}
                  onPress={() => {
                    setEditing(record);
                    setValues(toFormValues(record));
                    setFormOpen(true);
                  }}
                  style={styles.iconButton}
                >
                  <Pencil size={15} color={theme.color.roseText} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`删除${getTitle(record)}`}
                  hitSlop={6}
                  onPress={() => deleteRecord(collectionKey, record.id)}
                  style={styles.iconButton}
                >
                  <Trash2 size={15} color={theme.color.danger} />
                </Pressable>
              </View>
            </View>
          ))
        ) : (
          <EmptyState title={emptyText ?? "还没有记录"} description="点一下新增，让小星星先帮你占个位置。" />
        )}
      </View>
    </Card>
  );
};

const FormField = ({
  field,
  value,
  onChange
}: {
  field: FieldConfig;
  value: string | boolean;
  onChange: (value: string | boolean) => void;
}) => {
  if (field.type === "boolean") {
    return (
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: Boolean(value) }} hitSlop={4} style={styles.booleanField} onPress={() => onChange(!value)}>
        <View style={[styles.checkBox, value ? styles.checkBoxOn : undefined]}>
          {value ? <Check size={13} color={theme.color.cocoa} /> : null}
        </View>
        <Text style={styles.inputLabel}>{field.label}</Text>
      </Pressable>
    );
  }

  if (field.type === "select" && field.options) {
    return (
      <View style={styles.inputWrap}>
        <Text style={styles.inputLabel}>{field.label}</Text>
        <View style={styles.optionWrap}>
          {field.options.map((option) => (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected: value === option }}
              hitSlop={3}
              onPress={() => onChange(option)}
              style={[styles.optionButton, value === option && styles.optionButtonActive]}
            >
              <Text style={[styles.optionText, value === option && styles.optionTextActive]}>{option}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.inputWrap}>
      <Text style={styles.inputLabel}>{field.label}</Text>
      <TextInput
        value={String(value ?? "")}
        onChangeText={onChange}
        placeholder={field.placeholder}
        placeholderTextColor={theme.color.cocoaSoft}
        keyboardType={field.type === "number" ? "numeric" : "default"}
        multiline={field.type === "multiline"}
        style={[styles.input, field.type === "multiline" && styles.multilineInput]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    gap: theme.spacing.lg
  },
  card: {
    position: "relative",
    overflow: "hidden",
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.color.line,
    backgroundColor: theme.color.white,
    padding: theme.spacing.lg,
    ...softShadow
  },
  card_plain: {},
  card_pink: {
    backgroundColor: "#FFF3F8"
  },
  card_yellow: {
    backgroundColor: "#FFF8E6"
  },
  card_mint: {
    backgroundColor: "#F2FFF9"
  },
  card_sky: {
    backgroundColor: "#F4FAFF"
  },
  card_private: {
    backgroundColor: "#FFF6FA",
    borderColor: theme.color.blushDeep
  },
  cardStar: {
    position: "absolute",
    right: 12,
    top: 10,
    opacity: 0.34
  },
  clickableCard: {
    cursor: "pointer" as never
  },
  sectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: theme.spacing.md,
    marginBottom: theme.spacing.md
  },
  sectionTitleWrap: {
    flex: 1,
    minWidth: 160
  },
  sectionTitle: {
    color: theme.color.cocoa,
    fontSize: theme.text.title,
    fontWeight: "800"
  },
  sectionSubtitle: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    marginTop: 3
  },
  pill: {
    alignItems: "center",
    alignSelf: "flex-start",
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    flexDirection: "row",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  pill_yellow: {
    backgroundColor: theme.color.cream,
    borderColor: theme.color.creamDeep
  },
  pill_pink: {
    backgroundColor: "#FFF1F7",
    borderColor: theme.color.blush
  },
  pill_mint: {
    backgroundColor: "#EEFFF7",
    borderColor: theme.color.mint
  },
  pill_sky: {
    backgroundColor: "#F0F8FF",
    borderColor: theme.color.sky
  },
  pill_plain: {
    backgroundColor: theme.color.white,
    borderColor: theme.color.line
  },
  pillText: {
    color: theme.color.roseText,
    fontSize: theme.text.small,
    fontWeight: "700"
  },
  button: {
    alignItems: "center",
    borderRadius: theme.radius.md,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 13,
    paddingVertical: 8
  },
  button_primary: {
    backgroundColor: theme.color.butter
  },
  button_secondary: {
    backgroundColor: theme.color.cream,
    borderColor: theme.color.creamDeep,
    borderWidth: 1
  },
  button_ghost: {
    backgroundColor: "transparent"
  },
  button_danger: {
    backgroundColor: "#FFE8E8"
  },
  buttonText: {
    color: theme.color.cocoa,
    flexShrink: 1,
    fontSize: theme.text.body,
    fontWeight: "800",
    textAlign: "center"
  },
  buttonTextGhost: {
    color: theme.color.cocoaSoft
  },
  buttonTextDanger: {
    color: theme.color.danger
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.99 }]
  },
  disabled: {
    opacity: 0.5
  },
  iconCircle: {
    alignItems: "center",
    borderRadius: 999,
    height: 40,
    justifyContent: "center",
    width: 40
  },
  icon_yellow: {
    backgroundColor: theme.color.cream
  },
  icon_pink: {
    backgroundColor: "#FFEAF2"
  },
  icon_mint: {
    backgroundColor: "#E9FFF5"
  },
  icon_sky: {
    backgroundColor: "#ECF7FF"
  },
  icon_plain: {
    backgroundColor: theme.color.white
  },
  statCard: {
    flex: 1,
    minWidth: 160
  },
  statLabel: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    fontWeight: "700"
  },
  statValue: {
    color: theme.color.cocoa,
    fontSize: 24,
    fontWeight: "900",
    marginTop: 8
  },
  statHint: {
    color: theme.color.roseText,
    fontSize: theme.text.small,
    marginTop: 6
  },
  progressTrack: {
    backgroundColor: "#F3E4D3",
    borderRadius: 999,
    height: 10,
    overflow: "hidden",
    width: "100%"
  },
  progressFill: {
    borderRadius: 999,
    height: "100%"
  },
  progress_pink: {
    backgroundColor: theme.color.blushDeep
  },
  progress_yellow: {
    backgroundColor: theme.color.butter
  },
  progress_mint: {
    backgroundColor: theme.color.success
  },
  progress_sky: {
    backgroundColor: theme.color.sky
  },
  segmented: {
    backgroundColor: theme.color.cream,
    borderColor: theme.color.creamDeep,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    padding: 6
  },
  segmentItem: {
    borderRadius: theme.radius.md,
    minHeight: 42,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  segmentItemActive: {
    backgroundColor: theme.color.white,
    ...softShadow
  },
  segmentText: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    fontWeight: "700"
  },
  segmentTextActive: {
    color: theme.color.roseText
  },
  chartWrap: {
    alignItems: "flex-end",
    flexDirection: "row",
    gap: 8,
    height: 140,
    width: "100%"
  },
  chartWrapCompact: {
    height: 96
  },
  chartItem: {
    alignItems: "center",
    flex: 1,
    gap: 6
  },
  chartColumnTrack: {
    alignItems: "center",
    backgroundColor: theme.color.cream,
    borderRadius: theme.radius.md,
    height: 110,
    justifyContent: "flex-end",
    overflow: "hidden",
    width: "100%"
  },
  chartColumnTrackCompact: {
    height: 72
  },
  chartColumn: {
    backgroundColor: theme.color.blushDeep,
    borderRadius: theme.radius.md,
    width: "100%"
  },
  chartLabel: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.tiny
  },
  empty: {
    alignItems: "center",
    gap: 8,
    padding: theme.spacing.lg
  },
  emptyTitle: {
    color: theme.color.cocoa,
    fontSize: theme.text.body,
    fontWeight: "800"
  },
  emptyDescription: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    textAlign: "center"
  },
  switchRow: {
    alignItems: "center",
    borderBottomColor: theme.color.line,
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: theme.spacing.md,
    justifyContent: "space-between",
    paddingVertical: theme.spacing.md
  },
  switchTextWrap: {
    flex: 1
  },
  switchLabel: {
    color: theme.color.cocoa,
    fontSize: theme.text.body,
    fontWeight: "800"
  },
  switchDescription: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    marginTop: 3
  },
  recordSection: {
    gap: theme.spacing.sm
  },
  formBox: {
    backgroundColor: "#FFF9EF",
    borderColor: theme.color.line,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    gap: theme.spacing.md,
    marginBottom: theme.spacing.md,
    padding: theme.spacing.md
  },
  formTitle: {
    color: theme.color.roseText,
    fontSize: theme.text.body,
    fontWeight: "900"
  },
  fieldGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm
  },
  inputWrap: {
    flexGrow: 1,
    flexBasis: 180,
    gap: 6
  },
  inputLabel: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    fontWeight: "700"
  },
  input: {
    backgroundColor: theme.color.white,
    borderColor: theme.color.line,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    color: theme.color.cocoa,
    fontSize: 16,
    minHeight: 40,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  multilineInput: {
    minHeight: 82,
    textAlignVertical: "top"
  },
  optionWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6
  },
  optionButton: {
    backgroundColor: theme.color.white,
    borderColor: theme.color.line,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    minHeight: 40,
    paddingHorizontal: 10,
    paddingVertical: 8
  },
  optionButtonActive: {
    backgroundColor: theme.color.blush,
    borderColor: theme.color.blushDeep
  },
  optionText: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    fontWeight: "700"
  },
  optionTextActive: {
    color: theme.color.roseText
  },
  booleanField: {
    alignItems: "center",
    flexDirection: "row",
    flexGrow: 1,
    flexBasis: 180,
    gap: 8,
    minHeight: 44
  },
  checkBox: {
    alignItems: "center",
    backgroundColor: theme.color.white,
    borderColor: theme.color.line,
    borderRadius: 8,
    borderWidth: 1,
    height: 24,
    justifyContent: "center",
    width: 24
  },
  checkBoxOn: {
    backgroundColor: theme.color.butter,
    borderColor: theme.color.butter
  },
  formActions: {
    flexDirection: "row",
    gap: theme.spacing.sm,
    justifyContent: "flex-end"
  },
  recordList: {
    gap: theme.spacing.sm
  },
  recordItem: {
    backgroundColor: "rgba(255, 255, 255, 0.72)",
    borderColor: theme.color.line,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
    padding: theme.spacing.md
  },
  recordMain: {
    flex: 1,
    gap: 4
  },
  recordTitle: {
    color: theme.color.cocoa,
    fontSize: theme.text.body,
    fontWeight: "900"
  },
  recordSubtitle: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small
  },
  recordMeta: {
    color: theme.color.roseText,
    fontSize: theme.text.small,
    fontWeight: "700"
  },
  recordExtra: {
    marginTop: 4
  },
  recordActions: {
    flexDirection: "row",
    gap: 6
  },
  iconButton: {
    alignItems: "center",
    backgroundColor: theme.color.cream,
    borderRadius: theme.radius.sm,
    height: 44,
    justifyContent: "center",
    width: 44
  },
  modalOverlay: {
    alignItems: "center",
    backgroundColor: "rgba(70, 45, 35, 0.38)",
    flex: 1,
    justifyContent: "center",
    padding: 16
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject
  },
  modalCard: {
    backgroundColor: theme.color.white,
    borderColor: theme.color.line,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    gap: theme.spacing.md,
    maxHeight: "88%",
    maxWidth: 520,
    padding: theme.spacing.lg,
    width: "100%",
    ...softShadow
  },
  modalHeader: {
    gap: 4
  },
  modalTitle: {
    color: theme.color.cocoa,
    fontSize: theme.text.title,
    fontWeight: "900"
  },
  modalSubtitle: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    lineHeight: 20
  },
  modalError: {
    color: theme.color.danger,
    fontSize: theme.text.small,
    fontWeight: "700",
    lineHeight: 20
  }
});
