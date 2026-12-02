// Configuración de Vite (servidor de desarrollo y compilación).
import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // rutas relativas: la versión compilada funciona en cualquier carpeta
  server: { port: 5173, open: false },
  // Todo va en un solo archivo JS: no hace falta el código que precarga módulos (y así no hay ningún fetch)
  build: { modulePreload: { polyfill: false } },
});
