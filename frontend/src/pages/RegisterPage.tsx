import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Button, ErrorAlert, Field, inputClass } from "../components/ui";
import { AuthLayout } from "./AuthLayout";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <AuthLayout title="Create your account" subtitle="It takes less than a minute.">
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(null);
          try {
            await register(form.name, form.email, form.password);
            navigate("/", { replace: true });
          } catch (err) {
            setError(err instanceof Error ? err.message : "Registration failed");
            setBusy(false);
          }
        }}
      >
        <Field label="Name">
          {(id) => <input id={id} autoComplete="name" required className={inputClass} value={form.name} onChange={set("name")} />}
        </Field>
        <Field label="Email">
          {(id) => <input id={id} type="email" autoComplete="email" required className={inputClass} value={form.email} onChange={set("email")} />}
        </Field>
        <Field label="Password" hint="At least 8 characters.">
          {(id) => (
            <input
              id={id}
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              className={inputClass}
              value={form.password}
              onChange={set("password")}
            />
          )}
        </Field>
        <ErrorAlert message={error} />
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </Button>
        <p className="text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-500">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
