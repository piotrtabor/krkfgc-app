import * as migration_20261214_180244_initial from './20261214_180244_initial';

export const migrations = [
  {
    up: migration_20261214_180244_initial.up,
    down: migration_20261214_180244_initial.down,
    name: '20261214_180244_initial'
  },
];
