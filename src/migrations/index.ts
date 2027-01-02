import * as migration_20270102_015919_first from './20270102_015919_first';

export const migrations = [
  {
    up: migration_20270102_015919_first.up,
    down: migration_20270102_015919_first.down,
    name: '20270102_015919_first'
  },
];
