import { Redirect } from "expo-router";
import { Text, View } from "react-native";

import { AnnouncementDesk } from "../src/AnnouncementDesk";
import { useAuth } from "../src/auth";
import { styles } from "../src/theme";

export default function IndexRoute() {
  const { session, status } = useAuth();
  if (status === "loading")
    return (
      <View style={styles.auth}>
        <Text accessibilityLiveRegion="polite" style={styles.notice}>
          Checking your desk pass…
        </Text>
      </View>
    );
  if (!session) return <Redirect href="/login" />;
  return <AnnouncementDesk />;
}
