import { useEffect, type ReactNode } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQuery,
  useQueryClient
} from "@tanstack/react-query";
import { ApiError, type ApiClient } from "@starter/api-client";
import {
  LoginInputSchema,
  PublishAnnouncementInputSchema,
  RegisterInputSchema
} from "@starter/contracts";
import { useForm } from "react-hook-form";
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useNavigate
} from "react-router";

type Credentials = { email: string; password: string };
type PublishValues = { title: string; body: string };

const sessionKey = ["session"] as const;
const announcementsKey = ["announcements"] as const;

const errorMessage = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";

const Notice = ({
  children,
  tone = "error"
}: {
  children: ReactNode;
  tone?: "error" | "warning";
}) => (
  <p className={`notice ${tone}`} role="alert">
    {children}
  </p>
);

function LoginPage({ client }: { client: ApiClient }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const form = useForm<Credentials>({
    defaultValues: { email: "", password: "" }
  });
  const login = useMutation({
    mutationFn: client.login,
    onSuccess: (session) => {
      queryClient.setQueryData(sessionKey, { user: session.user });
      navigate("/");
    }
  });
  const submit = (values: Credentials) => {
    const parsed = LoginInputSchema.safeParse(values);
    if (!parsed.success)
      return form.setError("root", {
        message: "Enter a valid email and password of at least 8 characters."
      });
    login.mutate(parsed.data);
  };

  return (
    <main className="auth">
      <h1>Signal desk</h1>
      <p>Sign in to read the current notices.</p>
      <form className="form" onSubmit={form.handleSubmit(submit)} noValidate>
        <label className="field">
          Email
          <input
            autoComplete="email"
            type="email"
            {...form.register("email")}
          />
        </label>
        <label className="field">
          Password
          <input
            autoComplete="current-password"
            type="password"
            {...form.register("password")}
          />
        </label>
        {form.formState.errors.root && (
          <span className="field-error" role="alert">
            {form.formState.errors.root.message}
          </span>
        )}
        {login.error && <Notice>{errorMessage(login.error)}</Notice>}
        <button className="primary" disabled={login.isPending} type="submit">
          {login.isPending ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p>
        Need an account?{" "}
        <Link className="link" to="/register">
          Register
        </Link>
      </p>
    </main>
  );
}

function RegisterPage({ client }: { client: ApiClient }) {
  const navigate = useNavigate();
  const form = useForm<Credentials>({
    defaultValues: { email: "", password: "" }
  });
  const register = useMutation({
    mutationFn: client.register,
    onSuccess: () => navigate("/")
  });
  const submit = (values: Credentials) => {
    const parsed = RegisterInputSchema.safeParse(values);
    if (!parsed.success)
      return form.setError("root", {
        message: "Use a valid email and a password of at least 8 characters."
      });
    register.mutate(parsed.data);
  };

  return (
    <main className="auth">
      <h1>Make a desk pass</h1>
      <p>Registration signs you in with a browser session.</p>
      <form className="form" onSubmit={form.handleSubmit(submit)} noValidate>
        <label className="field">
          Email
          <input
            autoComplete="email"
            type="email"
            {...form.register("email")}
          />
        </label>
        <label className="field">
          Password
          <input
            autoComplete="new-password"
            type="password"
            {...form.register("password")}
          />
        </label>
        {form.formState.errors.root && (
          <span className="field-error" role="alert">
            {form.formState.errors.root.message}
          </span>
        )}
        {register.error && <Notice>{errorMessage(register.error)}</Notice>}
        <button className="primary" disabled={register.isPending} type="submit">
          {register.isPending ? "Creating…" : "Create account"}
        </button>
      </form>
      <p>
        Already registered?{" "}
        <Link className="link" to="/login">
          Sign in
        </Link>
      </p>
    </main>
  );
}

function PublishForm({ client }: { client: ApiClient }) {
  const queryClient = useQueryClient();
  const form = useForm<PublishValues>({
    defaultValues: { title: "", body: "" }
  });
  const publish = useMutation({
    mutationFn: client.publishAnnouncement,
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
    <section className="publish" aria-labelledby="publish-heading">
      <h2 id="publish-heading">Post a signal</h2>
      <form className="form" onSubmit={form.handleSubmit(submit)} noValidate>
        <label className="field">
          Title
          <input {...form.register("title")} />
        </label>
        <label className="field">
          Message
          <textarea {...form.register("body")} />
        </label>
        {form.formState.errors.root && (
          <span className="field-error" role="alert">
            {form.formState.errors.root.message}
          </span>
        )}
        {publish.error && <Notice>{errorMessage(publish.error)}</Notice>}
        <button className="primary" disabled={publish.isPending} type="submit">
          {publish.isPending ? "Posting…" : "Publish notice"}
        </button>
      </form>
    </section>
  );
}

function AnnouncementsPage({ client }: { client: ApiClient }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const session = useQuery({
    queryKey: sessionKey,
    queryFn: client.me,
    retry: false
  });
  const announcements = useQuery({
    queryKey: announcementsKey,
    queryFn: client.listAnnouncements,
    enabled: session.isSuccess,
    retry: false
  });
  const logout = useMutation({
    mutationFn: client.logout,
    onSettled: () => {
      queryClient.removeQueries({ queryKey: sessionKey });
      navigate("/login");
    }
  });

  if (session.isPending)
    return <p className="loading">Checking your desk pass…</p>;
  if (session.isError) {
    if (session.error instanceof ApiError && session.error.status === 401)
      return <Navigate replace to="/login" />;
    return (
      <main className="auth">
        <h1>Desk unavailable</h1>
        <Notice>{errorMessage(session.error)}</Notice>
      </main>
    );
  }

  const user = session.data.user;
  return (
    <div className="shell">
      <aside className="rail" aria-label="Signal rail" />
      <main className="content">
        <header className="masthead">
          <div>
            <h1>Signal desk</h1>
            <p>Small, current notices for people who need to know.</p>
          </div>
          <div className="account">
            <strong>{user.email}</strong>
            <span>{user.role}</span>
            <br />
            <button
              className="text-button"
              onClick={() => logout.mutate()}
              disabled={logout.isPending}
            >
              Sign out
            </button>
          </div>
        </header>
        {announcements.isPending && (
          <p className="notice">Loading the noticeboard…</p>
        )}
        {announcements.isError && (
          <Notice>{errorMessage(announcements.error)}</Notice>
        )}
        {announcements.data?.announcements.length === 0 && (
          <p className="notice" role="status">
            No signals yet. Check back when there is news.
          </p>
        )}
        {announcements.data && announcements.data.announcements.length > 0 && (
          <section className="board" aria-label="Announcements">
            {announcements.data.announcements.map((announcement) => (
              <article className="announcement" key={announcement.id}>
                <time dateTime={announcement.publishedAt}>
                  {new Date(announcement.publishedAt).toLocaleDateString()}
                </time>
                <div>
                  <h2>{announcement.title}</h2>
                  <p>{announcement.body}</p>
                  <footer>Posted by {announcement.author.email}</footer>
                </div>
              </article>
            ))}
          </section>
        )}
        {user.role === "admin" && <PublishForm client={client} />}
      </main>
    </div>
  );
}

function AppRoutes({ client }: { client: ApiClient }) {
  return (
    <Routes>
      <Route path="/" element={<AnnouncementsPage client={client} />} />
      <Route path="/login" element={<LoginPage client={client} />} />
      <Route path="/register" element={<RegisterPage client={client} />} />
      <Route
        path="*"
        element={
          <main className="auth">
            <h1>Lost signal</h1>
            <p>
              That page does not exist.{" "}
              <Link className="link" to="/">
                Return to the desk
              </Link>
              .
            </p>
          </main>
        }
      />
    </Routes>
  );
}

export function App({
  client,
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  })
}: {
  client: ApiClient;
  queryClient?: QueryClient;
}) {
  useEffect(() => () => queryClient.clear(), [queryClient]);
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppRoutes client={client} />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
