"use client";
// Sign-in and first-time setup forms (useActionState over the server actions in app/admin/actions.ts).
import { useActionState } from "react";

import { finishSetup, signIn, type FormState } from "@/app/admin/actions";
import { Field, FormMessage, HiddenInput, TextInput, UsernameHint } from "@/ui/form";
import { Button } from "@/ui/primitives";

export function SignInForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(signIn, {});
  return (
    <form action={action} className="flex flex-col gap-5">
      <HiddenInput name="next" value={next} />
      <Field id="email" label="Penn email">
        {(p) => (
          <TextInput
            {...p}
            name="email"
            defaultValue={state.values?.email}
            type="email"
            autoComplete="username"
            inputMode="email"
            enterKeyHint="next"
            required
            spellCheck={false}
          />
        )}
      </Field>
      <Field id="password" label="Password">
        {(p) => <TextInput {...p} name="password" type="password" autoComplete="current-password" enterKeyHint="go" required />}
      </Field>
      {state.message ? <FormMessage>{state.message}</FormMessage> : null}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}

export function SetupForm({ pennEmail }: { pennEmail: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(finishSetup, {});
  const err = (f: string) => (state.field === f ? state.message : null);
  return (
    <form action={action} className="flex flex-col gap-5">
      <UsernameHint value={pennEmail} />
      <Field id="password" label="New password" hint="At least 10 characters. Not the one you just used." error={err("password")}>
        {(p) => <TextInput {...p} name="password" type="password" autoComplete="new-password" minLength={10} required />}
      </Field>
      <Field id="confirm" label="Type it again" error={err("confirm")}>
        {(p) => <TextInput {...p} name="confirm" type="password" autoComplete="new-password" minLength={10} required />}
      </Field>
      <Field
        id="personalEmail"
        label="Personal email"
        hint="One you'll keep after Penn, so we can reach you as an alum. Never shown on the site."
        error={err("personalEmail")}
      >
        {(p) => (
          <TextInput
            {...p}
            name="personalEmail"
            defaultValue={state.values?.personalEmail}
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            spellCheck={false}
          />
        )}
      </Field>
      {state.message && !state.field ? <FormMessage>{state.message}</FormMessage> : null}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Save and continue"}
      </Button>
    </form>
  );
}
