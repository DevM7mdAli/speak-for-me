/* global __dirname, describe, it, expect */
import fs from 'fs';
import path from 'path';

const src = path.join(__dirname, '..', '..');
const files = fs
  .readdirSync(src, { recursive: true })
  .filter((file) => file.endsWith('.tsx'))
  .map((file) => [file, fs.readFileSync(path.join(src, file), 'utf8')]);

/** The opening tag of every <BigButton>, up to the `>` outside any braces. */
function openingTags(source) {
  return [...source.matchAll(/<BigButton\b/g)].map(({ index }) => {
    let depth = 0;
    let end = index;
    while (source[end] !== '>' || depth > 0) {
      if (source[end] === '{') depth += 1;
      if (source[end] === '}') depth -= 1;
      end += 1;
    }
    return source.slice(index, end);
  });
}

/**
 * Conflicting classes are settled by stylesheet order, not by which was
 * written last. An update of the styling library reversed one such conflict
 * and shrank every tile a patient taps, with nothing failing.
 */
describe('BigButton decides its own size and colour', () => {
  const tags = files.flatMap(([file, source]) => openingTags(source).map((tag) => [file, tag]));

  it('finds the buttons', () => {
    expect(tags.length).toBeGreaterThan(30);
  });

  it('is never given a minimum size or colour through className', () => {
    const clashing = tags.filter(([, tag]) => {
      const className = tag.slice(tag.indexOf('className='));
      return /[\s"'`](min-[hw]-|bg-|border-(?!\[?\d))/.test(className);
    });
    expect(clashing).toEqual([]);
  });
});
