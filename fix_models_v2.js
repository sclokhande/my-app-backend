const fs = require('fs');
const path = require('path');

const modelsDir = path.join(__dirname, 'services/user-service/models');

function processDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDir(fullPath);
      continue;
    }
    if (!file.endsWith('.ts')) continue;

    let content = fs.readFileSync(fullPath, 'utf8');
    
    // Replace created_by type
    content = content.replace(/created_by:\s*{\s*type:\s*DataTypes\.STRING/g, 'created_by: { type: DataTypes.INTEGER');
    // Replace updated_by type
    content = content.replace(/updated_by:\s*{\s*type:\s*DataTypes\.STRING/g, 'updated_by: { type: DataTypes.INTEGER');
    // Replace defaultValue: 'system' if missed
    content = content.replace(/defaultValue:\s*'system'/g, 'defaultValue: 2');
    
    fs.writeFileSync(fullPath, content);
  }
}

processDir(modelsDir);
console.log('Models fixed!');
