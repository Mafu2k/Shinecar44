import * as migration_20261221_221033_initial from './20261221_221033_initial';
import * as migration_20261221_225258_realizacje from './20261221_225258_realizacje';
import * as migration_20261221_231437_strona_glowna from './20261221_231437_strona_glowna';
import * as migration_20261221_235200_bloki_nowe from './20261221_235200_bloki_nowe';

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
    name: '20261221_235200_bloki_nowe'
  },
];
