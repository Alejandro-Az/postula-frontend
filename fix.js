import fs from 'fs';
let code = fs.readFileSync('src/pages/RolesPage.tsx', 'utf8');
code = code.replace(/import \{ useDebouncedValue \} from '@\/lib\/hooks\/useDebouncedValue';\r?\n/, '');
code = code.replace(/const prevDebouncedRef = useRef\(debouncedSearchQuery\);\r?\n\s+useEffect\(\(\) => \{\r?\n\s+if \(prevDebouncedRef\.current !== debouncedSearchQuery\) \{\r?\n\s+prevDebouncedRef\.current = debouncedSearchQuery;\r?\n\s+setCurrentPage\(1\);\r?\n\s+\}\r?\n\s+\}, \[debouncedSearchQuery\]\);\r?\n/, '');
fs.writeFileSync('src/pages/RolesPage.tsx', code);
console.log('RolesPage.tsx updated successfully');
