import React from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  icon?: IconName;
  // Red primary button for actions such as signing out or cancelling
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

// Confirmation with a clear hierarchy: an outlined secondary button to back out and a
// filled primary button for the action. Being a Modal, it also shows above other modals.
const ConfirmDialog = ({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = "Cancelar",
  icon,
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) => {
  const theme = useTheme();
  const accent = destructive ? theme.colors.error : theme.colors.primary;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.container}>
        <Pressable
          style={styles.backdrop}
          onPress={loading ? undefined : onCancel}
          accessibilityRole="button"
          accessibilityLabel={cancelLabel}
        />
        <View style={styles.dialog} accessibilityViewIsModal>
          {icon && (
            <View
              style={[
                styles.iconCircle,
                { backgroundColor: destructive ? "rgba(179, 38, 30, 0.08)" : "rgba(46, 92, 69, 0.08)" },
              ]}
            >
              <MaterialCommunityIcons name={icon} size={28} color={accent} />
            </View>
          )}
          <Text variant="titleLarge" style={styles.title}>
            {title}
          </Text>
          <Text variant="bodyMedium" style={styles.message}>
            {message}
          </Text>
          <View style={styles.actions}>
            <Button
              mode="outlined"
              onPress={onCancel}
              disabled={loading}
              style={styles.button}
              contentStyle={styles.buttonContent}
            >
              {cancelLabel}
            </Button>
            <Button
              mode="contained"
              onPress={onConfirm}
              loading={loading}
              disabled={loading}
              buttonColor={accent}
              style={styles.button}
              contentStyle={styles.buttonContent}
            >
              {confirmLabel}
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  dialog: {
    width: "100%",
    maxWidth: 400,
    alignItems: "center",
    padding: 24,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontWeight: "bold",
    color: "#1C1B1F",
    textAlign: "center",
  },
  message: {
    color: "#6B6B6B",
    textAlign: "center",
    marginTop: 8,
  },
  actions: {
    flexDirection: "row",
    alignSelf: "stretch",
    gap: 12,
    marginTop: 24,
  },
  button: {
    flex: 1,
    borderRadius: 12,
  },
  buttonContent: {
    height: 48,
  },
});

export default ConfirmDialog;
