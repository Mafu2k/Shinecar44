import * as migration_20261221_221033_initial from './20261221_221033_initial';

export const migrations = [
  {
    up: migration_20261221_221033_initial.up,
    down: migration_20261221_221033_initial.down,
    name: '20261221_221033_initial'
  },
];
