/**
 * After a submit that failed validation, move focus to the first field marked
 * aria-invalid so keyboard and screen-reader users land on the error (WCAG 3.3.1).
 * Runs on the next frame, once React has committed the new aria-invalid values.
 */
export function focusFirstInvalid(form: HTMLFormElement | null) {
  if (!form) return;
  requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
}
