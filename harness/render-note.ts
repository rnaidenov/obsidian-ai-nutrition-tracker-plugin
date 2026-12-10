const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const inline = (text: string): string =>
  escapeHtml(text).replace(/\*([^*]+)\*/g, '<em>$1</em>');

const count = (line: string, pattern: RegExp): number => (line.match(pattern) ?? []).length;

const HEADING = /^(#{1,3}) (.*)$/;

export function renderNote(markdown: string, el: HTMLElement): void {
  const lines = markdown.replace(/%%[\s\S]*?%%/g, '').split('\n');
  const html: string[] = [];
  let paragraph: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length > 0) html.push(`<p>${inline(paragraph.join(' '))}</p>`);
    paragraph = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed === '') {
      flushParagraph();
      continue;
    }

    if (trimmed.startsWith('<')) {
      flushParagraph();
      const block = [line];
      let depth = count(line, /<div\b/g) - count(line, /<\/div>/g);
      while (depth > 0 && i + 1 < lines.length) {
        i++;
        block.push(lines[i]);
        depth += count(lines[i], /<div\b/g) - count(lines[i], /<\/div>/g);
      }
      html.push(block.join('\n'));
      continue;
    }

    const heading = HEADING.exec(trimmed);
    if (heading) {
      flushParagraph();
      const level = heading[1].length;
      html.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      continue;
    }

    if (trimmed === '---') {
      flushParagraph();
      html.push('<hr>');
      continue;
    }

    paragraph.push(trimmed);
  }
  flushParagraph();

  el.className = 'markdown-preview-view markdown-rendered';
  el.innerHTML = html.join('\n');
}
