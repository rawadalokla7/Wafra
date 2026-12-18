import { copyFileSync, mkdirSync } from 'node:fs'
for (const slug of [
  'dashboard',
  'login',
  'signup',
  'account',
  'forgot-password',
  'reset-password',
  'about',
  'privacy',
  'contact',
  'terms',
]) {
  mkdirSync('dist/' + slug, { recursive: true })
  copyFileSync('dist/index.html', 'dist/' + slug + '/index.html')
}
copyFileSync('dist/index.html', 'dist/404.html')
