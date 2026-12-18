import * as migration_20261214_180244_initial from './20261214_180244_initial';
import * as migration_20261214_202112_scoreboard_tab from './20261214_202112_scoreboard_tab';
import * as migration_20261214_221630_break_tab from './20261214_221630_break_tab';
import * as migration_20261216_154709_library_uploads from './20261216_154709_library_uploads';
import * as migration_20261217_081819_room_logos from './20261217_081819_room_logos';
import * as migration_20261218_081005_theme_images from './20261218_081005_theme_images';

export const migrations = [
  {
    up: migration_20261214_180244_initial.up,
    down: migration_20261214_180244_initial.down,
    name: '20261214_180244_initial',
  },
  {
    up: migration_20261214_202112_scoreboard_tab.up,
    down: migration_20261214_202112_scoreboard_tab.down,
    name: '20261214_202112_scoreboard_tab',
  },
  {
    up: migration_20261214_221630_break_tab.up,
    down: migration_20261214_221630_break_tab.down,
    name: '20261214_221630_break_tab',
  },
  {
    up: migration_20261216_154709_library_uploads.up,
    down: migration_20261216_154709_library_uploads.down,
    name: '20261216_154709_library_uploads',
  },
  {
    up: migration_20261217_081819_room_logos.up,
    down: migration_20261217_081819_room_logos.down,
    name: '20261217_081819_room_logos',
  },
  {
    up: migration_20261218_081005_theme_images.up,
    down: migration_20261218_081005_theme_images.down,
    name: '20261218_081005_theme_images'
  },
];
