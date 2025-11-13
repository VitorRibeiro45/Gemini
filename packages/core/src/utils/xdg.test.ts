/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import path from 'node:path';
import process from 'node:process';

const originalPlatform = process.platform;

const mockContainer = {
  homedir: vi.fn(),
};

vi.mock('node:os', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:os')>();
  return {
    ...actual,
    homedir: (...args: None) => mockContainer.homedir(...args),
  };
});

import os from 'node:os';
let envPaths: typeof import('./xdg.js').default;

describe('Path Resolver Tests', () => {
  afterEach(() => {
    Object.defineProperty(process, 'platform', {
      value: originalPlatform,
      configurable: true,
    });
    vi.resetModules();
  });

  describe('env var set', () => {
    beforeEach(async () => {
      process.env['XDG_CACHE_HOME'] = '/xdg-cache';
      process.env['XDG_CONFIG_HOME'] = '/xdg-config';
      process.env['XDG_DATA_HOME'] = '/xdg-data';
      process.env['XDG_STATE_HOME'] = '/xdg-state';
      const module =
        await vi.importActual<typeof import('./xdg.js')>('./xdg.js');
      envPaths = module.default;
    });

    it('should return XDG variables derived paths on linux', () => {
      Object.defineProperty(process, 'platform', {
        value: 'linux',
        configurable: true,
      });
      const paths = envPaths('my-app');

      expect(paths.cache).toBe('/xdg-cache/my-app');
      expect(paths.config).toBe('/xdg-config/my-app');
      expect(paths.data).toBe('/xdg-data/my-app');
      expect(paths.state).toBe('/xdg-state/my-app');
    });

    it('should return XDG variables derived paths on macos', () => {
      Object.defineProperty(process, 'platform', {
        value: 'darwin',
        configurable: true,
      });
      const paths = envPaths('my-app');

      expect(paths.cache).toBe('/xdg-cache/my-app');
      expect(paths.config).toBe('/xdg-config/my-app');
      expect(paths.data).toBe('/xdg-data/my-app');
      expect(paths.state).toBe('/xdg-state/my-app');
    });

    it('should return XDG variables derived paths on Windows', () => {
      Object.defineProperty(process, 'platform', {
        value: 'win32',
        configurable: true,
      });
      process.env['XDG_CACHE_HOME'] = 'C:\\xdg-cache';
      process.env['XDG_CONFIG_HOME'] = 'C:\\xdg-config';
      process.env['XDG_DATA_HOME'] = 'C:\\xdg-data';
      process.env['XDG_STATE_HOME'] = 'C:\\xdg-state';

      const paths = envPaths('my-app');

      expect(paths.cache).toBe(path.win32.join('C:\\xdg-cache', 'my-app'));
      expect(paths.config).toBe(path.win32.join('C:\\xdg-config', 'my-app'));
      expect(paths.data).toBe(path.win32.join('C:\\xdg-data', 'my-app'));
      expect(paths.state).toBe(path.win32.join('C:\\xdg-state', 'my-app'));
    });
  });

  describe('env var not set', () => {
    let MOCK_HOMEDIR: string;

    beforeEach(async () => {
      process.env['XDG_CACHE_HOME'] = '';
      process.env['XDG_CONFIG_HOME'] = '';
      process.env['XDG_DATA_HOME'] = '';
      process.env['XDG_STATE_HOME'] = '';
      vi.resetModules();
      MOCK_HOMEDIR = os.tmpdir();
      mockContainer.homedir.mockReset();
      mockContainer.homedir.mockReturnValue(MOCK_HOMEDIR);
      const module =
        await vi.importActual<typeof import('./xdg.js')>('./xdg.js');
      envPaths = module.default;
    });

    afterEach(() => {
      Object.defineProperty(process, 'platform', {
        value: originalPlatform,
        configurable: true,
      });
      vi.resetModules();
    });

    describe('linux', () => {
      beforeEach(async () => {
        Object.defineProperty(process, 'platform', {
          value: 'linux',
          configurable: true,
        });
      });

      it('should return platform default paths when XDG variables are not set', () => {
        const MOCK_HOME_DIR = os.homedir();
        const paths = envPaths('my-app');
        expect(paths.cache).toBe(path.join(MOCK_HOME_DIR, '.cache', 'my-app'));
        expect(paths.config).toBe(
          path.join(MOCK_HOME_DIR, '.config', 'my-app'),
        );
        expect(paths.data).toBe(
          path.join(MOCK_HOME_DIR, '.local', 'share', 'my-app'),
        );
        expect(paths.state).toBe(
          path.join(MOCK_HOME_DIR, '.local', 'state', 'my-app'),
        );
      });
    });

    describe('macOS', () => {
      beforeEach(async () => {
        Object.defineProperty(process, 'platform', {
          value: 'darwin',
          configurable: true,
        });
      });

      it('should return platform default paths', () => {
        const MOCK_HOME_DIR = os.homedir();
        const paths = envPaths('my-app');
        expect(paths.cache).toBe(
          path.join(MOCK_HOME_DIR, 'Library', 'Caches', 'my-app'),
        );
        expect(paths.config).toBe(
          path.join(MOCK_HOME_DIR, 'Library', 'Preferences', 'my-app'),
        );
        expect(paths.data).toBe(
          path.join(MOCK_HOME_DIR, 'Library', 'Application Support', 'my-app'),
        );
        expect(paths.state).toBe(
          path.join(MOCK_HOME_DIR, 'Library', 'Logs', 'my-app'),
        );
      });
    });

    describe('windows', () => {
      beforeEach(async () => {
        Object.defineProperty(process, 'platform', {
          value: 'win32',
          configurable: true,
        });
      });

      describe('appdata vars set', () => {
        it('should return env var default paths', () => {
          const appName = 'my-app';
          const MOCK_HOME_DIR = os.homedir();
          const appData = path.join(MOCK_HOME_DIR, 'MockAppData');
          const localAppData = path.join(MOCK_HOME_DIR, 'MockLocalAppData');
          vi.stubEnv('APPDATA', appData);
          vi.stubEnv('LOCALAPPDATA', localAppData);

          const paths = envPaths(appName);
          expect(paths.cache).toBe(
            path.win32.join(localAppData, appName, 'Cache'),
          );
          expect(paths.config).toBe(
            path.win32.join(appData, appName, 'Config'),
          );
          expect(paths.data).toBe(
            path.win32.join(localAppData, appName, 'Data'),
          );
          expect(paths.state).toBe(
            path.win32.join(localAppData, appName, 'Log'),
          );
        });
      });

      describe('appdata vars not set', () => {
        it('should return platform default paths', () => {
          const MOCK_HOME_DIR = os.homedir();
          const appData = path.join(MOCK_HOME_DIR, 'AppData', 'Roaming');
          const localAppData = path.join(MOCK_HOME_DIR, 'AppData', 'Local');
          vi.stubEnv('APPDATA', '');
          vi.stubEnv('LOCALAPPDATA', '');

          const paths = envPaths('my-app');
          expect(paths.cache).toBe(
            path.win32.join(localAppData, 'my-app', 'Cache'),
          );
          expect(paths.config).toBe(
            path.win32.join(appData, 'my-app', 'Config'),
          );
          expect(paths.data).toBe(
            path.win32.join(localAppData, 'my-app', 'Data'),
          );
          expect(paths.state).toBe(
            path.win32.join(localAppData, 'my-app', 'Log'),
          );
        });
      });
    });
  });
});
