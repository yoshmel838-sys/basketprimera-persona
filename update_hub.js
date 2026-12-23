const fs = require('fs');
const path = 'C:\\Users\\YOSHMEL\\Downloads\\juego mi carrera basket\\js\\ui\\screens.js';

const content = fs.readFileSync(path, 'utf8');
console.log('File length:', content.length);
const hubStart = content.indexOf('CD.router.register("hub"');
console.log('Hub function starts at:', hubStart);

if (hubStart >= 0) {
  // Find the end of the hub function (next CD.router.register or end of file)
  const nextRegister = content.indexOf('CD.router.register(', hubStart + 1);
  console.log('Next register at:', nextRegister);
  const hubEnd = nextRegister >= 0 ? nextRegister : content.length;
  console.log('Hub function length:', hubEnd - hubStart);
  console.log('Hub function preview:', content.substring(hubStart, hubStart + 200));
}