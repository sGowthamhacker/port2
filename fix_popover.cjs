const fs = require('fs');
const path = 'src/panels/ToolPanels.tsx';
let content = fs.readFileSync(path, 'utf8');

const targetStart = '{/* Desktop Hover Popover (Hidden on mobile) */}';
const targetEnd = '    </motion.div>';

const startIndex = content.indexOf(targetStart);
const endIndex = content.indexOf(targetEnd, startIndex);

if (startIndex === -1 || endIndex === -1) {
    console.error("Could not find targets");
    process.exit(1);
}

const before = content.substring(0, startIndex);
const after = content.substring(endIndex);

const newPopover = `{/* Desktop Hover Popover (Hidden on mobile) */}
      <div className="hidden sm:block absolute top-full left-1/2 -translate-x-1/2 mt-3 w-36 p-3 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible -translate-y-2 group-hover:translate-y-0 transition-all duration-300 z-50 pointer-events-none">
        <div className="flex flex-col gap-1.5 text-center items-center justify-center">
          <h3 className="font-bold text-zinc-100 text-[13px] truncate w-full">{name}</h3>
          <span className="text-[9px] font-mono px-2 py-0.5 bg-orange-500/10 text-orange-400 rounded-full border border-orange-500/20">
            {tech?.exp || 'Active'}
          </span>
          <div className="mt-1 flex flex-col items-center">
            <div className="text-[9px] text-zinc-500 uppercase tracking-widest font-mono mb-0.5">Confidence</div>
            <div className="text-[11px] text-emerald-400 font-medium">{tech?.status || 'Highly Proficient'}</div>
          </div>
        </div>
        {/* Tooltip Arrow */}
        <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-zinc-900 border-t border-l border-zinc-700 rotate-45"></div>
      </div>
`;

fs.writeFileSync(path, before + newPopover + after, 'utf8');
console.log("Fixed popover layout using index slicing");
