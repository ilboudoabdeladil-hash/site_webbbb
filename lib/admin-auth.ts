export function isAdminPasswordValid(password: string | null | undefined): boolean {
  const expected = process.env.ADMIN_PASSWORD ?? "admin";
  return Boolean(password && password === expected);
}
