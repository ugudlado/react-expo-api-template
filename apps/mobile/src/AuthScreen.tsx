import { LoginInputSchema, RegisterInputSchema } from "@starter/contracts";
import { Link, useRouter } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { Pressable, Text, TextInput, View } from "react-native";

import { useAuth } from "./auth";
import { styles } from "./theme";

type Credentials = { email: string; password: string };

export function AuthScreen({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { login, register } = useAuth();
  const form = useForm<Credentials>({
    defaultValues: { email: "", password: "" }
  });
  const submit = async (values: Credentials) => {
    const parsed = (
      mode === "login" ? LoginInputSchema : RegisterInputSchema
    ).safeParse(values);
    if (!parsed.success) {
      form.setError("root", {
        message: "Enter a valid email and a password of at least 8 characters."
      });
      return;
    }
    try {
      await (mode === "login" ? login(parsed.data) : register(parsed.data));
      router.replace("/");
    } catch (error) {
      form.setError("root", {
        message:
          error instanceof Error
            ? error.message
            : "The desk could not complete that request."
      });
    }
  };
  const creating = mode === "register";

  return (
    <View style={styles.auth}>
      <Text style={styles.eyebrow}>Signal desk</Text>
      <Text style={styles.title}>
        {creating ? "Make a desk pass" : "Sign in"}
      </Text>
      <Text style={styles.subtitle}>
        {creating
          ? "Create an account, then continue to the current notices."
          : "Read the notices that matter today."}
      </Text>
      <Text style={styles.label}>Email</Text>
      <Controller
        control={form.control}
        name="email"
        render={({ field: { onChange, value } }) => (
          <TextInput
            accessibilityLabel="Email"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            style={styles.input}
            value={value}
            onChangeText={onChange}
          />
        )}
      />
      <Text style={styles.label}>Password</Text>
      <Controller
        control={form.control}
        name="password"
        render={({ field: { onChange, value } }) => (
          <TextInput
            accessibilityLabel="Password"
            autoComplete={creating ? "new-password" : "current-password"}
            secureTextEntry
            style={styles.input}
            value={value}
            onChangeText={onChange}
          />
        )}
      />
      {form.formState.errors.root && (
        <Text accessibilityRole="alert" style={styles.error}>
          {form.formState.errors.root.message}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={creating ? "Create account" : "Sign in"}
        disabled={form.formState.isSubmitting}
        onPress={form.handleSubmit(submit)}
        style={styles.primary}
      >
        <Text style={styles.primaryText}>
          {form.formState.isSubmitting
            ? "Working…"
            : creating
              ? "Create account"
              : "Sign in"}
        </Text>
      </Pressable>
      <Link
        accessibilityRole="link"
        href={creating ? "/login" : "/register"}
        style={styles.link}
      >
        {creating ? "Already registered? Sign in" : "Need an account? Register"}
      </Link>
    </View>
  );
}
