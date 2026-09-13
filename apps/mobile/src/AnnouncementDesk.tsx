import { ApiError } from "@starter/api-client";
import { PublishAnnouncementInputSchema } from "@starter/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";

import { useAuth } from "./auth";
import { styles } from "./theme";

const announcementsKey = ["announcements"] as const;
type PublishValues = { title: string; body: string };

const message = (error: unknown) => {
  if (error instanceof TypeError)
    return "You're offline or the desk can't be reached.";
  if (error instanceof ApiError && error.status === 401)
    return "Your desk pass has expired. Please sign in again.";
  return error instanceof Error
    ? error.message
    : "The desk could not load notices.";
};

function PublishForm() {
  const { api, request } = useAuth();
  const queryClient = useQueryClient();
  const form = useForm<PublishValues>({
    defaultValues: { title: "", body: "" }
  });
  const publish = useMutation({
    mutationFn: (values: PublishValues) =>
      request(() => api.publishAnnouncement(values)),
    onSuccess: () => {
      form.reset();
      void queryClient.invalidateQueries({ queryKey: announcementsKey });
    }
  });
  const submit = (values: PublishValues) => {
    const parsed = PublishAnnouncementInputSchema.safeParse(values);
    if (!parsed.success)
      return form.setError("root", {
        message: "A title and announcement body are required."
      });
    publish.mutate(parsed.data);
  };

  return (
    <View accessibilityLabel="Publish announcement" style={{ gap: 8 }}>
      <Text style={styles.sectionTitle}>Post a signal</Text>
      <Text style={styles.label}>Title</Text>
      <Controller
        control={form.control}
        name="title"
        render={({ field: { onChange, value } }) => (
          <TextInput
            accessibilityLabel="Title"
            style={styles.input}
            value={value}
            onChangeText={onChange}
          />
        )}
      />
      <Text style={styles.label}>Message</Text>
      <Controller
        control={form.control}
        name="body"
        render={({ field: { onChange, value } }) => (
          <TextInput
            accessibilityLabel="Message"
            multiline
            style={[styles.input, styles.textarea]}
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
      {publish.error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {message(publish.error)}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Publish notice"
        disabled={publish.isPending}
        onPress={form.handleSubmit(submit)}
        style={styles.primary}
      >
        <Text style={styles.primaryText}>
          {publish.isPending ? "Posting…" : "Publish notice"}
        </Text>
      </Pressable>
    </View>
  );
}

export function AnnouncementDesk() {
  const { api, request, logout, session } = useAuth();
  const announcements = useQuery({
    queryKey: announcementsKey,
    queryFn: () => request(api.listAnnouncements),
    enabled: Boolean(session),
    retry: false
  });
  const signOut = useMutation({ mutationFn: logout });

  if (!session)
    return (
      <View style={styles.auth}>
        <Text accessibilityLiveRegion="polite" style={styles.notice}>
          Checking your desk pass…
        </Text>
      </View>
    );

  const { user } = session;

  return (
    <View style={styles.shell}>
      <View accessibilityLabel="Signal rail" style={styles.rail} />
      <ScrollView contentContainerStyle={styles.content} style={styles.screen}>
        <View style={styles.masthead}>
          <Text style={styles.eyebrow}>Current notices</Text>
          <Text style={styles.title}>Signal desk</Text>
          <Text style={styles.subtitle}>
            Small, current notices for people who need to know.
          </Text>
          <Text style={styles.account}>
            {user.email} · {user.role}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sign out"
            disabled={signOut.isPending}
            onPress={() => signOut.mutate()}
            style={styles.secondary}
          >
            <Text style={styles.secondaryText}>
              {signOut.isPending ? "Signing out…" : "Sign out"}
            </Text>
          </Pressable>
        </View>
        {announcements.isPending && (
          <Text accessibilityLiveRegion="polite" style={styles.notice}>
            Loading the noticeboard…
          </Text>
        )}
        {announcements.isError && (
          <Text accessibilityRole="alert" style={styles.error}>
            {message(announcements.error)}
          </Text>
        )}
        {announcements.data?.announcements.length === 0 && (
          <Text accessibilityLiveRegion="polite" style={styles.notice}>
            No signals yet. Check back when there is news.
          </Text>
        )}
        {announcements.data?.announcements.map((announcement) => (
          <View key={announcement.id} style={styles.announcement}>
            <Text style={styles.date}>
              {new Date(announcement.publishedAt).toLocaleDateString()}
            </Text>
            <Text style={styles.announcementTitle}>{announcement.title}</Text>
            <Text style={styles.body}>{announcement.body}</Text>
            <Text style={styles.author}>
              Posted by {announcement.author.email}
            </Text>
          </View>
        ))}
        {user.role === "admin" && <PublishForm />}
      </ScrollView>
    </View>
  );
}
