import fs from 'fs';
let code = fs.readFileSync('src/panels/AdminPanel.tsx', 'utf-8');

code = code.replace(
  `      case 'education':
        return (
          <>
            {renderArrayEditor('formalLines', "", true)}
            {renderArrayEditor('selfLines', "", true)}
            {renderArrayEditor('experience', { time: '', tool: '', entry: '', status: '200 OK', detail: '' })}
          </>
        );`,
  `      case 'education':
        return (
          <>
            {renderArrayEditor('educationList', { degree: '', institution: '', timeline: '', score: '' })}
            {renderArrayEditor('experience', { time: '', tool: '', entry: '', status: '200 OK', detail: '' })}
          </>
        );`
);

fs.writeFileSync('src/panels/AdminPanel.tsx', code);
