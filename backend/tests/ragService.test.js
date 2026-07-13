const { chunkText } = require('../src/services/ragService');

describe('ragService.chunkText', () => {
  test('drops short fragments (< 40 chars)', () => {
    expect(chunkText('short\n\ntiny')).toEqual([]);
  });

  test('packs small paragraphs into one chunk', () => {
    const p1 = 'First paragraph about algebra, long enough to pass the minimum filter easily.';
    const p2 = 'Second paragraph about geometry, also long enough to be kept by the filter.';
    const chunks = chunkText(`${p1}\n\n${p2}`);
    expect(chunks).toHaveLength(1);
    expect(chunks[0]).toContain('algebra');
    expect(chunks[0]).toContain('geometry');
  });

  test('splits when a chunk would exceed the target size', () => {
    const para = 'x'.repeat(500) + ' algebra paragraph content';
    const chunks = chunkText(`${para}\n\n${para}\n\n${para}`);
    expect(chunks.length).toBeGreaterThan(1);
  });

  test('caps at 50 chunks per document', () => {
    const para = 'y'.repeat(900) + ' filler';
    const text = Array(80).fill(para).join('\n\n');
    expect(chunkText(text).length).toBeLessThanOrEqual(50);
  });
});
