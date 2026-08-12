import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "@/theme";

interface State {
  error?: Error;
}

export class AppErrorBoundary extends React.Component<React.PropsWithChildren, State> {
  state: State = {};

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[personal-workbench] react-error", {
      message: error.message,
      stack: error.stack,
      componentStack: info.componentStack
    });
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <View style={styles.root}>
        <Text style={styles.title}>加载没有完成</Text>
        <Text style={styles.body}>
          应用启动时遇到错误。可以先修复缓存再重新进入，这不会删除你的本地数据。
        </Text>
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" style={styles.button} onPress={() => window.location.reload()}>
            <Text style={styles.buttonText}>刷新重试</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={styles.button}
            onPress={() => {
              window.location.href = `/reset.html?from=react-error&ts=${Date.now()}`;
            }}
          >
            <Text style={styles.buttonText}>修复缓存</Text>
          </Pressable>
        </View>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  root: {
    alignItems: "center",
    backgroundColor: theme.color.cream,
    flex: 1,
    justifyContent: "center",
    padding: 24
  },
  title: {
    color: theme.color.cocoa,
    fontSize: 24,
    fontWeight: "900",
    marginBottom: 12,
    textAlign: "center"
  },
  body: {
    color: theme.color.cocoaSoft,
    fontSize: 15,
    lineHeight: 24,
    maxWidth: 360,
    textAlign: "center"
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    justifyContent: "center",
    marginTop: 18
  },
  button: {
    alignItems: "center",
    backgroundColor: theme.color.blushDeep,
    borderColor: "#E994B7",
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 16
  },
  buttonText: {
    color: theme.color.cocoa,
    fontSize: 15,
    fontWeight: "800"
  }
});
