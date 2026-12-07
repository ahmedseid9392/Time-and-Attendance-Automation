const { defineConfig } = require('cypress');
const XLSX = require('xlsx');

module.exports = defineConfig({
  reporter: 'cypress-mochawesome-reporter',
  e2e: {
    baseUrl: 'http://localhost:8080',
    defaultCommandTimeout: 10000,
    setupNodeEvents(on, config) {
      require('cypress-mochawesome-reporter/plugin')(on);
      on('task', {
        readExcel({ file, sheet }) {
          const book = XLSX.readFile(file);
          const targetSheet = book.Sheets[sheet];
          if (!targetSheet) {
            throw new Error(
              `Sheet "${sheet}" not found in "${file}". Available sheets: ${book.SheetNames.join(', ')}`,
            );
          }
          return XLSX.utils.sheet_to_json(targetSheet, { defval: '' });
        },
      });

      return config;
    },
  },
});