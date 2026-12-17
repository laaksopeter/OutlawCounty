import { build } from 'esbuild'
import fs from 'node:fs'
await build({
  entryPoints: ['src/game.js'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2020',
  outfile: 'docs/game.js',
  legalComments: 'eof',
})
await build({
  entryPoints: ['src/style.css'],
  bundle: true,
  minify: true,
  external: ['./dustwater.webp'],
  loader: { '.woff2': 'dataurl' },
  outfile: 'docs/game.css',
})
const credits = [
  'three',
  'peerjs',
  'peerjs-js-binarypack',
  '@msgpack/msgpack',
  'sdp',
  'eventemitter3',
  'webrtc-adapter',
  '@fontsource/rye',
  '@fontsource/alegreya-sans-sc',
]
fs.writeFileSync(
  'docs/NOTICE.txt',
  credits
    .map(
      (n) =>
        n +
        '\n' +
        fs.readFileSync(
          'node_modules/' + n + '/LICENSE' + (n === 'webrtc-adapter' ? '.md' : ''),
          'utf8',
        ),
    )
    .join('\n\n'),
)
