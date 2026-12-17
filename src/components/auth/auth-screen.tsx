import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Check, LoaderCircle, LockKeyhole, MailCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { getErrorMessage } from "@/lib/errors";
import { loginSchema, signupSchema } from "@/lib/taskflow.schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TaskFlowLogo } from "@/components/taskflow/logo";
import { LoadingScreen } from "@/components/taskflow/loading-screen";

type AuthMode = "login" | "signup";
type FieldErrors = Partial<Record<"email" | "password", string | undefined>>;

function authErrorMessage(error: unknown, mode: AuthMode): string {
  const message = getErrorMessage(error).toLowerCase();
  if (message.includes("invalid login credentials") || message.includes("invalid credentials")) {
    return "That email and password combination doesn't match an account. Please try again.";
  }
  if (message.includes("email not confirmed")) {
    return "Please confirm your email before signing in. Check your inbox for the confirmation link.";
  }
  if (message.includes("user already registered") || message.includes("already been registered")) {
    return "An account with this email already exists. Try logging in instead.";
  }
  if (message.includes("password")) {
    return mode === "signup"
      ? "Choose a stronger password with at least 8 characters."
      : "We couldn't sign you in. Check your password and try again.";
  }
  return mode === "signup"
    ? "We couldn't create your account. Please review your details and try again."
    : "We couldn't sign you in. Please try again.";
}

export function AuthScreen({ mode }: { mode: AuthMode }) {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState("");

  const isSignup = mode === "signup";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setFormError("");
    const result = (isSignup ? signupSchema : loginSchema).safeParse({ email, password });
    if (!result.success) {
      const errors: FieldErrors = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0];
        if ((field === "email" || field === "password") && !errors[field]) {
          errors[field] = issue.message;
        }
      }
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email: result.data.email,
          password: result.data.password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (data.user?.identities?.length === 0) {
          setFormError("An account with this email already exists. Try logging in instead.");
          return;
        }
        if (data.session) {
          await navigate({ to: "/app" });
        } else {
          setConfirmationEmail(result.data.email);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: result.data.email,
          password: result.data.password,
        });
        if (error) throw error;
        await navigate({ to: "/app" });
      }
    } catch (error) {
      setFormError(authErrorMessage(error, mode));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) return <LoadingScreen label="Checking your session" />;
  if (user) return <Navigate to="/app" replace />;

  if (confirmationEmail) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
        <section className="w-full max-w-md rounded-2xl border bg-card p-8 text-center shadow-sm sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <MailCheck className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-6 text-2xl font-bold tracking-tight">Check your inbox</h1>
          <p className="mt-3 leading-6 text-muted-foreground">
            We sent a confirmation link to <span className="font-semibold text-foreground">{confirmationEmail}</span>.
            Confirm your email to start using TaskFlow.
          </p>
          <Button asChild className="mt-8 w-full" size="lg">
            <Link to="/login">Continue to login</Link>
          </Button>
        </section>
      </main>
    );
  }

  return (
    <main className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden border-r bg-sidebar p-12 lg:flex lg:flex-col lg:justify-between xl:p-16">
        <TaskFlowLogo />
        <div className="max-w-lg">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            A calmer way to get things done
          </p>
          <h2 className="text-5xl font-extrabold leading-[1.08] tracking-[-0.045em] xl:text-6xl">
            Make space for what matters.
          </h2>
          <p className="mt-6 max-w-md text-lg leading-8 text-muted-foreground">
            Organize every list, focus on the next step, and keep your progress in sync wherever you work.
          </p>
          <ul className="mt-10 space-y-4 text-sm font-medium">
            {["Private lists that stay in sync", "Simple, focused task tracking", "Your workspace on every device"].map((item) => (
              <li key={item} className="flex items-center gap-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <LockKeyhole className="h-4 w-4" aria-hidden="true" />
          Your tasks are private to your account.
        </p>
      </section>

      <section className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <TaskFlowLogo className="mb-12 lg:hidden" />
          <div className="mb-8">
            <p className="text-sm font-semibold text-primary">{isSignup ? "Start your workspace" : "Welcome back"}</p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.035em] sm:text-4xl">
              {isSignup ? "Create your account" : "Sign in to TaskFlow"}
            </h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {isSignup
                ? "A clearer day starts with one simple list."
                : "Pick up right where you left off."}
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit} noValidate>
            {formError && (
              <div className="rounded-lg border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm leading-5 text-destructive" role="alert">
                {formError}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "email-error" : undefined}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setFieldErrors((current) => ({ ...current, email: undefined }));
                }}
                className="h-12 rounded-xl bg-card px-4"
              />
              {fieldErrors.email && <p id="email-error" className="text-sm text-destructive">{fieldErrors.email}</p>}
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                {isSignup && <span className="text-xs text-muted-foreground">At least 8 characters</span>}
              </div>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete={isSignup ? "new-password" : "current-password"}
                placeholder={isSignup ? "Create a secure password" : "Enter your password"}
                value={password}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? "password-error" : undefined}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setFieldErrors((current) => ({ ...current, password: undefined }));
                }}
                className="h-12 rounded-xl bg-card px-4"
              />
              {fieldErrors.password && <p id="password-error" className="text-sm text-destructive">{fieldErrors.password}</p>}
            </div>
            <Button type="submit" size="lg" className="h-12 w-full rounded-xl" disabled={isSubmitting}>
              {isSubmitting ? (
                <><LoaderCircle className="animate-spin" aria-hidden="true" />{isSignup ? "Creating account…" : "Signing in…"}</>
              ) : (
                <>{isSignup ? "Create account" : "Sign in"}<ArrowRight aria-hidden="true" /></>
              )}
            </Button>
          </form>

          <p className="mt-8 text-center text-sm text-muted-foreground">
            {isSignup ? "Already have an account?" : "New to TaskFlow?"}{" "}
            <Link to={isSignup ? "/login" : "/signup"} className="font-semibold text-primary underline-offset-4 hover:underline">
              {isSignup ? "Sign in" : "Create an account"}
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
