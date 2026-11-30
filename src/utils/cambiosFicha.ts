/**
 * Qué guardar al editar la ficha de Local: solo los campos que el usuario ha
 * cambiado de verdad. Un campo que se toca y se deja como estaba no se guarda,
 * ni se le cambia el formato (mayúsculas, espacios…), ni marca la ficha como
 * editada o pendiente de subir.
 *
 * - `inicial`: lo que mostraba el formulario al abrir la ficha.
 * - `actual`: lo que muestra ahora.
 * - `normalizado`: el valor que se guardaría de cada campo (ya con su formato).
 * - `guardado`: lo que hay ahora guardado en la matrícula.
 *
 * Un campo entra si el usuario lo ha cambiado (`actual` ≠ `inicial`, sin
 * contar espacios al principio o al final) y el
 * resultado es distinto de lo guardado. Las claves son las de la matrícula.
 */
export function soloCambiados<T extends object>(
  inicialForm: object,
  actualForm: object,
  normalizado: Partial<T>,
  guardado: T,
): Partial<T> {
  const inicial = inicialForm as Record<string, unknown>;
  const actual = actualForm as Record<string, unknown>;
  const igual = (a: unknown, b: unknown) =>
    typeof a === "string" && typeof b === "string" ? a.trim() === b.trim() : Object.is(a, b);
  const res: Partial<T> = {};
  for (const clave of Object.keys(normalizado) as (keyof T & string)[]) {
    if (igual(actual[clave], inicial[clave])) continue;
    if (Object.is(normalizado[clave], guardado[clave])) continue;
    res[clave] = normalizado[clave];
  }
  return res;
}
