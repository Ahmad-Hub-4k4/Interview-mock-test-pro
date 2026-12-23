// A tiny in-memory stand-in for the Supabase client. It supports only what the action tests need.
type Row = Record<string, unknown>;
type Result = { data: unknown; error: { code: string } | null; count: number };

export function fakeSupabase(tables: Record<string, Row[]>) {
  const failing = new Set<string>(); // for example "insert interview_questions"
  const files = new Set<string>(); // paths of the stored files

  function from(table: string) {
    const rows = (tables[table] ??= []);
    const filters: ((row: Row) => boolean)[] = [];
    let action = "select";
    let payload: Row[] = [];
    let one = false;

    function run(): Result {
      if (failing.has(`${action} ${table}`)) return { data: null, error: { code: "TEST" }, count: 0 };
      let found = rows.filter((row) => filters.every((f) => f(row)));
      if (action === "insert") {
        found = payload.map((p) => ({ id: crypto.randomUUID(), created_at: new Date().toISOString(), answer: null, score: null, ...p }));
        rows.push(...found);
      }
      if (action === "update") found.forEach((row) => Object.assign(row, payload[0]));
      if (action === "delete") tables[table] = rows.filter((row) => !found.includes(row));
      return { data: one ? (found[0] ?? null) : found, error: null, count: found.length };
    }

    const set = (name: string, values: Row | Row[] = []) => {
      action = name;
      payload = [values].flat();
      return query;
    };
    const filter = (test: (row: Row) => boolean) => {
      filters.push(test);
      return query;
    };
    const single = () => {
      one = true;
      return query;
    };
    const query = {
      select: () => query,
      insert: (values: Row | Row[]) => set("insert", values),
      update: (values: Row) => set("update", values),
      delete: () => set("delete"),
      eq: (key: string, value: unknown) => filter((row) => row[key] === value),
      is: (key: string, value: unknown) => filter((row) => row[key] === value),
      gte: (key: string, value: string) => filter((row) => String(row[key]) >= value),
      single,
      maybeSingle: single,
      then: (resolve: (result: Result) => unknown) => Promise.resolve(run()).then(resolve),
    };
    return query;
  }

  const storage = {
    from: () => ({
      upload: async (path: string) => {
        if (failing.has("upload")) return { error: { message: "TEST" } };
        files.add(path);
        return { error: null };
      },
      remove: async (paths: string[]) => {
        paths.forEach((path) => files.delete(path));
        return { error: null };
      },
    }),
  };

  return { client: { from, storage }, tables, files, failing };
}
