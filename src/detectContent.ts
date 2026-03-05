export function detectContent(text: string): { contentType: 'text' | 'code' | 'url', language?: string } {
  // Check for URL
  if (/^https?:\/\/[^\s]+$/.test(text.trim())) {
    return { contentType: 'url' };
  }
  
  // Basic code detection rules
  const codeKeywords = [
    'const ', 'let ', 'var ', 'function ', 'class ', 'import ', 'export ', 
    'interface ', 'type ', 'public ', 'private ', 'fn ', 'pub ', 'impl ', 
    '#include', 'def ', 'using namespace'
  ];
  
  const bracketCount = (text.match(/[{}[\]()]/g) || []).length;
  // If dense with brackets or contains keywords, treat as code
  const isCode = codeKeywords.some(kw => text.includes(kw)) || bracketCount > 4;
  
  if (isCode) {
    let language = 'plaintext';
    
    // Simple heuristic for language
    if (text.includes('function') || text.includes('const ') || text.includes('import ') || text.includes('export ') || text.includes('interface ')) {
      language = 'javascript'; // or ts
    } else if (text.includes('def ') || (text.includes('import ') && !text.includes(';'))) {
      language = 'python';
    } else if (text.includes('pub fn') || text.includes('impl ')) {
      language = 'rust';
    } else if (text.includes('#include')) {
      language = 'cpp';
    } else if (text.includes('<html>') || text.includes('<div')) {
      language = 'html';
    } else if (text.includes('SELECT ') || text.includes('INSERT ')) {
      language = 'sql';
    }

    return { contentType: 'code', language };
  }

  return { contentType: 'text' };
}
