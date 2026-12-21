import 'server-only';
import { serialize } from 'next-mdx-remote/serialize';
import remarkGfm from 'remark-gfm';
import { toAbsoluteUrl } from '@/i18n/seo';
import { getKoreanPostSources } from './post.service';

type ContentNode = {
  tagName?: string;
  properties?: { href?: unknown };
  name?: string;
  attributes?: { name?: string; value?: unknown }[];
  children?: ContentNode[];
};

function collectLinks(node: ContentNode, links: Set<string>) {
  const tag = node.tagName ?? node.name;
  if (tag === 'code' || tag === 'pre') return;
  if (tag === 'a') {
    const href =
      node.properties?.href ??
      node.attributes?.find((attr) => attr.name === 'href')?.value;
    if (typeof href === 'string') links.add(href);
  }
  node.children?.forEach((child) => collectLinks(child, links));
}

async function extractLinks(source: string) {
  const links = new Set<string>();
  // 본문과 같은 문법으로 참조형 링크까지 해석하고, 예제 코드는 실행하지 않는다.
  await serialize(source, {
    parseFrontmatter: true,
    blockJS: true,
    mdxOptions: {
      remarkPlugins: [remarkGfm],
      rehypePlugins: [
        () => (tree: ContentNode) => {
          collectLinks(tree, links);
          // 링크만 필요하므로 나머지 본문은 자바스크립트로 변환하지 않는다.
          tree.children = [];
        },
      ],
    },
  });
  return links;
}

function getTargetSlug(href: string, base: URL) {
  try {
    const url = new URL(href, base);
    if (url.origin !== base.origin) return;
    const match = url.pathname.match(/^\/(?:en\/|ko\/)?post\/([^/]+)\/?$/);
    if (match) return decodeURIComponent(match[1]);
  } catch {
    // 잘못된 주소 하나 때문에 다른 글의 인용 정보까지 사라지지 않게 한다.
    return;
  }
}

export async function buildBacklinks(
  originals: { slug: string; source: string }[],
) {
  const backlinks = new Map(
    originals.map(({ slug }) => [slug, new Set<string>()]),
  );
  for (const { slug, source } of originals) {
    const base = new URL(toAbsoluteUrl(`/post/${slug}`));
    for (const href of await extractLinks(source)) {
      const target = getTargetSlug(href, base);
      if (target && target !== slug) backlinks.get(target)?.add(slug);
    }
  }
  return backlinks;
}

// 정적 페이지를 만드는 프로세스마다 한 번만 읽고, 개발 중에는 원문 편집을 바로 반영한다.
let index: ReturnType<typeof buildBacklinks> | undefined;

export async function getPostBacklinks(slug: string) {
  const load = () => getKoreanPostSources().then(buildBacklinks);
  const backlinks =
    process.env.NODE_ENV === 'production' ? (index ??= load()) : load();
  return (await backlinks).get(slug);
}
