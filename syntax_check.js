const fs = require('fs');
const { execSync } = require('child_process');

const files = [
  'js/core/state.js',
  'js/core/save.js',
  'js/career/relations.js',
  'js/career/journal.js',
  'js/ui/components.js',
  'js/ui/screens.js',
  'js/main.js'
];

const basePath = 'C:\\Users\\YOSHMEL\\Downloads\\juego mi carrera basket';

for (const file of files) {
  const fullPath = basePath + '\\' + file;
  try {
    execSync(`node --check "${fullPath}"`, { stdio: 'pipe', timeout: 10000 });
    console.log('✓ ' + file);
  } catch (e) {
    console.log('✗ ' + file + ': ' + e.message);
  }
}

console.log('\nAll syntax checks completed.');