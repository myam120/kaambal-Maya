// supabase/functions/grade-activity/index.ts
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

function normalizeText(value: string) {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

function isPositiveId(value: unknown): value is number {
  return (
    (typeof value === "number" || typeof value === "string") &&
    Number.isSafeInteger(Number(value)) &&
    Number(value) > 0
  );
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return respond({ error: "Método no permitido." }, 405);
  }

  const authorization = req.headers.get("Authorization");
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!url || !anonKey || !serviceKey) {
    return respond(
      { error: "Falta configurar el entorno de Supabase." },
      500,
    );
  }

  const adminClient = createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  try {
    
    const body = await req.json();
    const { action } = body;
    const guestAction = [
      "guest-levels",
      "guest-activities",
      "guest-questions",
      "guest-submit",
    ].includes(action);
    let user: { id: string } | null = null;

    if (!guestAction) {
      if (!authorization?.startsWith("Bearer ")) {
        return respond({ error: "Debes iniciar sesión." }, 401);
      }

      const userClient = createClient(url, anonKey, {
        global: { headers: { Authorization: authorization } },
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      });

       const {
        data: { user: authenticatedUser },
        error: authError,
      } = await userClient.auth.getUser();
      if (authError || !authenticatedUser) {
        return respond({ error: "Tu sesión no es válida." }, 401);
      }
      const { data: profile, error: profileError } = await adminClient
        .from("profiles")
        .select("id, role_id, active")
        .eq("id", authenticatedUser.id)
        .single();
      if (profileError || !profile) {
        return respond({ error: "No se encontró tu perfil." }, 403);
      }
      if (!profile.active) {
        return respond({ error: "Tu cuenta está desactivada." }, 403);
      }
      const { data: role, error: roleError } = await adminClient
        .from("roles")
        .select("name")
        .eq("id", profile.role_id)
        .single();
      if (roleError || role?.name !== "alumno") {
        return respond(
          { error: "Solo los alumnos pueden realizar actividades." },
          403,
        );
      }
      user = authenticatedUser;
    }

     if (action === "guest-levels") {
      const { data: levels, error: levelsError } = await adminClient
        .from("levels")
        .select("id, name, sort_order")
        .order("sort_order", { ascending: true });
      if (levelsError) {
        return respond({ error: "No se pudieron cargar los niveles." }, 500);
      }
      return respond({ levels: levels ?? [] });
    }    

      if (action === "guest-activities") {
        const { topicId, levelId } = body;

    if (!isPositiveId(topicId) || !isPositiveId(levelId)) {
        return respond({ error: "El tema o nivel no es válido." }, 400);
      }
      const { data: topic, error: topicError } = await adminClient
        .from("topics")
        .select("id")
        .eq("id", topicId)
        .eq("active", true)
        .single();
      if (topicError || !topic) {
        return respond({ error: "El tema no existe o no está disponible." }, 404);
      }
      const { data: activities, error: activitiesError } = await adminClient
        .from("activities")
        .select(`
          id,
          title,
          instructions,
          info_before_activity,
          time_limit_seconds,
          passing_score,
          activity_types (
            code,
            description
          )
        `)
        .eq("topic_id", topicId)
        .eq("level_id", levelId)
        .eq("published", true)
        .order("created_at", { ascending: false });
      if (activitiesError) {
        return respond({ error: "No se pudieron cargar las actividades." }, 500);
      }
      return respond({ activities: activities ?? [] });
    }

     if (action === "guest-questions") {
      const { activityId } = body;
      if (!isPositiveId(activityId)) {
        return respond({ error: "Actividad no válida." }, 400);
      }
      const { data: activity, error: activityError } = await adminClient
        .from("activities")
        .select("id, topic_id")
        .eq("id", activityId)
        .eq("published", true)
        .single();
      if (activityError || !activity) {
        return respond(
          { error: "La actividad no existe o no está publicada." },
          404,
        );
      }
      const { data: topic, error: topicError } = await adminClient
        .from("topics")
        .select("id")
        .eq("id", activity.topic_id)
        .eq("active", true)
        .single();
      if (topicError || !topic) {
        return respond({ error: "El tema no está disponible." }, 404);
      }
      const { data: questions, error: questionsError } = await adminClient
        .from("questions")
        .select("id, text, image_url, position, points, question_type")
        .eq("activity_id", activity.id)
        .order("position", { ascending: true });
      if (questionsError) {
        return respond({ error: "No se pudieron cargar las preguntas." }, 500);
      }
      if (!questions?.length) {
        return respond(
          { error: "Esta actividad todavía no tiene preguntas." },
          400,
        );
      }
      const questionIds = questions.map((question) => question.id);
      const [
        { data: options, error: optionsError },
        { data: matchItems, error: matchItemsError },
      ] = await Promise.all([
        adminClient
          .from("options")
          .select("id, question_id, text, image_url, position")
          .in("question_id", questionIds)
          .order("position", { ascending: true }),
        adminClient
          .from("match_items")
          .select("id, question_id, side, content, image_url, position")
          .in("question_id", questionIds)
          .order("position", { ascending: true }),
      ]);
      if (optionsError || matchItemsError) {
        return respond({ error: "No se pudo preparar la actividad." }, 500);
      }
      return respond({
        questions: questions.map((question) => ({
          ...question,
          options: (options ?? []).filter(
            (option) => option.question_id === question.id
          ),
          matchItems: (matchItems ?? []).filter(
            (item) => item.question_id === question.id
          ),
        })),
      });
    }

    // ACCIÓN START: INICIAR ACTIVIDAD
    if (action === "start") {
      const { activityId } = body;
  
      if (!user) {
        return respond({ error: "Debes iniciar sesión." }, 401);
      }

      if (!isPositiveId(activityId)) {
        return respond({ error: "Actividad no válida." }, 400);
      }

      const { data: activity, error: activityError } = await adminClient
        .from("activities")
        .select("id, title, published")
        .eq("id", activityId)
        .eq("published", true)
        .single();

      if (activityError || !activity) {
        return respond(
          { error: "La actividad no existe o no está publicada." },
          404,
        );
      }

      const { data: attempt, error: attemptError } = await adminClient
        .from("attempts")
        .insert({
          student_id: user.id,
          activity_id: activity.id,
          status: "in_progress",
        })
        .select("id, activity_id, started_at, status")
        .single();

      if (attemptError || !attempt) {
        return respond(
          { error: "No se pudo iniciar el intento." },
          500,
        );
      }

      return respond({
        message: "Actividad iniciada correctamente.",
        attempt,
      });
    }

    // ACCIÓN SUBMIT: ENVIAR Y CALIFICAR RESPUESTAS
    if (action === "submit" || action === "guest-submit") {
      const isGuestSubmission = action === "guest-submit";
      const { attemptId, activityId, answers } = body;

      if (
        (isGuestSubmission
          ? !isPositiveId(activityId)
          : !isPositiveId(attemptId)) ||
        !Array.isArray(answers)
      ) {      
        return respond({ error: "Solicitud no válida." }, 400);
      }

      if (answers.length > 200) {
        return respond(
          { error: "La cantidad de respuestas supera el límite permitido." },
          400,
        );
      }

      // Buscar el intento y comprobar que pertenezca al alumno.
      let attempt: {
        id: number | null;
        activity_id: number;
        status: string;
      };

      if (isGuestSubmission) {
        attempt = {
          id: null,
          activity_id: Number(activityId),
          status: "in_progress",
        };
      } else {
        if (!user) {
          return respond({ error: "Debes iniciar sesión." }, 401);
        }

        const { data: studentAttempt, error: attemptError } = await adminClient
          .from("attempts")
          .select("id, student_id, activity_id, status")
          .eq("id", attemptId)
          .eq("student_id", user.id)
          .single();

          if (attemptError || !studentAttempt) {
          return respond({ error: "No se encontró el intento." }, 404);
        }
        if (studentAttempt.status === "graded") {
          return respond(
            { error: "Este intento ya fue calificado." },
            409,
          );
        }
        if (
          studentAttempt.status !== "in_progress" &&
          studentAttempt.status !== "submitted"
        ) {
          return respond({ error: "El estado del intento no es válido." }, 409);
        }
        attempt = studentAttempt;
      }

      // Verificar que la actividad siga existiendo.
      let activityQuery = adminClient
        .from("activities")
        .select("id, topic_id, published, passing_score")
        .eq("id", attempt.activity_id);
      if (isGuestSubmission) {
        activityQuery = activityQuery.eq("published", true);
      }
      const { data: activity, error: activityError } = await activityQuery.single();

      if (activityError || !activity) {
        return respond({ error: "No se encontró la actividad." }, 404);
      }

      if (isGuestSubmission) {
        const { data: topic, error: topicError } = await adminClient
          .from("topics")
          .select("id")
          .eq("id", activity.topic_id)
          .eq("active", true)
          .single();
        if (topicError || !topic) {
          return respond({ error: "El tema no está disponible." }, 404);
        }
      }

      // Marcar el intento como enviado.
      if (!isGuestSubmission && attempt.status === "in_progress") {
        if (!user || attempt.id === null) {
          return respond({ error: "No se encontró el intento." }, 404);
        }

        const { error: submittedError } = await adminClient
          .from("attempts")
          .update({ status: "submitted" })

          .eq("id", attempt.id)
          .eq("student_id", user.id)
          .eq("status", "in_progress");

        if (submittedError) {
          return respond(
            { error: "No se pudo registrar el envío de respuestas." },
            500,
          );
        }
      }

      // 4. Obtener todas las preguntas de la actividad.
      const { data: questions, error: questionsError } = await adminClient
        .from("questions")
        .select("id, text, points, position, question_type")
        .eq("activity_id", activity.id)
        .order("position", { ascending: true });

      if (questionsError || !questions || questions.length === 0) {
        return respond(
          { error: "La actividad no tiene preguntas disponibles." },
          400,
        );
      }

      const questionIds = questions.map((q) => q.id);

      // 5. Obtener las claves correctas SOLO en el servidor.
      const { data: answerKeys, error: keysError } = await adminClient
        .from("question_answers")
        .select(
          "question_id, correct_option_id, correct_boolean, correct_text",
        )
        .in("question_id", questionIds);

      if (keysError) {
        return respond(
          { error: "No se pudieron consultar las respuestas correctas." },
          500,
        );
      }

      const { data: matchKeys, error: matchKeysError } = await adminClient
        .from("match_answers")
        .select("question_id, left_item_id, right_item_id")
        .in("question_id", questionIds);

      if (matchKeysError) {
        return respond(
          { error: "No se pudieron consultar las parejas correctas." },
          500,
        );
      }

      const { data: matchItems, error: matchItemsError } = await adminClient
        .from("match_items")
        .select("id, question_id, side, content, image_url")
        .in("question_id", questionIds);

      if (matchItemsError) {
        return respond(
          { error: "No se pudieron consultar los elementos de emparejamiento." },
          500,
        );
      }

      const { data: options, error: optionsError } = await adminClient
        .from("options")
        .select("id, question_id, text, image_url")
        .in("question_id", questionIds);

      if (optionsError) {
        return respond(
          { error: "No se pudieron validar las opciones." },
          500,
        );
      }

      const keyMap = new Map(
        (answerKeys ?? []).map((item) => [
          String(item.question_id),
          item,
        ]),
      );

      const matchMap = new Map<number, typeof matchKeys>();
      for (const item of matchKeys ?? []) {
        const list = matchMap.get(item.question_id) ?? [];
        list.push(item);
        matchMap.set(item.question_id, list);
      }

      const itemMap = new Map<number, typeof matchItems>();
      for (const item of matchItems ?? []) {
        const list = itemMap.get(item.question_id) ?? [];
        list.push(item);
        itemMap.set(item.question_id, list);
      }

      const optionMap = new Map(
        (options ?? []).map((option) => [
          String(option.id),
          String(option.question_id),
        ]),
      );

      const optionDetailsMap = new Map(
        (options ?? []).map((option) => [
          String(option.id),
          option,
        ]),
      );

      const matchItemDetailsMap = new Map(
        (matchItems ?? []).map((item) => [
          String(item.id),
          item,
        ]),
      );

      // 6. Comprobar que no se envíen preguntas duplicadas.
      const submittedMap = new Map<number, Record<string, unknown>>();

      for (const answer of answers) {
        if (!isPositiveId(answer?.questionId)) {
          return respond({ error: "Se recibió una pregunta no válida." }, 400);
        }

        const questionId = Number(answer.questionId);

        if (submittedMap.has(questionId)) {
          return respond(
            { error: "No puedes enviar dos respuestas para una pregunta." },
            400,
          );
        }

        if (!questionIds.some((id) => Number(id) === questionId)) {
          return respond(
            { error: "Se recibió una pregunta que no pertenece a esta actividad." },
            400,
          );
        }

        submittedMap.set(questionId, answer);
      }

      // 7. Calificar cada pregunta.
      const savedAnswers = [];
      const questionResults = [];

      let totalScore = 0;
      let maxScore = 0;

      for (const question of questions) {
        const questionId = Number(question.id);
        const points = Number(question.points);

        if (!Number.isFinite(points) || points <= 0) {
          return respond(
            { error: `La pregunta ${questionId} tiene una puntuación inválida.` },
            400,
          );
        }

        maxScore += points;

        const answer = submittedMap.get(questionId) ?? {};
        const selectedOptionId = answer.selectedOptionId ?? null;
        const booleanAnswer = answer.booleanAnswer ?? null;
        const textAnswer = answer.textAnswer ?? null;
        const matchingResponse = answer.matchingResponse ?? null;

        const providedFields = [
          selectedOptionId !== null,
          booleanAnswer !== null,
          textAnswer !== null,
          matchingResponse !== null,
        ].filter(Boolean).length;

        if (providedFields > 1) {
          return respond(
            { error: `La pregunta ${questionId} contiene respuestas incompatibles.` },
            400,
          );
        }

        const key = keyMap.get(String(questionId));
        const correctPairs = matchMap.get(questionId) ?? [];

        let isCorrect = false;
        let awardedPoints = 0;
        let storedMatchingResponse = null;
        let studentAnswer: unknown = null;
        let correctAnswer: unknown = null;

        // Tipo 1: emparejamiento.
        if (correctPairs.length > 0) {
          if (
            matchingResponse !== null &&
            !Array.isArray(matchingResponse)
          ) {
            return respond(
              { error: `El emparejamiento de la pregunta ${questionId} no es válido.` },
              400,
            );
          }

          const validItems = itemMap.get(questionId) ?? [];
          const leftIds = new Set(
            validItems.filter((i) => i.side === "left").map((i) => String(i.id)),
          );
          const rightIds = new Set(
            validItems.filter((i) => i.side === "right").map((i) => String(i.id)),
          );

          const expectedMap = new Map(
            correctPairs.map((pair) => [
              String(pair.left_item_id),
              String(pair.right_item_id),
            ]),
          );

          const response = (matchingResponse ?? []) as Array<{
            leftItemId: unknown;
            rightItemId: unknown;
          }>;

          const usedLeft = new Set<string>();
          const usedRight = new Set<string>();

          let correctCount = 0;

          for (const pair of response) {
            if (
              !isPositiveId(pair?.leftItemId) ||
              !isPositiveId(pair?.rightItemId)
            ) {
              return respond(
                { error: `Una pareja de la pregunta ${questionId} no es válida.` },
                400,
              );
            }

            const leftId = String(pair.leftItemId);
            const rightId = String(pair.rightItemId);

            if (
              !leftIds.has(leftId) ||
              !rightIds.has(rightId) ||
              usedLeft.has(leftId) ||
              usedRight.has(rightId)
            ) {
              return respond(
                { error: `Hay elementos repetidos o inválidos en la pregunta ${questionId}.` },
                400,
              );
            }

            usedLeft.add(leftId);
            usedRight.add(rightId);

            if (expectedMap.get(leftId) === rightId) {
              correctCount++;
            }
          }

          awardedPoints = points * (correctCount / correctPairs.length);
          isCorrect = correctCount === correctPairs.length;
          storedMatchingResponse = response;

          studentAnswer = {
            type: "match",
            pairs: response.map((pair) => {
              const leftId = String(pair.leftItemId);
              const rightId = String(pair.rightItemId);

              const leftItem = matchItemDetailsMap.get(leftId);
              const rightItem = matchItemDetailsMap.get(rightId);

              return {
                left: leftItem?.content ?? "Elemento no disponible",
                right: rightItem?.content ?? "Elemento no disponible",
                isCorrect: expectedMap.get(leftId) === rightId,
              };
            }),
          };

          correctAnswer = {
            type: "match",
            pairs: correctPairs.map((pair) => {
              const leftItem = matchItemDetailsMap.get(
                String(pair.left_item_id),
              );

              const rightItem = matchItemDetailsMap.get(
                String(pair.right_item_id),
              );

              return {
                left: leftItem?.content ?? "Elemento no disponible",
                right: rightItem?.content ?? "Elemento no disponible",
              };
            }),
          };
        } else {
          if (!key) {
            return respond(
              { error: `La pregunta ${questionId} no tiene una respuesta correcta configurada.` },
              400,
            );
          }

          // Tipo 2: opción múltiple.
          if (key.correct_option_id !== null) {
            correctAnswer = {
              type: "mcq",
              text:
                optionDetailsMap.get(String(key.correct_option_id))?.text ??
                "Opción correcta no disponible",
            };

            if (selectedOptionId !== null) {
              if (!isPositiveId(selectedOptionId)) {
                return respond(
                  { error: `La opción de la pregunta ${questionId} no es válida.` },
                  400,
                );
              }

              const optionQuestionId = optionMap.get(String(selectedOptionId));

              if (optionQuestionId !== String(questionId)) {
                return respond(
                  {
                    error: `La opción seleccionada no pertenece a la pregunta ${questionId}.`,
                  },
                  400,
                );
              }

              isCorrect =
                String(selectedOptionId) === String(key.correct_option_id);

              studentAnswer = {
                type: "mcq",
                text:
                  optionDetailsMap.get(String(selectedOptionId))?.text ??
                  "Opción no disponible",
              };
            }
          } else if (key.correct_boolean !== null) {
            // Tipo 3: verdadero o falso.
            correctAnswer = {
              type: "tf",
              value: key.correct_boolean,
              text: key.correct_boolean ? "Verdadero" : "Falso",
            };

            if (booleanAnswer !== null) {
              if (typeof booleanAnswer !== "boolean") {
                return respond(
                  {
                    error: `La respuesta de la pregunta ${questionId} debe ser verdadero o falso.`,
                  },
                  400,
                );
              }

              isCorrect = booleanAnswer === key.correct_boolean;

              studentAnswer = {
                type: "tf",
                value: booleanAnswer,
                text: booleanAnswer ? "Verdadero" : "Falso",
              };
            }
          } else if (key.correct_text !== null) {
            // Tipo 4: respuesta escrita.
            correctAnswer = {
              type: "text",
              text: key.correct_text,
            };

            if (textAnswer !== null) {
              if (typeof textAnswer !== "string" || textAnswer.length > 2000) {
                return respond(
                  {
                    error: `El texto de la pregunta ${questionId} no es válido.`,
                  },
                  400,
                );
              }

              isCorrect =
                normalizeText(textAnswer) === normalizeText(key.correct_text);

              studentAnswer = {
                type: "text",
                text: textAnswer,
              };
            }
          } else {
            return respond(
              {
                error: `La pregunta ${questionId} no tiene una respuesta configurada.`,
              },
              400,
            );
          }

          if (isCorrect) {
            awardedPoints = points;
          }
        }

        totalScore += awardedPoints;

       if (!isGuestSubmission) {
          savedAnswers.push({
            attempt_id: attempt.id,
            question_id: questionId,
            selected_option_id: selectedOptionId,
            boolean_answer: booleanAnswer,
            text_answer: textAnswer,
            matching_response: storedMatchingResponse,
            is_correct: isCorrect,
            awarded_points: awardedPoints,
          });
        }

        questionResults.push({
          questionId,
          questionText: question.text,
          questionType: question.question_type,
          isCorrect,
          awardedPoints: Number(awardedPoints.toFixed(2)),
          maxPoints: points,
          studentAnswer,
          correctAnswer,
        });
      }

      // 8. Guardar todas las respuestas.
      if (!isGuestSubmission) {
        if (!user || attempt.id === null) {
          return respond({ error: "No se encontró el intento." }, 404);
        }

      const { error: saveAnswersError } = await adminClient
          .from("attempt_answers")
          .upsert(savedAnswers, {
            onConflict: "attempt_id,question_id",
          });

        // 9. Guardar la calificación final.
        if (saveAnswersError) {
          return respond(
            { error: "No se pudieron guardar las respuestas del intento." },
            500,
          );
        }

      const { error: gradeError } = await adminClient
          .from("attempts")
          .update({
            score: totalScore,
            max_score: maxScore,
            finished_at: new Date().toISOString(),
            status: "graded",
          })
          .eq("id", attempt.id)
          .eq("student_id", user.id)
          .eq("status", "submitted");
        if (gradeError) {
          return respond(
            { error: "Las respuestas se guardaron, pero no se pudo finalizar la calificación. Puedes volver a enviar el intento." },
            500,
          );
        }
      }

      const percentage = maxScore > 0
        ? Number(((totalScore / maxScore) * 100).toFixed(2))
        : 0;

      return respond({
        message: isGuestSubmission
          ? "Actividad calificada sin guardar el resultado."
          : "Actividad calificada correctamente.",
        result: {
          attemptId: attempt.id,
          score: Number(totalScore.toFixed(2)),
          maxScore: Number(maxScore.toFixed(2)),
          percentage,
          passingScore: activity.passing_score,
          passed: percentage >= Number(activity.passing_score),
          status: "graded",
          questions: questionResults,
        },
      });
    }

    return respond({ error: "Acción no válida." }, 400);
  } catch (error) {
    console.error("grade-activity:", error);
    return respond(
      { error: "Ocurrió un error inesperado al procesar la actividad." },
      500,
    );
  }
});