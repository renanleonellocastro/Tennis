// The settings of a service under test.
import { loadConfig } from '../../src/config/config.js';

export const TEST_SECRET = 'a test secret that is long enough for the service';

export function testConfig(extra = {}) {
  return loadConfig({ TENNIS_STATS_SECRET: TEST_SECRET, TENNIS_STATS_BASE_URL: 'http://localhost:8080', ...extra });
}
