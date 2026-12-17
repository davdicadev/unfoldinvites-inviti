/** Demo di ogni collezione, relative a config.demoBase. */
export type Product = 'invito' | 'std' | 'popup';

export const collections: Record<string, { tint: string; demos: Record<Product, string> }> = {
  madreperla: {
    tint: '#EEE6DA',
    demos: {
      invito: 'invito-madreperla.html',
      std: 'save-the-date-madreperla.html',
      popup: 'pop-up-madreperla.html',
    },
  },
  santorini: {
    tint: '#E3ECF4',
    demos: {
      invito: 'invito-santorini.html',
      std: 'santorini/prototipo-save-the-date.html',
      popup: 'santorini/prototipo-popup.html',
    },
  },
  zagara: {
    tint: '#F5EDE0',
    demos: {
      invito: 'invito-zagara.html',
      std: 'save-the-date-zagara.html',
      popup: 'pop-up-zagara.html',
    },
  },
};

/** Demo in inglese, dove esistono; le altre restano in italiano. */
const demosEn: Record<string, Partial<Record<Product, string>>> = {
  madreperla: { invito: 'invito-madreperla-en.html', std: 'save-the-date-madreperla-en.html', popup: 'pop-up-madreperla-en.html' },
  santorini: { invito: 'invito-santorini-en.html' },
  zagara: { invito: 'invito-zagara-en.html', std: 'save-the-date-zagara-en.html', popup: 'pop-up-zagara-en.html' },
};

export function demoPath(id: string, product: Product, lang: 'it' | 'en'): string {
  return (lang === 'en' && demosEn[id]?.[product]) || collections[id].demos[product];
}
