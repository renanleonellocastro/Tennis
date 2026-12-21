// Writes a consistent copy of the database to the given file, for restic to back up: node src/cli/backup.js <file>.
import { backupDatabase, openDatabase } from '../adapters/persistence/database.js';
import { loadConfig } from '../config/config.js';

const [target] = process.argv.slice(2);
if (!target) {
  console.error('usage: node src/cli/backup.js <target file>');
  process.exit(2);
}
const database = openDatabase(loadConfig(process.env).databasePath);
backupDatabase(database, target);
database.close();
