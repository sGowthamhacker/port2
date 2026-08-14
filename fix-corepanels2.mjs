import fs from 'fs';
let code = fs.readFileSync('src/panels/CorePanels.tsx', 'utf-8');

const oldPre = `<span className="text-[#4ade80]">GET</span> <span className="text-zinc-300">/whoami HTTP/1.1</span>{'\\n'}
            <span className="text-[#60a5fa]">Host:</span> <span className="text-zinc-100">your-portfolio.com</span>{'\\n'}
            <span className="text-[#60a5fa]">Role:</span> <span className="text-zinc-100">{dashboardInfo.role}</span>{'\\n'}
            <span className="text-[#60a5fa]">Platforms:</span>{'\\n'}
            <span className="text-[#60a5fa]">Focus:</span>{'\\n'}
            <span className="text-[#60a5fa]">Experience:</span>{'\\n'}
            <span className="text-[#60a5fa]">Location:</span>{'\\n'}
            <span className="text-[#60a5fa]">Availability:</span>{'\\n'}
            <span className="text-[#60a5fa]">Resume:</span>{'\\n'}
            <span className="text-[#60a5fa]">Contact:</span>{'\\n'}
            <span className="text-[#60a5fa]">Status:</span> <span className="text-[#4ade80]">200 OK — Available for Hire</span>`;

const newPre = `<span className="text-[#4ade80]">GET</span> <span className="text-zinc-300">/whoami HTTP/1.1</span>{'\\n'}
            <span className="text-[#60a5fa]">Host:</span> <span className="text-zinc-100">{dashboardInfo.host}</span>{'\\n'}
            <span className="text-[#60a5fa]">Role:</span> <span className="text-zinc-100">{dashboardInfo.role}</span>{'\\n'}
            <span className="text-[#60a5fa]">Platforms:</span> <span className="text-zinc-100">{dashboardInfo.platforms}</span>{'\\n'}
            <span className="text-[#60a5fa]">Focus:</span> <span className="text-zinc-100">{dashboardInfo.focus}</span>{'\\n'}
            <span className="text-[#60a5fa]">Experience:</span> <span className="text-zinc-100">{dashboardInfo.experience}</span>{'\\n'}
            <span className="text-[#60a5fa]">Location:</span> <span className="text-zinc-100">{dashboardInfo.location}</span>{'\\n'}
            <span className="text-[#60a5fa]">Availability:</span> <span className="text-zinc-100">{dashboardInfo.availability}</span>{'\\n'}
            <span className="text-[#60a5fa]">Resume:</span> <span className="text-zinc-100">{dashboardInfo.resume}</span>{'\\n'}
            <span className="text-[#60a5fa]">Contact:</span> <span className="text-zinc-100">{dashboardInfo.contact}</span>{'\\n'}
            <span className="text-[#60a5fa]">Status:</span> <span className="text-[#4ade80]">{dashboardInfo.status}</span>`;

code = code.replace(oldPre, newPre);
fs.writeFileSync('src/panels/CorePanels.tsx', code);
console.log("Updated CorePanels.tsx");
