import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Custom Vite plugin to ensure both `ImagenesPrologo/` and `assets/`
 * in the repository root are served cleanly in dev (without 404s on UTF-8 / spaces)
 * and copied intact into `dist/` on `npm run build`.
 */
function scanAudioFolder(rootDir) {
  const result = { bgm: {}, sfx: {} };
  const allowedExts = ['.wav', '.mp3', '.ogg'];

  // Map `parry_success` strictly to our copyright-free 1,128ms original WAV
  const origParryWav = path.resolve(
    rootDir,
    'assets',
    'audio',
    'sfx',
    'parry_vellocino_aeterna.wav'
  );
  if (fs.existsSync(origParryWav)) {
    result.sfx.parry_success = './assets/audio/sfx/parry_vellocino_aeterna.wav';
  }

  for (const sub of ['bgm', 'sfx']) {
    const dir = path.resolve(rootDir, 'assets', 'audio', sub);
    if (fs.existsSync(dir)) {
      for (const entry of fs.readdirSync(dir)) {
        const ext = path.extname(entry).toLowerCase();
        if (allowedExts.includes(ext)) {
          const key = path.basename(entry, ext);
          // Prefer .wav > .mp3 > .ogg if multiple formats exist for same key
          if (!result[sub][key] || ext === '.wav') {
            result[sub][key] = `./assets/audio/${sub}/${encodeURIComponent(entry)}`;
          }
        }
      }
    }
  }
  return result;
}

function copyRootStaticFolders(folders) {
  return {
    name: 'copy-root-static-folders',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url) return next();
        const cleanUrl = decodeURIComponent(req.url.split('?')[0]);
        if (cleanUrl === '/assets/audio/manifest-probe.json') {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify(scanAudioFolder(process.cwd())));
          return;
        }
        for (const folder of folders) {
          if (cleanUrl.startsWith(`/${folder}/`)) {
            const filePath = path.resolve(process.cwd(), cleanUrl.slice(1));
            if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
              const ext = path.extname(filePath).toLowerCase();
              const mimeMap = {
                '.jpg': 'image/jpeg',
                '.jpeg': 'image/jpeg',
                '.png': 'image/png',
                '.gif': 'image/gif',
                '.webp': 'image/webp',
                '.mp3': 'audio/mpeg',
                '.wav': 'audio/wav',
                '.ogg': 'audio/ogg',
                '.md': 'text/markdown; charset=utf-8',
              };
              if (mimeMap[ext]) {
                res.setHeader('Content-Type', mimeMap[ext]);
              }
              res.setHeader('Cache-Control', 'no-cache');
              fs.createReadStream(filePath).pipe(res);
              return;
            }
          }
        }
        next();
      });
    },
    closeBundle() {
      const outDir = path.resolve(process.cwd(), 'dist');
      for (const folder of folders) {
        const srcDir = path.resolve(process.cwd(), folder);
        const destDir = path.resolve(outDir, folder);
        if (fs.existsSync(srcDir)) {
          fs.cpSync(srcDir, destDir, {
            recursive: true,
            // Exclude copyrighted reference MP3, raw source sheets and dev preview contact sheets from production builds
            filter: (src) => {
              const name = path.basename(src);
              return name !== 'Parry_Vellocino.mp3' && !name.startsWith('preview_') && name !== 'sources';
            },
          });
        }
      }
      const audioOutDir = path.resolve(outDir, 'assets', 'audio');
      fs.mkdirSync(audioOutDir, { recursive: true });
      fs.writeFileSync(
        path.resolve(audioOutDir, 'manifest-probe.json'),
        JSON.stringify(scanAudioFolder(process.cwd()), null, 2),
        'utf-8'
      );
    },
  };
}

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [copyRootStaticFolders(['ImagenesPrologo', 'assets'])],
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
    target: 'es2020',
  },
  server: {
    port: 5173,
    open: false,
  },
});
