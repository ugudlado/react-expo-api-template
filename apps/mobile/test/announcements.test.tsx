import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor
} from "@testing-library/react-native";

import type { User } from "@starter/contracts";

import { AnnouncementDesk } from "../src/AnnouncementDesk";
import {
  AuthProvider,
  type AuthApi,
  type AuthSession,
  type AuthStorage
} from "../src/auth";

const user: User = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "user@example.com",
  role: "user",
  createdAt: "2026-01-01T00:00:00.000Z"
};
const admin: User = {
  ...user,
  id: "00000000-0000-4000-8000-000000000002",
  email: "admin@example.com",
  role: "admin"
};

const storage = (session: AuthSession): AuthStorage => ({
  read: async () => session,
  replace: async () => undefined,
  clear: async () => undefined
});
let queryClient: QueryClient | undefined;
const api = (
  currentUser: User,
  announcements: {
    id: string;
    title: string;
    body: string;
    publishedAt: string;
    author: User;
  }[]
): AuthApi => ({
  login: async () => ({
    accessToken: "access",
    refreshToken: "refresh",
    user: currentUser
  }),
  register: (async () => ({
    accessToken: "access",
    refreshToken: "refresh",
    user: currentUser
  })) as AuthApi["register"],
  logout: async () => undefined,
  me: async () => ({ user: currentUser }),
  refresh: async () => ({
    accessToken: "access",
    refreshToken: "refresh",
    user: currentUser
  }),
  listAnnouncements: async () => ({ announcements: [...announcements] }),
  publishAnnouncement: async (input) => {
    announcements.push({
      id: "00000000-0000-4000-8000-000000000003",
      ...input,
      publishedAt: "2026-01-02T00:00:00.000Z",
      author: currentUser
    });
    return { announcement: announcements[announcements.length - 1]! };
  }
});

const renderDesk = (client: AuthApi, session: AuthSession) => {
  queryClient = new QueryClient({
    defaultOptions: {
      mutations: { gcTime: 0 },
      queries: { gcTime: 0, retry: false }
    }
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider api={client} storage={storage(session)}>
        <AnnouncementDesk />
      </AuthProvider>
    </QueryClientProvider>
  );
};

afterEach(() => queryClient?.clear());

describe("announcements", () => {
  it("shows an empty desk", async () => {
    await renderDesk(api(user, []), {
      accessToken: "access",
      refreshToken: "refresh",
      user
    });
    await waitFor(() =>
      expect(
        screen.getByText("No signals yet. Check back when there is news.")
      ).toBeOnTheScreen()
    );
    expect(screen.queryByLabelText("Publish announcement")).toBeNull();
  });

  it("shows announcements and lets only admins publish", async () => {
    const announcements = [
      {
        id: "00000000-0000-4000-8000-000000000004",
        title: "Morning update",
        body: "The desk is open.",
        publishedAt: "2026-01-01T00:00:00.000Z",
        author: admin
      }
    ];
    await renderDesk(api(admin, announcements), {
      accessToken: "access",
      refreshToken: "refresh",
      user: admin
    });
    await waitFor(() =>
      expect(screen.getByText("Morning update")).toBeOnTheScreen()
    );
    expect(screen.getByLabelText("Publish announcement")).toBeOnTheScreen();
    await fireEvent.changeText(
      screen.getByLabelText("Title"),
      "Evening update"
    );
    await fireEvent.changeText(
      screen.getByLabelText("Message"),
      "The desk is closing."
    );
    await waitFor(() =>
      expect(screen.getByLabelText("Title")).toHaveProp(
        "value",
        "Evening update"
      )
    );
    await fireEvent.press(
      screen.getByRole("button", { name: "Publish notice" })
    );
    await waitFor(() =>
      expect(screen.getByText("Evening update")).toBeOnTheScreen()
    );
  });
});
