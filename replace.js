const fs = require('fs');
const path = require('path');

function replaceInFile(filePath) {
    if (filePath.endsWith('.png') || filePath.endsWith('.jpg') || filePath.endsWith('.jpeg') || filePath.endsWith('.gif') || filePath.endsWith('.webp') || filePath.endsWith('.ico') || filePath.endsWith('.svg') || filePath.endsWith('.lock') || filePath.endsWith('.exe')) return;
    try {
        let content = fs.readFileSync(filePath, 'utf8');
        let newContent = content
            .replace(/Hudson Row/g, 'Clothography')
            .replace(/HUDSON ROW/g, 'CLOTHOGRAPHY')
            .replace(/HudsonRow/g, 'Clothography')
            .replace(/hudsonrow/g, 'clothography')
            .replace(/hudson row/g, 'clothography')
            .replace(/Hudson row/g, 'Clothography')
            .replace(/HUDSON_ROW/g, 'CLOTHOGRAPHY')
            .replace(/hudson_row/g, 'clothography');

        if (content !== newContent) {
            fs.writeFileSync(filePath, newContent, 'utf8');
            console.log(`Updated ${filePath}`);
        }
    } catch (e) {
        console.error(`Error reading/writing ${filePath}`, e);
    }
}

function traverseDir(dir) {
    fs.readdirSync(dir).forEach(file => {
        let fullPath = path.join(dir, file);
        if (fs.lstatSync(fullPath).isDirectory()) {
            if (file !== 'node_modules' && file !== '.git' && file !== 'dist' && file !== 'build') {
                traverseDir(fullPath);
            }
        } else {
            replaceInFile(fullPath);
        }
    });
}

traverseDir(path.join(__dirname, 'Frontend'));
traverseDir(path.join(__dirname, 'Backend'));
traverseDir(path.join(__dirname, 'README.md'));
console.log('Replacement complete.');
