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
