// Comprobaciones antes de publicar. Construye con el contenido de prueba para que
// los tests no dependan del contenido real; al final valida también el build real.
import { execSync } from 'node:child_process';

const fx = { ...process.env, GT_CONTENIDO: './tests/fixtures/contenido', PUBLIC_WEB3FORMS_KEY: 'clave-de-prueba' };
const paso = (titulo, cmd, env = process.env) => {
  console.log(`\n▶ ${titulo}`);
  execSync(cmd, { stdio: 'inherit', env });
};

paso('Tipos (astro check)', 'npx astro check', fx);
paso('Pruebas unitarias', 'npx vitest run', fx);
paso('Build con contenido de prueba', 'npx astro build', fx);
paso('Enlaces rotos', 'npx linkinator dist --config linkinator.config.json', fx);
paso('Lighthouse (móvil)', 'npx lhci autorun', fx);
paso('Pruebas de navegador', 'npx playwright test', fx);
paso('Build con el contenido real', 'npx astro build');
console.log('\n✔ Todo en verde');
