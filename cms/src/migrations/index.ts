import * as migration_20261221_221033_initial from './20261221_221033_initial';
import * as migration_20261221_225258_realizacje from './20261221_225258_realizacje';
import * as migration_20261221_231437_strona_glowna from './20261221_231437_strona_glowna';
import * as migration_20261221_235200_bloki_nowe from './20261221_235200_bloki_nowe';
import * as migration_20261222_101227_dane_firmy from './20261222_101227_dane_firmy';
import * as migration_20261222_105216_strony_tresci from './20261222_105216_strony_tresci';
import * as migration_20261222_110812_podstrony_uslug from './20261222_110812_podstrony_uslug';
import * as migration_20261222_112358_seo_stron from './20261222_112358_seo_stron';
import * as migration_20261222_114926_podglad_autozapis from './20261222_114926_podglad_autozapis';
import * as migration_20261222_223244_ostatnie_logowanie from './20261222_223244_ostatnie_logowanie';

export const migrations = [
  {
    up: migration_20261221_221033_initial.up,
    down: migration_20261221_221033_initial.down,
    name: '20261221_221033_initial',
  },
  {
    up: migration_20261221_225258_realizacje.up,
    down: migration_20261221_225258_realizacje.down,
    name: '20261221_225258_realizacje',
  },
  {
    up: migration_20261221_231437_strona_glowna.up,
    down: migration_20261221_231437_strona_glowna.down,
    name: '20261221_231437_strona_glowna',
  },
  {
    up: migration_20261221_235200_bloki_nowe.up,
    down: migration_20261221_235200_bloki_nowe.down,
    name: '20261221_235200_bloki_nowe',
  },
  {
    up: migration_20261222_101227_dane_firmy.up,
    down: migration_20261222_101227_dane_firmy.down,
    name: '20261222_101227_dane_firmy',
  },
  {
    up: migration_20261222_105216_strony_tresci.up,
    down: migration_20261222_105216_strony_tresci.down,
    name: '20261222_105216_strony_tresci',
  },
  {
    up: migration_20261222_110812_podstrony_uslug.up,
    down: migration_20261222_110812_podstrony_uslug.down,
    name: '20261222_110812_podstrony_uslug',
  },
  {
    up: migration_20261222_112358_seo_stron.up,
    down: migration_20261222_112358_seo_stron.down,
    name: '20261222_112358_seo_stron',
  },
  {
    up: migration_20261222_114926_podglad_autozapis.up,
    down: migration_20261222_114926_podglad_autozapis.down,
    name: '20261222_114926_podglad_autozapis',
  },
  {
    up: migration_20261222_223244_ostatnie_logowanie.up,
    down: migration_20261222_223244_ostatnie_logowanie.down,
    name: '20261222_223244_ostatnie_logowanie'
  },
];
