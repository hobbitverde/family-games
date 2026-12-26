// AJ's spelling words, English and Spanish. The phone says each word out loud;
// words with a picture also work on phones without a voice. tier: 1 = up to 4 letters, 2 = 5-6, 3 = 7+.
export const tierOf = (word) => { const n = [...word].length; return n <= 4 ? 1 : n <= 6 ? 2 : 3; };

const EN = [
  ['sun', 'i_sun'], ['cat', 'i_cat'], ['dog', 'i_dog'], ['house', 'i_house'], ['moon', 'i_moon'], ['tree', 'i_tree'],
  ['fish', 'i_fish'], ['apple', 'i_apple'], ['book', 'i_book'], ['milk', 'i_milk'], ['shoe', 'i_shoe'], ['bird', 'i_bird'],
  ['bread', 'i_bread'], ['flower', 'i_flower'], ['heart', 'heart'], ['ball', 'ball'], ['car', 'car'], ['star', 'star'],
  ['butterfly', 'i_butterfly'], ['pencil', 'i_pencil'], ['lock', 'i_lock'], ['egg', 'i_egg'], ['cake', 'i_cake'], ['hat', 'i_hat'],
  ['key', 'i_key'], ['cup', 'i_cup'], ['boat', 'i_boat'], ['frog', 'i_frog'], ['bee', 'i_bee'], ['cloud', 'i_cloud'],
  ['clock', 'i_clock'], ['kite', 'i_kite'], ['duck', 'i_duck'], ['lemon', 'i_lemon'], ['grapes', 'i_grapes'], ['bell', 'i_bell'],
  ['rainbow', 'i_rainbow'], ['trophy', 'i_trophy'], ['music', 'i_note'], ['medal', 'i_medal'],
  ['school'], ['water'], ['happy'], ['friend'], ['family'], ['sister'], ['brother'], ['mother'], ['father'], ['garden'],
  ['window'], ['chair'], ['table'], ['green'], ['yellow'], ['purple'], ['orange'], ['summer'], ['winter'], ['dance'], ['jump'],
];
const ES = [
  ['sol', 'i_sun'], ['gato', 'i_cat'], ['perro', 'i_dog'], ['casa', 'i_house'], ['luna', 'i_moon'], ['árbol', 'i_tree'],
  ['pez', 'i_fish'], ['manzana', 'i_apple'], ['libro', 'i_book'], ['leche', 'i_milk'], ['zapato', 'i_shoe'], ['pájaro', 'i_bird'],
  ['pan', 'i_bread'], ['flor', 'i_flower'], ['corazón', 'heart'], ['pelota', 'ball'], ['piña', 'i_pineapple'], ['coche', 'car'],
  ['estrella', 'star'], ['mariposa', 'i_butterfly'], ['lápiz', 'i_pencil'], ['candado', 'i_lock'], ['huevo', 'i_egg'], ['pastel', 'i_cake'],
  ['sombrero', 'i_hat'], ['llave', 'i_key'], ['taza', 'i_cup'], ['barco', 'i_boat'], ['rana', 'i_frog'], ['abeja', 'i_bee'],
  ['nube', 'i_cloud'], ['reloj', 'i_clock'], ['papalote', 'i_kite'], ['pato', 'i_duck'], ['limón', 'i_lemon'], ['uvas', 'i_grapes'],
  ['campana', 'i_bell'], ['arcoíris', 'i_rainbow'], ['trofeo', 'i_trophy'], ['música', 'i_note'], ['medalla', 'i_medal'],
  ['escuela'], ['agua'], ['feliz'], ['amigo'], ['familia'], ['hermana'], ['hermano'], ['mamá'], ['papá'], ['jardín'],
  ['ventana'], ['silla'], ['mesa'], ['verde'], ['amarillo'], ['morado'], ['naranja'], ['verano'], ['invierno'], ['baile'],
];
const mk = (lang) => ([word, icon]) => ({ word, lang, tier: tierOf(word), ...(icon ? { icon } : {}) });
export const WORDS = [...EN.map(mk('en')), ...ES.map(mk('es'))];
