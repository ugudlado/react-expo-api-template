export const canResetDatabase = (databaseUrl: string) => {
  const url = new URL(databaseUrl);
  const database = url.pathname.slice(1);
  return (
    ["localhost", "127.0.0.1"].includes(url.hostname) &&
    (database === "starter" || database.endsWith("_test"))
  );
};
