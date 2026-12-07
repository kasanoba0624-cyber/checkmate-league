// client/ → public/index.html 한 파일로 묶는다 (글꼴은 쓰는 글자만)
import { build } from 'esbuild'; import fs from 'fs';
const r = await build({ entryPoints: ['client/main.js'], bundle: true, minify: !process.argv.includes('--dev'), write: false, outdir: 'out', target: 'es2020', format: 'iife', legalComments: 'none' });
const js = r.outputFiles.find((f) => f.path.endsWith('.js')).text.replace(/<\/script/g, '<\\/script'), css0 = r.outputFiles.find((f) => f.path.endsWith('.css')).text; let font = ''; try { font = `@font-face{font-family:Jua;src:url(data:font/woff2;base64,${fs.readFileSync('client/jua.woff2').toString('base64')}) format('woff2');font-display:swap}`; } catch {}
const make = (pre) => fs.readFileSync('client/index.html', 'utf8').replace('/*CSS*/', () => font + css0).replace('/*PRE*/', () => pre).replace('/*JS*/', () => js);
fs.mkdirSync('public', { recursive: true }); fs.writeFileSync('public/index.html', make('')); fs.mkdirSync('dist', { recursive: true }); fs.writeFileSync('dist/artifact.html', make('window.CML_OFFLINE=1')); console.log('public/index.html', (fs.statSync('public/index.html').size / 1024 | 0) + 'KB');
