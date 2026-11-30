import { basename } from 'node:path';
import legacyArticles from '../data/legacy-articles.json';

interface HtmlNode {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HtmlNode[];
}

const legacy = new Map(Object.entries(legacyArticles));

export function preserveHeadings() {
  return (tree: HtmlNode, file: { path?: string }) => {
    const source = basename(file.path ?? '', '.md').normalize('NFC');
    const ids = legacy.get(source)?.headings ?? [];
    let heading = 0;

    function visit(node: HtmlNode) {
      if (node.type === 'element' && /^h[1-6]$/.test(node.tagName ?? '')) {
        const id = ids[heading++];
        if (id) (node.properties ??= {}).id = id;
        if (node.tagName === 'h1') node.tagName = 'h2';
      }
      if (node.tagName === 'pre') {
        Object.assign(node.properties ??= {}, { tabIndex: 0, ariaLabel: '代码', role: 'region' });
      }
      node.children?.forEach(visit);
    }

    visit(tree);
  };
}
