"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { getRoleFromMetadata } from "@/lib/auth/claims";
import { getPostLoginRedirect } from "@/lib/auth/routing";
import { createClient } from "@/lib/supabase/server";

const loginSchema = z.object({
  email: z.string().email("Informe um email válido."),
  password: z.string().min(8, "A senha precisa ter ao menos 8 caracteres."),
  next: z.string().optional(),
});

export type LoginActionState = {
  error?: string;
  fieldErrors: {
    email?: string[];
    password?: string[];
  };
};

export async function signInAction(
  _previousState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") || undefined,
  });

  if (!parsed.success) {
    return {
      fieldErrors: parsed.error.flatten().fieldErrors,
      error: "Revise os dados informados.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return {
      fieldErrors: {},
      error: "Email ou senha inválidos.",
    };
  }

  const role = getRoleFromMetadata(data.user);

  if (!role) {
    await supabase.auth.signOut();

    return {
      fieldErrors: {},
      error: "Usuário autenticado sem perfil válido.",
    };
  }

  redirect(getPostLoginRedirect(role, parsed.data.next));
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

