// Compara la frase del usuario con la corregida, palabra por palabra, para animar el cambio de orden.
export function retoWords(input: string, better: string) {
  const cut = (text: string) => {
    const end = text.match(/[.?!]+$/)?.[0] ?? '';
    return { words: text.slice(0, text.length - end.length).split(' '), end };
  };
  const from = cut(input);
  const to = cut(better);
  const used = new Set<number>();
  // start[i]: qué palabra de la frase corregida ocupaba el lugar i en la frase del usuario.
  const start = from.words.map((word, i) => {
    const j = to.words[i] === word && !used.has(i) ? i : to.words.findIndex((other, k) => other === word && !used.has(k));
    if (j >= 0) used.add(j);
    return j;
  });
  const same = from.words.length === to.words.length && !start.includes(-1);
  const order = same ? start : to.words.map((_, i) => i);
  return { words: to.words, end: to.end, start: order, moved: order.filter((j, i) => j !== i) };
}
