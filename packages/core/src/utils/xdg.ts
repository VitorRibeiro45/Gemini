/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import path from 'node:path';
import os from 'node:os';
import process from 'node:process';

const { env } = process;

export type EnvPaths = {
  cache: string;
  config: string;
  data: string;
  state: string;
};

const getPaths = (
  name: string,
  basePaths: {
    cache: string;
    config: string;
    data: string;
    state: string;
  },
): EnvPaths => ({
  cache: path.join(env['XDG_CACHE_HOME'] || basePaths.cache, name),
  config: path.join(env['XDG_CONFIG_HOME'] || basePaths.config, name),
  data: path.join(env['XDG_DATA_HOME'] || basePaths.data, name),
  state: path.join(env['XDG_STATE_HOME'] || basePaths.state, name),
});

// https://specifications.freedesktop.org/basedir-spec/basedir-spec-latest.html
const linux = (name: string): EnvPaths => {
  const homedir = os.homedir();
  return getPaths(name, {
    cache: path.join(homedir, '.cache'),
    config: path.join(homedir, '.config'),
    data: path.join(homedir, '.local', 'share'),
    state: path.join(homedir, '.local', 'state'),
  });
};

const macos = (name: string): EnvPaths => {
  const homedir = os.homedir();
  const library = path.join(homedir, 'Library');
  return getPaths(name, {
    cache: path.join(library, 'Caches'),
    config: path.join(library, 'Preferences'),
    data: path.join(library, 'Application Support'),
    state: path.join(library, 'Logs'),
  });
};

const windows = (name: string): EnvPaths => {
  const homedir = os.homedir();
  const appData =
    env['APPDATA'] || path.win32.join(homedir, 'AppData', 'Roaming');
  const localAppData =
    env['LOCALAPPDATA'] || path.win32.join(homedir, 'AppData', 'Local');
  return {
    cache: env['XDG_CACHE_HOME']
      ? path.win32.join(env['XDG_CACHE_HOME'], name)
      : path.win32.join(localAppData, name, 'Cache'),
    config: env['XDG_CONFIG_HOME']
      ? path.win32.join(env['XDG_CONFIG_HOME'], name)
      : path.win32.join(appData, name, 'Config'),
    data: env['XDG_DATA_HOME']
      ? path.win32.join(env['XDG_DATA_HOME'], name)
      : path.win32.join(localAppData, name, 'Data'),
    state: env['XDG_STATE_HOME']
      ? path.win32.join(env['XDG_STATE_HOME'], name)
      : path.win32.join(localAppData, name, 'Log'),
  };
};

export default function envPaths(name: string) {
  if (typeof name !== 'string') {
    throw new TypeError(`Expected a string, got ${typeof name}`);
  }

  if (process.platform === 'darwin') {
    return macos(name);
  }

  if (process.platform === 'linux') {
    return linux(name);
  }

  if (process.platform === 'win32') {
    return windows(name);
  }

  throw new TypeError(`Expected one of 'darwin', 'linux', 'win32'`);
}
