import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // This must match your GitHub repository name exactly. 
  // e.g. If your repo is https://github.com/username/team-gantt-planner, keep this as is.
  base: '/team-gantt-planner/',
});