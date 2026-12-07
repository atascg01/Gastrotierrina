const MENSAJES: Record<string, (el: HTMLInputElement) => string> = {
  nombre: () => 'Dime cómo te llamas',
  email: () => 'Necesito un email válido para responderte',
  destino: () => '¿A dónde te vas?',
  privacidad: () => 'Tienes que aceptar la política de privacidad',
};

export function iniciarPlanifica() {
  const form = document.querySelector<HTMLFormElement>('form[data-planifica]');
  if (!form) return;
  const destino = form.querySelector<HTMLInputElement>('[name="destino"]')!;
  const cajaDestino = form.querySelector<HTMLElement>('[data-campo-destino]')!;
  const error = form.querySelector<HTMLElement>('[data-error]')!;
  const ok = document.querySelector<HTMLElement>('[data-ok]')!;
  const boton = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const val = (n: string) => (form.elements.namedItem(n) as HTMLInputElement).value.trim();
  const vaFuera = () => form.querySelector<HTMLInputElement>('[name="tipo"]:checked')?.value === 'fuera';

  const actualizarDestino = () => {
    cajaDestino.hidden = !vaFuera();
    destino.required = vaFuera();
    if (!vaFuera()) destino.setCustomValidity('');
  };
  for (const r of form.querySelectorAll<HTMLInputElement>('[name="tipo"]')) r.addEventListener('change', actualizarDestino);
  actualizarDestino();

  // Mensajes de validación propios, en español.
  for (const [nombre, msg] of Object.entries(MENSAJES)) {
    const el = form.querySelector<HTMLInputElement>(`[name="${nombre}"]`)!;
    el.addEventListener('invalid', () => el.setCustomValidity(msg(el)));
    const limpiar = () => el.setCustomValidity('');
    el.addEventListener('input', limpiar);
    el.addEventListener('change', limpiar);
  }

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const email = val('email');
    (form.elements.namedItem('replyto') as HTMLInputElement).value = email;
    (form.elements.namedItem('subject') as HTMLInputElement).value =
      `Nueva solicitud de viaje: ${val('nombre')} · ${vaFuera() ? val('destino') : 'León'}`;

    error.hidden = true;
    boton.disabled = true;
    const texto = boton.textContent;
    boton.textContent = 'Enviando…';
    // Si Web3Forms no contesta en 15 s, se aborta y se ofrece el email.
    const ctrl = new AbortController();
    const reloj = setTimeout(() => ctrl.abort(), 15_000);
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' }, signal: ctrl.signal });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success !== true) throw new Error('envío fallido');
      ok.textContent = `¡Recibido! Te escribo a ${email} en unos días.`;
      ok.hidden = false;
      form.hidden = true;
      ok.focus();
    } catch {
      error.hidden = false;
    } finally {
      clearTimeout(reloj);
      boton.disabled = false;
      boton.textContent = texto;
    }
  });
}
