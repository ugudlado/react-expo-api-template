import { StyleSheet } from "react-native";

const colors = {
  paper: "#F3F7F5",
  ink: "#102A24",
  blue: "#315CF5",
  sun: "#FFD76A",
  muted: "#49625A",
  line: "#A9C1B7",
  danger: "#9D2E2E"
};

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  shell: { flex: 1, flexDirection: "row", backgroundColor: colors.paper },
  rail: { width: 12, backgroundColor: colors.blue },
  content: { flex: 1, padding: 24, gap: 18 },
  auth: {
    flex: 1,
    backgroundColor: colors.paper,
    padding: 24,
    justifyContent: "center",
    gap: 16
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 1.2,
    textTransform: "uppercase"
  },
  title: {
    color: colors.ink,
    fontSize: 34,
    fontWeight: "800",
    letterSpacing: -1
  },
  subtitle: { color: colors.muted, fontSize: 16, lineHeight: 23 },
  label: { color: colors.ink, fontSize: 15, fontWeight: "700", marginTop: 8 },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 4,
    color: colors.ink,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#FFFFFF"
  },
  textarea: { minHeight: 108, textAlignVertical: "top" },
  primary: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.blue,
    borderRadius: 4,
    paddingHorizontal: 16
  },
  primaryText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  secondary: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.ink,
    borderRadius: 4,
    paddingHorizontal: 12
  },
  secondaryText: { color: colors.ink, fontWeight: "700" },
  notice: {
    color: colors.ink,
    backgroundColor: colors.sun,
    padding: 12,
    lineHeight: 21
  },
  error: { color: colors.danger, fontWeight: "600" },
  masthead: {
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    paddingBottom: 18
  },
  account: { color: colors.muted, fontSize: 14 },
  announcement: {
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    paddingVertical: 18,
    gap: 7
  },
  announcementTitle: { color: colors.ink, fontSize: 22, fontWeight: "800" },
  date: { color: colors.muted, fontSize: 13 },
  body: { color: colors.ink, fontSize: 16, lineHeight: 24 },
  author: { color: colors.muted, fontSize: 13 },
  sectionTitle: {
    color: colors.ink,
    fontSize: 23,
    fontWeight: "800",
    marginTop: 8
  },
  link: {
    color: colors.blue,
    fontWeight: "800",
    minHeight: 44,
    textAlignVertical: "center"
  }
});
