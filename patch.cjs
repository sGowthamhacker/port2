const fs = require('fs');
const path = require('path');
const p = path.resolve('src/components/Signature.tsx');
let data = fs.readFileSync(p, 'utf8');

data = data.replace(/const pathVariants.*?};/s, '');

data = data.replace(/variants={pathVariants}\s*custom={path\.delay}/s, `initial={{ pathLength: 0, opacity: 1, fillOpacity: 0 }}\n          animate={{ pathLength: 1, opacity: 1, fillOpacity: 1 }}\n          transition={{ pathLength: { type: "tween", ease: "easeInOut", delay: path.delay, duration }, opacity: { type: "tween", delay: path.delay, duration: 0.01 }, fillOpacity: { type: "tween", delay: path.delay + duration * 0.65, duration: Math.min(0.25, duration * 0.35) } }}`);

data = data.replace(/initial="visible"\s*whileInView={inView \? "visible" : undefined}\s*animate={inView \? undefined : "visible"}/s, '');

fs.writeFileSync(p, data);
