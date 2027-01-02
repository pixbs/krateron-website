import * as migration_20270102_001449_first from './20270102_001449_first';

export const migrations = [
  {
    up: migration_20270102_001449_first.up,
    down: migration_20270102_001449_first.down,
    name: '20270102_001449_first'
  },
];
