import { QueryClient } from "@tanstack/react-query";
import type { ApiClient } from "@starter/api-client";
import type { Announcement, User } from "@starter/contracts";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "./App.js";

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

const makeClient = ({
  currentUser = user,
  announcements = [] as Announcement[]
} = {}): ApiClient => {
  let currentAnnouncements = announcements;

  return {
    register: async () => ({ user: currentUser }),
    login: async () => ({ user: currentUser }),
    logout: async () => undefined,
    me: async () => ({ user: currentUser }),
    refresh: async () => ({
      accessToken: "access",
      refreshToken: "refresh",
      user: currentUser
    }),
    listAnnouncements: async () => ({ announcements: currentAnnouncements }),
    publishAnnouncement: async (input) => {
      const announcement = {
        id: "00000000-0000-4000-8000-000000000003",
        ...input,
        publishedAt: "2026-01-02T00:00:00.000Z",
        author: currentUser
      };
      currentAnnouncements = [...currentAnnouncements, announcement];
      return { announcement };
    }
  };
};

const renderApp = (client: ApiClient, path: string) => {
  window.history.replaceState({}, "", path);
  return render(
    <App
      client={client}
      queryClient={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    />
  );
};

describe("Signal desk", () => {
  beforeEach(() => window.history.replaceState({}, "", "/"));

  it("signs in and shows the announcements desk", async () => {
    const client = makeClient();
    renderApp(client, "/login");
    const input = screen.getByLabelText("Email");
    await userEvent.type(input, "user@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "password123");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(
      await screen.findByRole("heading", { name: "Signal desk" })
    ).toBeTruthy();
    expect(
      await screen.findByText("No signals yet. Check back when there is news.")
    ).toBeTruthy();
  });

  it("shows published notices and lets an admin add one", async () => {
    const announcements = [
      {
        id: "00000000-0000-4000-8000-000000000004",
        title: "Morning update",
        body: "The desk is open.",
        publishedAt: "2026-01-01T00:00:00.000Z",
        author: user
      }
    ];
    renderApp(makeClient({ currentUser: admin, announcements }), "/");
    expect(
      await screen.findByRole("heading", { name: "Morning update" })
    ).toBeTruthy();
    await userEvent.type(screen.getByLabelText("Title"), "Afternoon update");
    await userEvent.type(screen.getByLabelText("Message"), "A new notice.");
    fireEvent.submit(
      screen.getByRole("button", { name: "Publish notice" }).closest("form")!
    );
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "Afternoon update" })
      ).toBeTruthy()
    );
  });
});
