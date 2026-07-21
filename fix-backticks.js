const fs = require('fs');
['case-manager.js', 'citizen-shield.js', 'currency-scanner.js', 'threat-engine.js'].forEach(f => {
  let p = 'js/' + f;
  let c = fs.readFileSync(p, 'utf8');
  c = c.split('\\`').join('`');
  fs.writeFileSync(p, c);
  console.log('Fixed', f);
});
