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
    return XLSX.utils.sheet_to_json(book.Sheets[sheet], { defval: '' });
  },
});

      return config;
    },
  },
});