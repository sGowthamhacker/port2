import fs from 'fs';
let code = fs.readFileSync('src/panels/CorePanels.tsx', 'utf-8');

const oldCode = `  const siteMapData: Record<string, TreePath> = {
    'about_me': {`;

const newCode = `  const siteMapData = React.useMemo<Record<string, TreePath>>(() => ({
    'about_me': {`;

const oldEnd = `      }))
    }
  };`;

const newEnd = `      }))
    }
  }), [aboutInfo, achievements]);`;

code = code.replace(oldCode, newCode).replace(oldEnd, newEnd);
fs.writeFileSync('src/panels/CorePanels.tsx', code);
console.log("Updated CorePanels.tsx");
