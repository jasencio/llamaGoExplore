import React, { useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { User } from "@/types/Users";
import BottomSheet from "@/components/BottomSheet";

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

// Ways to reach someone; the phone number and email are not shown on screen
const getContactOptions = (person: User) => {
  const phone = person.phone?.replace(/[^\d+]/g, "");
  const options: { icon: IconName; label: string; hint: string; url: string }[] = [];
  if (phone) {
    options.push({ icon: "phone-outline", label: "Llamar", hint: "Abre el teléfono", url: `tel:${phone}` });
    options.push({ icon: "whatsapp", label: "WhatsApp", hint: "Abre un chat", url: `https://wa.me/${phone.replace("+", "")}` });
  }
  if (person.email) {
    options.push({ icon: "email-outline", label: "Correo", hint: "Abre tu app de correo", url: `mailto:${person.email}` });
  }
  return options;
};

// One "Contactar" button that opens a sheet with calling, WhatsApp and email
const ContactButton = ({ person, mode = "outlined" }: { person: User; mode?: "outlined" | "contained" }) => {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const options = getContactOptions(person);

  if (!options.length) return null;

  const contact = (url: string) => {
    setOpen(false);
    Linking.openURL(url);
  };

  return (
    <>
      <Button mode={mode} icon="message-outline" compact onPress={() => setOpen(true)}>
        Contactar
      </Button>
      <BottomSheet visible={open} onDismiss={() => setOpen(false)}>
        <View style={styles.content}>
          <Text variant="titleLarge" style={styles.title}>
            Contactar a {person.name}
          </Text>
          {options.map((option) => (
            <Pressable
              key={option.label}
              onPress={() => contact(option.url)}
              accessibilityRole="button"
              accessibilityLabel={option.label}
              style={({ pressed }) => [styles.option, pressed && styles.pressed]}
            >
              <View style={styles.icon}>
                <MaterialCommunityIcons name={option.icon} size={22} color={theme.colors.primary} />
              </View>
              <View style={styles.flex}>
                <Text variant="titleSmall" style={styles.title}>
                  {option.label}
                </Text>
                <Text variant="bodySmall" style={styles.mutedText}>
                  {option.hint}
                </Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={22} color="#6B6B6B" />
            </Pressable>
          ))}
        </View>
      </BottomSheet>
    </>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 8,
  },
  title: {
    fontWeight: "bold",
    color: "#1C1B1F",
  },
  mutedText: {
    color: "#6B6B6B",
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  pressed: {
    opacity: 0.7,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(46, 92, 69, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
});

export default ContactButton;
