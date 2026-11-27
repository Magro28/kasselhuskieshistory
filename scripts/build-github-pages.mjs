import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const output = new URL('../github-pages/', import.meta.url);

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

for (const entry of ['index.html', 'src', 'public', 'recherche']) {
  await cp(new URL(`../${entry}`, import.meta.url), new URL(entry, output), { recursive: true });
}

await writeFile(new URL('.nojekyll', output), '');
await writeFile(new URL('UPLOAD-HINWEIS.txt', output), `GITHUB PAGES\n\n1. Lade den INHALT dieses Ordners in das Stammverzeichnis deines GitHub-Repositories.\n2. Öffne auf GitHub: Settings > Pages.\n3. Wähle unter Build and deployment: Deploy from a branch.\n4. Wähle den Branch main und den Ordner /(root).\n5. Speichern.\n\nDie Seite funktioniert auch unter einer Projektadresse wie:\nhttps://BENUTZERNAME.github.io/REPOSITORY/\n`);

console.log('GitHub-Pages-Ausgabe erstellt: github-pages/');
