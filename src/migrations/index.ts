import * as migration_20270102_015919_first from './20270102_015919_first';
import * as migration_20270102_041019_range from './20270102_041019_range';

export const migrations = [
  {
    up: migration_20270102_015919_first.up,
    down: migration_20270102_015919_first.down,
    name: '20270102_015919_first',
  },
  {
    up: migration_20270102_041019_range.up,
    down: migration_20270102_041019_range.down,
    name: '20270102_041019_range'
  },
];
