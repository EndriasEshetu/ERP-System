import dotenv from 'dotenv';
import path from 'path';

// Load monorepo root .env if present (does not override already-set CI env vars)
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const rawTestUrl = process.env.TEST_DATABASE_URL?.trim();
if (!rawTestUrl) {
  throw new Error('TEST_DATABASE_URL is required to run API integration tests.');
}

const finalTestUrl = new URL(rawTestUrl);
finalTestUrl.pathname = '/erp_test_fresh';

if (finalTestUrl.hostname.includes('ep-ancient-fire-bc7l3hac')) {
  throw new Error('Refusing to run tests against protected host ep-ancient-fire-bc7l3hac.');
}

const rawMainUrl = process.env.DATABASE_URL?.trim();
if (rawMainUrl) {
  const mainUrl = new URL(rawMainUrl);
  const sameTarget =
    mainUrl.hostname.toLowerCase() === finalTestUrl.hostname.toLowerCase() &&
    (mainUrl.port || '5432') === (finalTestUrl.port || '5432') &&
    mainUrl.pathname === finalTestUrl.pathname;

  if (sameTarget) {
    throw new Error(
      'Refusing to run tests: final TEST_DATABASE_URL (erp_test_fresh) matches DATABASE_URL.'
    );
  }
}

process.env.DATABASE_URL = finalTestUrl.toString();
process.env.DIRECT_URL = finalTestUrl.toString();
