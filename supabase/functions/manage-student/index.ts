import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function respond(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return respond({ error: "Método no permitido." }, 405);
  }

  const authorization = req.headers.get("Authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return respond({ error: "Debes iniciar sesión." }, 401);
  }

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!url || !anonKey || !serviceKey) {
    return respond({ error: "Falta configurar el entorno de Supabase." }, 500);
  }

  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const adminClient = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    // Comprobar la identidad del usuario autenticado.
    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser();

    if (authError || !user) {
      return respond({ error: "Tu sesión no es válida." }, 401);
    }

    // Comprobar el rol del usuario que solicita el cambio.
    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .select("role_id")
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      return respond({ error: "No se encontró tu perfil." }, 403);
    }

    const { data: role, error: roleError } = await adminClient
      .from("roles")
      .select("name")
      .eq("id", profile.role_id)
      .single();

    if (roleError || role?.name !== "admin") {
      return respond({ error: "Solo un administrador puede realizar cambios." }, 403);
    }

    const body = await req.json();
    const { action, studentId } = body;

    if (
      typeof studentId !== "string" ||
      studentId === user.id ||
      !["update", "set_active"].includes(action)
    ) {
      return respond({ error: "Solicitud no válida." }, 400);
    }

    // Verificar que exista y sea un alumno.
    const { data: student, error: studentError } = await adminClient
      .from("profiles")
      .select("id, role_id, active")
      .eq("id", studentId)
      .single();

    if (studentError || !student) {
      return respond({ error: "No se encontró al alumno." }, 404);
    }

    const { data: studentRole, error: studentRoleError } = await adminClient
      .from("roles")
      .select("name")
      .eq("id", student.role_id)
      .single();

    if (studentRoleError || studentRole?.name !== "alumno") {
      return respond({ error: "Solo puedes modificar cuentas de alumnos." }, 403);
    }

    // Acción 1: actualizar nombre y grupo.
    if (action === "update") {
      const name = typeof body.name === "string" ? body.name.trim() : "";
      const groupId = typeof body.groupId === "string" ? body.groupId : "";

      if (!name || name.length > 120 || !groupId) {
        return respond({ error: "Escribe un nombre y selecciona un grupo." }, 400);
      }

      const { data: group, error: groupError } = await adminClient
        .from("student_groups")
        .select("id")
        .eq("id", groupId)
        .single();

      if (groupError || !group) {
        return respond({ error: "El grupo seleccionado no existe." }, 400);
      }

      const { error: updateError } = await adminClient
        .from("profiles")
        .update({ name, group_id: groupId })
        .eq("id", studentId);

      if (updateError) {
        return respond({ error: "No se pudieron guardar los cambios." }, 400);
      }

      return respond({ message: "Alumno actualizado correctamente." });
    }

    // Acción 2: activar o desactivar el acceso.
    if (action === "set_active") {
      if (typeof body.active !== "boolean") {
        return respond({ error: "Estado no válido." }, 400);
      }

      const desiredActive = body.active;

      // Primero bloquear o desbloquear el inicio de sesión de Auth.
      const { error: authUpdateError } =
        await adminClient.auth.admin.updateUserById(studentId, {
          ban_duration: desiredActive ? "none" : "876000h",
        });

      if (authUpdateError) {
        return respond({
          error: "No se pudo modificar el acceso de la cuenta.",
        }, 400);
      }

      const { error: statusError } = await adminClient
        .from("profiles")
        .update({ active: desiredActive })
        .eq("id", studentId);

      if (statusError) {
        // Intentar restaurar el bloqueo anterior si falla la actualización.
        await adminClient.auth.admin.updateUserById(studentId, {
          ban_duration: student.active ? "none" : "876000h",
        });

        return respond({
          error: "No se pudo guardar el estado del alumno.",
        }, 400);
      }

      return respond({
        message: desiredActive
          ? "Alumno activado correctamente."
          : "Alumno desactivado correctamente.",
      });
    }

    return respond({ error: "Operación no válida." }, 400);

  } catch {
    return respond({ error: "Ocurrió un error inesperado." }, 500);
  }
});