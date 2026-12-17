/** Demo di ogni collezione, relative a config.demoBase. Le tinte dei telefoni sono in global.css ([data-tint]). */
export type Product = 'invito' | 'std' | 'popup';

export const collections: Record<string, { demos: Record<Product, string> }> = {
  madreperla: {
    demos: {
      invito: 'invito-madreperla.html',
      std: 'save-the-date-madreperla.html',
      popup: 'pop-up-madreperla.html',
    },
  },
  santorini: {
    demos: {
      invito: 'invito-santorini.html',
      std: 'santorini/prototipo-save-the-date.html',
      popup: 'santorini/prototipo-popup.html',
    },
  },
  zagara: {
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
