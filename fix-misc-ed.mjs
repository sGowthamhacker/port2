import fs from 'fs';
let code = fs.readFileSync('src/panels/MiscPanels.tsx', 'utf-8');

const oldLinesMatch = code.match(/const diffLines = \[\s*\{[\s\S]*?\];/);
if (oldLinesMatch) {
  const newLogic = `
  const diffLines = React.useMemo(() => {
    let lines = [];
    let lineCounter = 1;
    
    // Header
    lines.push({ lNum: lineCounter, rNum: lineCounter, lType: 'ctx', rType: 'ctx', lCode: 'candidate: ' + (dashboardInfo?.name || '[Your Name]'), rCode: 'candidate: ' + (dashboardInfo?.name || '[Your Name]') });
    lineCounter++;
    lines.push({ lNum: lineCounter, rNum: lineCounter, lType: 'del', rType: 'add', lCode: 'status: Student', rCode: 'status: ' + (dashboardInfo?.role || 'Security Researcher') });
    lineCounter++;
    
    // Experiences (added)
    if (experiences && experiences.length > 0) {
      lines.push({ lNum: null, rNum: lineCounter++, lType: 'emp', rType: 'add', lCode: '', rCode: 'experience:' });
      experiences.forEach(exp => {
        lines.push({ lNum: null, rNum: lineCounter++, lType: 'emp', rType: 'add', lCode: '', rCode: '  - role: ' + exp.role });
        lines.push({ lNum: null, rNum: lineCounter++, lType: 'emp', rType: 'add', lCode: '', rCode: '    org: ' + exp.company });
        lines.push({ lNum: null, rNum: lineCounter++, lType: 'emp', rType: 'add', lCode: '', rCode: '    timeline: ' + exp.period });
      });
    }

    // Education (context - unchanged between commits)
    if (educationList && educationList.length > 0) {
      let lLine = 3;
      lines.push({ lNum: lLine++, rNum: lineCounter++, lType: 'ctx', rType: 'ctx', lCode: 'education:', rCode: 'education:' });
      educationList.forEach(ed => {
        lines.push({ lNum: lLine++, rNum: lineCounter++, lType: 'ctx', rType: 'ctx', lCode: '  - degree: ' + ed.degree, rCode: '  - degree: ' + ed.degree });
        lines.push({ lNum: lLine++, rNum: lineCounter++, lType: 'ctx', rType: 'ctx', lCode: '    institution: ' + ed.institution, rCode: '    institution: ' + ed.institution });
        lines.push({ lNum: lLine++, rNum: lineCounter++, lType: 'ctx', rType: 'ctx', lCode: '    timeline: ' + ed.timeline, rCode: '    timeline: ' + ed.timeline });
        lines.push({ lNum: lLine++, rNum: lineCounter++, lType: 'ctx', rType: 'ctx', lCode: '    ' + ed.score, rCode: '    ' + ed.score });
      });
    }

    return lines;
  }, [dashboardInfo, experiences, educationList]);
`;

  code = code.replace(oldLinesMatch[0], newLogic);

  // We also need to add 'dashboardInfo', 'experiences', 'educationList' to the useData destructuring.
  code = code.replace(/const \{ data: \{ formalLines, selfLines, experience \} \} = useData\(\);/, 
    "const { data: { dashboardInfo, experiences, educationList } } = useData();");

  fs.writeFileSync('src/panels/MiscPanels.tsx', code);
  console.log("Updated MiscPanels.tsx");
} else {
  console.log("Could not find diffLines block.");
}
