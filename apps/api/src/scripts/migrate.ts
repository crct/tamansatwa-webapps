import { closeDatabaseBundle, getDatabaseBundle, runMigrations } from '../infra/database.js';
import { getLogger } from '../infra/logger.js';

const logger = getLogger();
const { sqlite } = getDatabaseBundle();
const applied = runMigrations(sqlite);
logger.info({ applied }, 'Database migrations finished');
closeDatabaseBundle();
