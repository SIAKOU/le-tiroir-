import { unzipSync } from 'fflate';
import { buildArchive } from '../archive';

const encodeur = new TextEncoder();
const decodeur = new TextDecoder();

test('produit une archive lisible contenant les fichiers donnés', () => {
  const archive = buildArchive([
    { chemin: 'elements.csv', octets: encodeur.encode('Titre;Type\n') },
    { chemin: 'documents/page-1.jpg', octets: new Uint8Array([1, 2, 3]) },
  ]);

  const contenu = unzipSync(archive);
  expect(Object.keys(contenu).sort()).toEqual(['documents/page-1.jpg', 'elements.csv']);
  expect(decodeur.decode(contenu['elements.csv'])).toBe('Titre;Type\n');
  expect(Array.from(contenu['documents/page-1.jpg'])).toEqual([1, 2, 3]);
});

test('une archive vide reste une archive valide', () => {
  const contenu = unzipSync(buildArchive([]));
  expect(Object.keys(contenu)).toEqual([]);
});
