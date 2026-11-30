import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import { preserveHeadings } from './src/lib/headings';

export default defineConfig({
  site: 'https://ygbingo.github.io',
  output: 'static',
  trailingSlash: 'always',
  markdown: {
    shikiConfig: {
      theme: "github-dark",
      langAlias: { Python: "python", Java: "java", Yaml: "yaml", Dockerfile: "docker",
        SHELL: "shellscript", linux: "shellscript", python3: "python", dat: "text", Pseudocode: "text" },
    },
    processor: unified({ rehypePlugins: [preserveHeadings], smartypants: false }),
  },
});
