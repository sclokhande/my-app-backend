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
    if (!(file.includes('User') || file.includes('GlobalUser'))) continue;

    let content = fs.readFileSync(fullPath, 'utf8');
    
    // Add fields before is_deleted or timestamps
    if (!content.includes('login_attempts')) {
      const fieldBlock = `  login_attempts: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  lock_until: {
    type: DataTypes.DATE,
    allowNull: true
  },
  is_deleted:`;
      content = content.replace('is_deleted:', fieldBlock);
      fs.writeFileSync(fullPath, content);
      console.log(`Updated ${file}`);
    }
  }
}

processDir(modelsDir);
console.log('Models updated with lockout fields!');
