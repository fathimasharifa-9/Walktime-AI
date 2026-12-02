// Real photographs from Wikimedia Commons (hotlinked; attribution required by
// their licences and shown in the UI via <PhotoCredit />).
const COMMONS = 'https://thumb.wikimedia.org/wikipedia/commons/thumb';

const make = (path, file, credit) => ({
  // Wikimedia serves standard thumbnail widths (e.g. 960, 1280, 1920).
  src: (width = 1280) => `${COMMONS}/${path}/${file}/${width}px-${file}`,
  ...credit,
});

export const PHOTOS = {
  'hampi-virupaksha': make('b/b9', 'Complex_of_Virupaksha_Temple%2C_Hampi_%2804%29.jpg', {
    alt: 'The Virupaksha temple complex at Hampi, with its tall gopuram',
    author: 'iMahesh',
    license: 'CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Complex_of_Virupaksha_Temple,_Hampi_(04).jpg',
  }),
  'badami-caves': make('6/6a', 'N-KA-D115_N-KA-D116_Badami_Fort_Temple_Lake_View_From_Cave.jpg', {
    alt: 'Agastya lake and the red sandstone cliffs of Badami, seen from inside a cave',
    author: 'Jmadhu',
    license: 'CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:N-KA-D115_N-KA-D116_Badami_Fort_Temple_Lake_View_From_Cave.jpg',
  }),
  'belur-chennakeshava': make('0/0a', 'The_Courtyard_of_Chennakesava_Temple_-_Belur.jpg', {
    alt: 'The courtyard of the Chennakeshava temple at Belur',
    author: 'Bikashrd',
    license: 'CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:The_Courtyard_of_Chennakesava_Temple_-_Belur.jpg',
  }),
  'mysore-palace': make('a/a4', 'Mysore_Palace_Morning.jpg', {
    alt: 'The front facade of Mysore Palace in the morning',
    author: 'Muhammad Mahdi Karim',
    license: 'GFDL 1.2',
    page: 'https://commons.wikimedia.org/wiki/File:Mysore_Palace_Morning.jpg',
  }),
  'gol-gumbaz': make('0/08', 'Gol_Gumbaz_-4%2C_Bijapur%2C_Karnataka.jpg', {
    alt: 'Gol Gumbaz in Vijayapura, with its great dome and corner towers',
    author: 'Mukul Banerjee',
    license: 'CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Gol_Gumbaz_-4,_Bijapur,_Karnataka.jpg',
  }),
};

export const photoFor = (id) => PHOTOS[id];
